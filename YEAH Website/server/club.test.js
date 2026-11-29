import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClubHandler, developerAccessPath, meetingPath } from './club.js';

const origin = 'https://club.example.test';
const sample = { date: '2028-02-29', time: '15:30', location: ' Room 204 ', note: ' Bring a question. ', announce: true };

function handler(role, query = () => assert.fail('Storage must not be used')) {
  return createClubHandler({ APP_URL: origin }, {
    getDeveloperRole: async () => role,
    getDatabase: () => ({ query }),
  });
}

function edit(meeting, revision = 0, requestOrigin = origin) {
  return new Request(origin + meetingPath, {
    method: 'PUT',
    headers: { Origin: requestOrigin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ meeting, revision, canEdit: true }),
  });
}

test('only the verified developer role can use the game tools or write meeting details', async () => {
  const signedOut = handler('signed-out');
  const member = handler('member');
  const developer = handler('developer');
  assert.equal((await signedOut(edit(sample))).status, 401);
  assert.equal((await member(edit(sample))).status, 403);
  assert.equal((await developer(edit(sample, 0, 'https://other.example.test'))).status, 403);

  for (const [handle, allowed] of [[signedOut, false], [member, false], [developer, true]]) {
    const access = await handle(new Request(origin + developerAccessPath));
    assert.equal(access.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await access.json(), { allowed });
  }
});

test('a new club shows an empty meeting and rejects invalid meeting dates and times', async () => {
  const developer = handler('developer', async () => {
    throw Object.assign(new Error('The meeting table has not been created yet'), { code: '42P01' });
  });
  assert.deepEqual(await (await developer(new Request(origin + meetingPath))).json(), {
    meeting: null, revision: 0, canEdit: true,
  });
  for (const meeting of [{ ...sample, date: '2027-02-29' }, { ...sample, time: '24:00' }, { ...sample, note: 'n'.repeat(301) }]) {
    assert.equal((await handler('developer')(edit(meeting))).status, 400);
  }
});

test('publishing returns normalized public details and rejects an outdated edit', async () => {
  const meeting = { ...sample, location: 'Room 204', note: 'Bring a question.' };
  const newSchedule = { meeting, revision: 1 };
  const developer = handler('developer', async (sql, values) => {
    if (sql.startsWith('INSERT')) {
      assert.deepEqual(values, [meeting]);
      return { rows: [newSchedule] };
    }
    if (sql.startsWith('UPDATE')) return { rows: [] };
    assert.match(sql, /^SELECT revision/);
    return { rows: [newSchedule] };
  });

  assert.deepEqual(await (await developer(edit(sample))).json(), { ...newSchedule, canEdit: true });
  const conflict = await developer(edit(null, 2));
  assert.equal(conflict.status, 409);
  assert.deepEqual(await conflict.json(), { code: 'MEETING_CHANGED', ...newSchedule });
});
