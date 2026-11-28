import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDeveloperCodeHandler, developerCodeExpiry, developerCodeSecret, developerHour, formatDeveloperCode, hourMs } from './developer-code.js';

const env = { MONEYVERSE_DEVELOPER_CODE_SECRET: 'a5'.repeat(32) };
const url = new URL('https://game.example.test/api/moneyverse/developer-code');

function submit(code, origin = url.origin) {
  return new Request(url, { method: 'POST', headers: { Origin: origin }, body: JSON.stringify({ code }) });
}

test('codes rotate every hour with a 20-minute overlap for delayed email delivery', async () => {
  let now = Date.UTC(2026, 10, 27, 16);
  const overlapMs = 20 * 60 * 1000;
  const hour = developerHour(now);
  const secret = developerCodeSecret(env);
  const code = formatDeveloperCode(secret, hour);
  const next = formatDeveloperCode(secret, hour + 1);
  const handler = createDeveloperCodeHandler(env, () => now);

  const response = await handler(submit(code));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), { hour, validForMs: hourMs + overlapMs });
  assert.equal((await handler(submit(next))).status, 401);

  now += hourMs - 1;
  assert.equal((await handler(submit(code.toLowerCase().replaceAll('-', ' ')))).status, 200);
  now++;
  assert.equal(developerCodeExpiry(hour), now + overlapMs);
  assert.deepEqual(await (await handler(submit(code))).json(), { hour, validForMs: overlapMs });
  assert.deepEqual(await (await handler(submit(next))).json(), { hour: hour + 1, validForMs: hourMs + overlapMs });
  assert.equal((await handler(submit(formatDeveloperCode(secret, hour - 1)))).status, 401);

  now += overlapMs - 1;
  assert.deepEqual(await (await handler(submit(code))).json(), { hour, validForMs: 1 });
  now++;
  assert.equal((await handler(submit(code))).status, 401);
  assert.equal((await handler(submit(next))).status, 200);
});

test('verification rejects invalid submissions, cross-origin requests, and missing setup', async () => {
  const handler = createDeveloperCodeHandler(env);
  assert.equal((await handler(submit('invalid'))).status, 401);
  assert.equal((await handler(submit('1234'.repeat(40)))).status, 401);
  assert.equal((await handler(submit('invalid', 'https://another.example.test'))).status, 403);
  assert.equal((await handler(new Request(url))).status, 405);
  assert.equal((await createDeveloperCodeHandler({})(submit('invalid'))).status, 503);
});
