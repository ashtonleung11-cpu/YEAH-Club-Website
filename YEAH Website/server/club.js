import { createAccountService, getSiteOrigin } from './accounts.js';

export const meetingPath = '/api/club/meeting';
export const developerAccessPath = '/api/moneyverse/developer-access';

const emptyMeeting = { meeting: null, revision: 0 };
const headers = { 'Cache-Control': 'no-store' };
const json = (body, status = 200, additionalHeaders) =>
  Response.json(body, { status, headers: { ...headers, ...additionalHeaders } });

function methodNotAllowed(allow) {
  return json({ code: 'METHOD_NOT_ALLOWED' }, 405, { Allow: allow });
}

function parseUpdate(body) {
  const revision = body?.revision;
  if (!Number.isInteger(revision) || revision < 0 || revision > 2_147_483_647) return null;
  if (body.meeting === null) return { meeting: null, revision };

  const { date, time, location, note, announce } = body.meeting ?? {};
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000')) return null;
  const day = new Date(date + 'T00:00:00Z');
  if (!Number.isFinite(day.valueOf()) || day.toISOString().slice(0, 10) !== date) return null;
  if (typeof time !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  if (typeof location !== 'string' || location.trim().length > 120
    || typeof note !== 'string' || note.trim().length > 300 || typeof announce !== 'boolean') return null;
  return { meeting: { date, time, location: location.trim(), note: note.trim(), announce }, revision };
}

async function readMeeting(database) {
  try {
    const { rows } = await database.query('SELECT revision, details AS meeting FROM yeah_club_meeting WHERE singleton');
    return rows[0] ?? emptyMeeting;
  } catch (error) {
    if (error.code === '42P01') return emptyMeeting;
    throw error;
  }
}

async function createMeetingTable(database) {
  const client = await database.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(934686022)');
    await client.query('CREATE TABLE IF NOT EXISTS yeah_club_meeting (singleton boolean PRIMARY KEY CHECK (singleton), revision integer NOT NULL, details jsonb)');
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function saveMeeting(database, { meeting, revision }) {
  const query = revision === 0
    ? "INSERT INTO yeah_club_meeting (singleton, revision, details) VALUES (true, 1, $1) ON CONFLICT DO NOTHING RETURNING revision, details AS meeting"
    : "UPDATE yeah_club_meeting SET details = $1, revision = revision + 1 WHERE singleton AND revision = $2 RETURNING revision, details AS meeting";
  const values = revision === 0 ? [meeting] : [meeting, revision];
  try {
    return (await database.query(query, values)).rows[0];
  } catch (error) {
    if (error.code !== '42P01') throw error;
    await createMeetingTable(database);
    return (await database.query(query, values)).rows[0];
  }
}

export function createClubHandler(env, accounts = createAccountService(env)) {
  return async request => {
    const path = new URL(request.url).pathname;
    try {
      if (path === developerAccessPath) {
        if (request.method !== 'GET') return methodNotAllowed('GET');
        return json({ allowed: await accounts.getDeveloperRole(request) === 'developer' });
      }

      if (path !== meetingPath) return json({ code: 'NOT_FOUND' }, 404);
      if (request.method === 'GET') {
        const [schedule, role] = await Promise.all([
          readMeeting(accounts.getDatabase()),
          accounts.getDeveloperRole(request),
        ]);
        return json({ ...schedule, canEdit: role === 'developer' });
      }
      if (request.method !== 'PUT') return methodNotAllowed('GET, PUT');
      if (request.headers.get('origin') !== getSiteOrigin(env)) return json({ code: 'UNTRUSTED_ORIGIN' }, 403);

      const role = await accounts.getDeveloperRole(request);
      if (role === 'signed-out') return json({ code: 'LOGIN_REQUIRED' }, 401);
      if (role !== 'developer') return json({ code: 'DEVELOPER_REQUIRED' }, 403);

      const update = parseUpdate(await request.json().catch(() => null));
      if (!update) return json({ code: 'INVALID_MEETING' }, 400);
      const saved = await saveMeeting(accounts.getDatabase(), update);
      if (!saved) return json({ code: 'MEETING_CHANGED', ...await readMeeting(accounts.getDatabase()) }, 409);
      return json({ ...saved, canEdit: true });
    } catch (error) {
      const code = /^[A-Z0-9]+$/.test(error?.code ?? '') ? ` (${error.code})` : '';
      console.error('YEAH club request failed' + code);
      return json({ code: 'CLUB_SERVICE_UNAVAILABLE' }, 503);
    }
  };
}
