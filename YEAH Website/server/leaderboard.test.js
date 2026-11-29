import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLeaderboardHandler, leaderboardPath } from './leaderboard.js';

const origin = 'https://club.example.test';
const endpoint = origin + leaderboardPath;

function handler(role, getDatabase = () => assert.fail('Storage must not be used')) {
  return createLeaderboardHandler({ APP_URL: origin }, {
    getDeveloperRole: async () => role,
    getDatabase,
  });
}

function removal(requestOrigin = origin, playerId = 'player-1') {
  return new Request(endpoint, {
    method: 'DELETE',
    headers: { Origin: requestOrigin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerId, canRemove: true }),
  });
}

test('only the authenticated developer can request a valid same-origin removal', async () => {
  const cases = [
    ['signed-out', removal(), 401, 'LOGIN_REQUIRED'],
    ['member', removal(), 403, 'DEVELOPER_REQUIRED'],
    ['developer', removal('https://other.example.test'), 403, 'UNTRUSTED_ORIGIN'],
    ['developer', removal(origin, ''), 400, 'INVALID_REQUEST'],
  ];
  for (const [role, request, status, code] of cases) {
    const response = await handler(role)(request);
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), { code });
  }
});

test('leaderboard scores show gains from the starting balance and keep player IDs private', async () => {
  const scores = [
    { name: 'Player One', netWorth: 550_032, netWorthGain: 50_032, rank: 1 },
    { name: 'Player Two', netWorth: 500_000, netWorthGain: 0, rank: 2 },
    { name: 'Player Three', netWorth: 440_065, netWorthGain: -59_935, rank: 3 },
  ];
  const rows = scores.map(({ name, netWorth, rank }) => ({
    account_id: 'player-' + rank, name, score_cents: String(netWorth), rank: String(rank),
  }));
  const getDatabase = () => ({ query: async () => ({ rows }) });
  for (const role of ['signed-out', 'member', 'developer']) {
    const canRemove = role === 'developer';
    const response = await handler(role, getDatabase)(new Request(endpoint));
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), {
      canRemove,
      scores: canRemove ? scores.map(score => ({ ...score, playerId: 'player-' + score.rank })) : scores,
    });
  }
});
