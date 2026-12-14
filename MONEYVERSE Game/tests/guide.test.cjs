const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const game = require('../engine.js');
const ranked = require('../ranked.js');
const town = vm.runInNewContext(readFileSync(path.join(__dirname, '../town.js'), 'utf8') + '\nMoneyverseTown');
const money = n => '$' + n / 100;
const guide = require('../guide.js')(game, town, money, money);
const now = 1_000_000;
const start = () => ({ ...game.newGame(town.spawn, now), guide: { enabled: true } });
const close = state => game.endMonth(state, { now, random: () => 0.5 });
const reload = state => game.load({ getItem: () => JSON.stringify(state) }, now);

function trade(state, type, id, amount) {
  const result = game.trade(state, type, id, amount, now);
  assert.ifError(result.error);
  return result.state;
}

test('the guide works on older saves and all map destinations have reachable interactions', () => {
  const state = reload(game.newGame(town.spawn, now));
  assert.equal(guide.plan(state).site, null);
  assert.equal(guide.plan(state).completed, 0);
  assert.equal(guide.plan({ ...state, guide: { enabled: true } }).site, 'bank');
  for (const [id, place] of Object.entries(town.places)) {
    assert.ok(guide.locations[id]);
    const point = town.positionOrSpawn({ x: place.x, y: place.y + 25 });
    assert.equal(town.nearby(point)?.id, id);
  }
});

test('the first route accepts other deposits and shops, follows a real order and resets on the next month', () => {
  let state = start();
  state = trade(state, 'deposit-savings', 'savings', 12300);
  assert.equal(guide.plan(state).site, 'business');
  state = trade(state, 'buy-business', 'tutoring');
  assert.equal(guide.plan(state).site, 'exchange');
  state.guide = { ...guide.progress(state), visited: ['exchange', 'market'] };
  assert.equal(guide.plan(reload(state)).site, 'farmers');
  state = trade(state, 'pickup-order', 'makers');
  assert.equal(guide.plan(state).site, 'market');
  state = trade(state, 'deliver-order', 'market');
  assert.equal(guide.plan(state).site, 'town');
  assert.equal(state.actions, 2);
  const report = close(state);
  assert.equal(guide.plan(report).completed, 7);
  const second = game.continueGame(report, now);
  assert.equal(guide.plan(second).site, 'library');
  assert.deepEqual(guide.progress(second).visited, []);
});

test('skipped tasks, custom routes, low funds and a last-action pickup do not strand players', () => {
  const state = start();
  state.guide = { ...guide.progress(state), skipped: ['bank'], pin: 'makers' };
  assert.equal(guide.plan(reload(state)).site, 'makers');
  state.guide.pin = null;
  assert.equal(guide.plan(state).site, 'business');
  assert.equal(guide.plan({ ...state, cash: 0 }).site, 'exchange');
  const job = trade({ ...state, actions: 1 }, 'pickup-order', 'farmers');
  assert.equal(guide.plan(job).site, 'makers');
  assert.match(guide.advisor(job)[0], /zero actions/);
  const done = trade(job, 'deliver-order', 'makers');
  assert.equal(guide.plan(done).site, 'town');
  assert.equal(guide.plan({ ...done, guide: { enabled: false } }).site, null);
});

test('reports use the correct month, including early interest and missed orders', () => {
  let first = trade(start(), 'payday-advance', '10000');
  first = game.trade(first, 'repay-payday', 'advance', undefined, now + 10000).state;
  const paid = game.endMonth(first, { now: now + 10000 });
  const second = trade(game.continueGame(paid, now), 'pickup-order', 'farmers');
  const report = close(second);
  const [one, two] = report.reports;
  assert.match(guide.feedback(report, one).watch, /Payday interest/);
  assert.match(guide.feedback(report, two).watch, /missed delivery/);
  assert.equal(guide.feedback(report, two).change, two.netWorth - one.netWorth);
});

test('the advisor and definitions reflect actual holdings, locked funds and loan balances', () => {
  let state = trade(start(), 'buy-investment', 'aapl', 10000);
  state = trade(state, 'open-cd', 'cd3', 10000);
  state = trade(state, 'payday-advance', '20000');
  state = game.pauseGame(state, now, { interaction: true });
  const tips = guide.advisor(state).join(' ');
  assert.match(tips, /AAPL/);
  assert.match(tips, /payday loan/);
  assert.match(guide.glossary(state).interest[1], /\$200/);
  assert.match(guide.glossary(state).cd[1], /month 3/);
  assert.match(guide.glossary(state).liquid[1], /\$5100/);
  assert.match(guide.advisor({ ...state, cash: 0 }).join(' '), /surprise bill/);
});

test('every month offers missions and guidance leaves ranked replay unchanged', () => {
  let state = ranked.start(town.spawn, now, { token: 'test', seed: 45 });
  state.guide = { enabled: true };
  const themes = new Set();
  for (let month = 1; month <= game.rules.months; month++) {
    const before = JSON.stringify(state);
    const plan = guide.plan(state);
    themes.add(plan.title);
    assert.ok(town.places[plan.site]);
    guide.glossary(state);
    guide.advisor(state);
    assert.equal(JSON.stringify(state), before);
    state = ranked.closeMonth(state, false, now);
    assert.equal(guide.feedback(state, state.reports.at(-1)).last, month === 12);
    state = ranked.nextMonth(state, now);
  }
  assert.equal(themes.size, 12);
  assert.equal(ranked.replay(45, state.rankedRun.events, 0), game.results(state).netWorth);
});
