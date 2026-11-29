import { createHash, createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import ranked from '../../MONEYVERSE Game/ranked.js';
import { createAccountService, getSiteOrigin } from './accounts.js';

export const leaderboardPath = '/api/moneyverse/leaderboard';

const json = (body, status = 200, headers) => Response.json(body, {
  status,
  headers: { 'Cache-Control': 'no-store', ...headers },
});

function sign(secret, payload) {
  return createHmac('sha256', secret).update('moneyverse-leaderboard:').update(payload).digest('base64url');
}

function issueRun(secret, userId, issuedAt) {
  const seed = randomInt(0x100000000);
  const run = { id: randomUUID(), userId, issuedAt, seed, version: ranked.version };
  const payload = Buffer.from(JSON.stringify(run)).toString('base64url');
  return { token: payload + '.' + sign(secret, payload), seed };
}

function readRun(secret, token) {
  if (typeof token !== 'string' || token.length > 512) return null;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(secret, payload));
  const supplied = Buffer.from(signature);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  const run = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  return run.version === ranked.version ? run : null;
}

async function readLeaderboard(database) {
  try {
    const { rows } = await database.query(
      'SELECT name, score_cents, dense_rank() OVER (ORDER BY score_cents DESC) AS rank '
      + 'FROM (SELECT DISTINCT ON (account_id) name, score_cents, submitted_at, run_id '
      + 'FROM moneyverse_ranked_scores ORDER BY account_id, score_cents DESC, submitted_at, run_id) AS best '
      + 'ORDER BY score_cents DESC, submitted_at, run_id LIMIT 50',
    );
    return rows.map(row => ({ name: row.name, netWorth: Number(row.score_cents), rank: Number(row.rank) }));
  } catch (error) {
    if (error.code === '42P01') return [];
    throw error;
  }
}

async function createScoreTable(database) {
  const client = await database.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(934686023)');
    await client.query(
      'CREATE TABLE IF NOT EXISTS moneyverse_ranked_scores ('
      + 'run_id uuid PRIMARY KEY, account_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE, '
      + 'name text NOT NULL, score_cents bigint NOT NULL CHECK (score_cents > 0), replay_hash text NOT NULL, '
      + 'submitted_at timestamptz NOT NULL DEFAULT now())',
    );
    await client.query(
      'CREATE INDEX IF NOT EXISTS moneyverse_ranked_best ON moneyverse_ranked_scores '
      + '(account_id, score_cents DESC, submitted_at, run_id)',
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function postScore(database, run, name, score, events) {
  const hash = createHash('sha256').update(JSON.stringify(events)).digest('hex');
  const insert = () => database.query(
    'INSERT INTO moneyverse_ranked_scores (run_id, account_id, name, score_cents, replay_hash) '
    + 'VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING',
    [run.id, run.userId, name, score, hash],
  );

  let posted;
  try {
    posted = await insert();
  } catch (error) {
    if (error.code !== '42P01') throw error;
    await createScoreTable(database);
    posted = await insert();
  }
  if (!posted.rowCount) {
    const { rows } = await database.query(
      'SELECT replay_hash FROM moneyverse_ranked_scores WHERE run_id = $1 AND account_id = $2',
      [run.id, run.userId],
    );
    if (rows[0]?.replay_hash !== hash) return null;
  }
  const { rows } = await database.query(
    'SELECT max(score_cents) AS best FROM moneyverse_ranked_scores WHERE account_id = $1',
    [run.userId],
  );
  return { netWorth: score, bestNetWorth: Number(rows[0].best) };
}

export function createLeaderboardHandler(env, accounts = createAccountService(env), now = Date.now) {
  return async request => {
    try {
      if (request.method === 'GET') return json({ scores: await readLeaderboard(accounts.getDatabase()) });
      if (request.method !== 'POST') return json({ code: 'METHOD_NOT_ALLOWED' }, 405, { Allow: 'GET, POST' });
      if (request.headers.get('origin') !== getSiteOrigin(env)) return json({ code: 'UNTRUSTED_ORIGIN' }, 403);
      const user = await accounts.getSignedInUser(request);
      if (user?.emailVerified !== true) return json({ code: 'LOGIN_REQUIRED' }, 401);

      const text = await request.text();
      if (text.length > 64_000) return json({ code: 'REPLAY_TOO_LARGE' }, 400);
      let body;
      try { body = JSON.parse(text); } catch { return json({ code: 'INVALID_REQUEST' }, 400); }
      const secret = env.BETTER_AUTH_SECRET?.trim();
      if (!secret || secret.length < 32) return json({ code: 'LEADERBOARD_UNAVAILABLE' }, 503);

      if (body?.action === 'start') return json(issueRun(secret, user.id, now()));
      if (body?.action !== 'submit') return json({ code: 'INVALID_REQUEST' }, 400);
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      if (!name || name.length > 32 || /[\p{Cc}]/u.test(name)) return json({ code: 'INVALID_NAME' }, 400);

      const run = readRun(secret, body.token);
      if (!run) return json({ code: 'INVALID_RUN' }, 400);
      if (run.userId !== user.id) return json({ code: 'RUN_ACCOUNT_REQUIRED' }, 403);
      const score = ranked.replay(run.seed, body.events, now() - run.issuedAt);
      if (score === null || score !== body.netWorth) return json({ code: 'INVALID_RUN' }, 400);

      const result = await postScore(accounts.getDatabase(), run, name, score, body.events);
      return result ? json(result) : json({ code: 'RUN_ALREADY_SUBMITTED' }, 409);
    } catch (error) {
      const code = /^[A-Z0-9]+$/.test(error?.code ?? '') ? ' (' + error.code + ')' : '';
      console.error('MONEYVERSE leaderboard request failed' + code);
      return json({ code: 'LEADERBOARD_UNAVAILABLE' }, 503);
    }
  };
}
