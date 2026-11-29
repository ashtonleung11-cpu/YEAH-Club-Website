import { createHash, createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import game from '../../MONEYVERSE Game/engine.js';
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

async function readLeaderboard(database, canRemove) {
  try {
    const { rows } = await database.query(
      'SELECT account_id, name, score_cents, dense_rank() OVER (ORDER BY score_cents DESC) AS rank '
      + 'FROM (SELECT DISTINCT ON (account_id) account_id, name, score_cents, submitted_at, run_id '
      + 'FROM moneyverse_ranked_scores ORDER BY account_id, score_cents DESC, submitted_at, run_id) AS best '
      + 'ORDER BY score_cents DESC, submitted_at, run_id LIMIT 50',
    );
    return rows.map(row => {
      const netWorth = Number(row.score_cents);
      return {
        name: row.name,
        netWorth,
        netWorthGain: game.netGain(netWorth),
        rank: Number(row.rank),
        ...(canRemove ? { playerId: row.account_id } : {}),
      };
    });
  } catch (error) {
    if (error.code === '42P01') return [];
    throw error;
  }
}

async function withTransaction(database, work) {
  const client = await database.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

function createScoreTables(database) {
  return withTransaction(database, async client => {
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
    await client.query(
      'CREATE TABLE IF NOT EXISTS moneyverse_ranked_removals ('
      + 'account_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE, '
      + 'removed_at_ms bigint NOT NULL)',
    );
  });
}

async function updatePlayerScores(database, accountId, update) {
  const write = () => withTransaction(database, async client => {
    // Keep removals and score submissions for this account in order.
    await client.query('SELECT pg_advisory_xact_lock(934686024, hashtext($1::text))', [accountId]);
    return update(client);
  });
  try {
    return await write();
  } catch (error) {
    if (error.code !== '42P01') throw error;
    await createScoreTables(database);
    return write();
  }
}

function postScore(database, run, name, score, events) {
  const hash = createHash('sha256').update(JSON.stringify(events)).digest('hex');
  return updatePlayerScores(database, run.userId, async client => {
    const { rows: [removal] } = await client.query(
      'SELECT removed_at_ms FROM moneyverse_ranked_removals WHERE account_id = $1', [run.userId],
    );
    if (removal && run.issuedAt <= Number(removal.removed_at_ms)) return { code: 'RUN_REMOVED' };

    const posted = await client.query(
      'INSERT INTO moneyverse_ranked_scores (run_id, account_id, name, score_cents, replay_hash) '
      + 'VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING',
      [run.id, run.userId, name, score, hash],
    );
    if (!posted.rowCount) {
      const { rows: [existing] } = await client.query(
        'SELECT replay_hash FROM moneyverse_ranked_scores WHERE run_id = $1 AND account_id = $2',
        [run.id, run.userId],
      );
      if (existing?.replay_hash !== hash) return { code: 'RUN_ALREADY_SUBMITTED' };
    } else {
      // A new submission uses the account name for the player's existing best too.
      await client.query(
        'UPDATE moneyverse_ranked_scores SET name = $2 WHERE account_id = $1 AND name <> $2',
        [run.userId, name],
      );
    }
    const { rows: [personal] } = await client.query(
      'SELECT max(score_cents) AS best FROM moneyverse_ranked_scores WHERE account_id = $1',
      [run.userId],
    );
    return { netWorth: score, bestNetWorth: Number(personal.best) };
  });
}

function removePlayerScores(database, playerId, now) {
  return updatePlayerScores(database, playerId, async client => {
    const deleted = await client.query('DELETE FROM moneyverse_ranked_scores WHERE account_id = $1', [playerId]);
    if (!deleted.rowCount) return;

    await client.query(
      'INSERT INTO moneyverse_ranked_removals (account_id, removed_at_ms) VALUES ($1, $2) '
      + 'ON CONFLICT (account_id) DO UPDATE SET removed_at_ms = '
      + 'GREATEST(moneyverse_ranked_removals.removed_at_ms, excluded.removed_at_ms)',
      [playerId, now()],
    );
  });
}

export function createLeaderboardHandler(env, accounts = createAccountService(env), now = Date.now) {
  return async request => {
    try {
      if (request.method === 'GET') {
        const canRemove = await accounts.getDeveloperRole(request) === 'developer';
        return json({ scores: await readLeaderboard(accounts.getDatabase(), canRemove), canRemove });
      }
      if (!['POST', 'DELETE'].includes(request.method)) {
        return json({ code: 'METHOD_NOT_ALLOWED' }, 405, { Allow: 'GET, POST, DELETE' });
      }
      if (request.headers.get('origin') !== getSiteOrigin(env)) return json({ code: 'UNTRUSTED_ORIGIN' }, 403);

      if (request.method === 'DELETE') {
        const role = await accounts.getDeveloperRole(request);
        if (role === 'signed-out') return json({ code: 'LOGIN_REQUIRED' }, 401);
        if (role !== 'developer') return json({ code: 'DEVELOPER_REQUIRED' }, 403);
        const { playerId } = (await request.json().catch(() => null)) ?? {};
        if (typeof playerId !== 'string' || !playerId.trim() || playerId.length > 256 || /[\p{Cc}]/u.test(playerId)) {
          return json({ code: 'INVALID_REQUEST' }, 400);
        }
        const database = accounts.getDatabase();
        await removePlayerScores(database, playerId, now);
        return json({ scores: await readLeaderboard(database, true), canRemove: true });
      }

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

      const run = readRun(secret, body.token);
      if (!run) return json({ code: 'INVALID_RUN' }, 400);
      if (run.userId !== user.id) return json({ code: 'RUN_ACCOUNT_REQUIRED' }, 403);
      const score = ranked.replay(run.seed, body.events, now() - run.issuedAt);
      if (score === null || score !== body.netWorth) return json({ code: 'INVALID_RUN' }, 400);

      const name = user.name?.trim() || 'YEAH player';
      const result = await postScore(accounts.getDatabase(), run, name, score, body.events);
      return json(result, result.code ? 409 : 200);
    } catch (error) {
      const code = /^[A-Z0-9]+$/.test(error?.code ?? '') ? ' (' + error.code + ')' : '';
      console.error('MONEYVERSE leaderboard request failed' + code);
      return json({ code: 'LEADERBOARD_UNAVAILABLE' }, 503);
    }
  };
}
