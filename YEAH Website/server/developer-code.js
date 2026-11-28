import { createHmac, timingSafeEqual } from 'node:crypto';

export const hourMs = 60 * 60 * 1000;
// Allow for Vercel's 15-minute send window and a few minutes of email transit.
const codeOverlapMs = 20 * 60 * 1000;

export function developerHour(now = Date.now()) {
  return Math.floor(now / hourMs);
}

export function developerCodeExpiry(hour) {
  return (hour + 1) * hourMs + codeOverlapMs;
}

export function developerCodeSecret(env) {
  const value = env.MONEYVERSE_DEVELOPER_CODE_SECRET?.trim();
  return /^[a-f0-9]{64}$/i.test(value ?? '') ? Buffer.from(value, 'hex') : null;
}

function codeBytes(secret, hour) {
  return createHmac('sha256', secret).update(`moneyverse-developer-code/v1:${hour}`).digest().subarray(0, 10);
}

export function formatDeveloperCode(secret, hour) {
  return codeBytes(secret, hour).toString('hex').toUpperCase().match(/.{4}/g).join('-');
}

function codeResponse(status, body, extraHeaders = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...extraHeaders } });
}

export function createDeveloperCodeHandler(env, now = Date.now) {
  const secret = developerCodeSecret(env);
  return async request => {
    if (request.method !== 'POST') return codeResponse(405, { code: 'METHOD_NOT_ALLOWED' }, { Allow: 'POST' });
    if (request.headers.get('origin') !== new URL(request.url).origin) return codeResponse(403, { code: 'FORBIDDEN' });
    if (!secret) return codeResponse(503, { code: 'DEVELOPER_CODE_UNAVAILABLE' });

    const body = await request.json().catch(() => null);
    const checkedAt = now();
    const entered = typeof body?.code === 'string' && body.code.length <= 64
      ? body.code.replace(/[\s-]/g, '')
      : '';
    if (!/^[a-f0-9]{20}$/i.test(entered)) return codeResponse(401, { code: 'INVALID_DEVELOPER_CODE' });

    const hour = developerHour(checkedAt);
    const candidates = checkedAt < developerCodeExpiry(hour - 1) ? [hour, hour - 1] : [hour];
    const enteredBytes = Buffer.from(entered, 'hex');
    const acceptedHour = candidates.find(candidate => timingSafeEqual(enteredBytes, codeBytes(secret, candidate)));
    if (acceptedHour === undefined) return codeResponse(401, { code: 'INVALID_DEVELOPER_CODE' });
    return codeResponse(200, { hour: acceptedHour, validForMs: developerCodeExpiry(acceptedHour) - checkedAt });
  };
}
