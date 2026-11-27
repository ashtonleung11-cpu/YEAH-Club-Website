const assert = require('node:assert/strict');
const path = require('node:path');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

const sources = ['engine.js', 'town.js', 'developer-tools.js'].map(file => readFileSync(path.join(__dirname, '..', file), 'utf8'));
const session = new Map();
const context = vm.createContext({ sessionStorage: {
  getItem: key => session.get(key),
  setItem: (key, value) => session.set(key, value),
  removeItem: key => session.delete(key),
} });
vm.runInContext(sources.join('\n'), context);
const { game, town, tools } = vm.runInContext('({ game: Moneyverse, town: MoneyverseTown, tools: MoneyverseDeveloper })', context);
const start = 3_600_000_000;
const random = () => 0.35;
const store = () => {
  const saved = new Map();
  return { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) };
};

test('the local schedule shows the next hourly rotation and rolls both email windows forward', () => {
  const rotation = Date.UTC(2026, 10, 27, 18);
  const before = tools.codeSchedule(rotation - 1);
  assert.deepEqual([...before.currentWindow], [rotation - 3_600_000, rotation - 2_700_000]);
  assert.deepEqual([...before.nextWindow], [rotation, rotation + 900_000]);
  assert.equal(before.secondsUntilNext, 1);

  const after = tools.codeSchedule(rotation);
  assert.deepEqual([...after.currentWindow], [...before.nextWindow]);
  assert.deepEqual([...after.nextWindow], [rotation + 3_600_000, rotation + 4_500_000]);
  assert.equal(after.secondsUntilNext, 3600);
});

test('the developer unlock follows the server allowance and the test and regular saves use separate keys', () => {
  const remaining = 16 * 60 * 1000;
  const browserTime = start + 71 * 60 * 1000;
  assert.equal(tools.unlock(0, browserTime), false);
  assert.equal(tools.unlock(7_200_001, browserTime), false);
  assert.equal(tools.unlock(remaining, browserTime), true);
  assert.equal(tools.unlocked(browserTime + remaining - 1), true);
  assert.equal(tools.unlocked(browserTime + remaining), false);
  tools.setTestTab(true);
  assert.equal(tools.testTab(), true);
  tools.setTestTab(false);
  assert.equal(tools.testTab(), false);

  const storage = store();
  const regular = game.newGame(town.spawn, start, random);
  game.save(storage, regular);
  const adjusted = game.setTestCash(tools.pauseTest(regular, start), -22_500);
  game.save(storage, adjusted, tools.saveKey);
  game.save(storage, adjusted, tools.checkpointKey);
  assert.equal(game.load(storage, start).cash, 500_000);
  assert.equal(game.isTestRun(game.load(storage, start)), false);
  assert.equal(game.load(storage, start, tools.saveKey).cash, -22_500);
  assert.equal(game.isTestRun(game.load(storage, start, tools.checkpointKey)), true);
  assert.equal(JSON.parse(tools.snapshot(adjusted)).game.cash, -22_500);
  assert.equal(game.setTestCash(regular, 0), regular);
});

test('the presets start real playable situations near their intended location', () => {
  const storage = store();
  for (const id of Object.keys(tools.scenarios)) {
    const state = tools.makeScenario(id, start);
    assert.ok(state.testRun && game.isManuallyPaused(state));
    game.save(storage, state, tools.saveKey);
    assert.ok(game.load(storage, start, tools.saveKey), id);
  }
  for (const [id, location] of Object.entries(town.testLocations)) {
    const position = town.positionOrSpawn(location.position);
    assert.equal(position.x, location.position.x, id);
    assert.equal(position.y, location.position.y, id);
    if (id !== 'pool') assert.equal(town.nearby(position).id, id);
  }
  const payday = tools.makeScenario('payday', start);
  assert.equal(game.paydayBalance(payday, start).dueAtDeadline, 33_000);
  const portfolio = tools.makeScenario('portfolio', start);
  assert.equal(portfolio.holdings.bond, 50_000);
  assert.equal(portfolio.holdings.growth, 50_000);
  const delivery = tools.makeScenario('delivery', start);
  assert.equal(game.monthlyDelivery(delivery).delivered, false);
  const shortfall = tools.makeScenario('shortfall', start);
  assert.equal(game.totals(shortfall).liquidBalance, -22_500);
  assert.ok(game.totals(shortfall).netWorth > 0);
});

test('a restored market checkpoint repeats a quote and real bill and deadline paths reconcile', () => {
  const checkpoint = tools.makeScenario('portfolio', start);
  const first = game.advanceMarket(tools.stepClock(checkpoint, 5_000, start), { now: start });
  const later = start + 43_000;
  const repeated = game.advanceMarket(tools.stepClock(checkpoint, 5_000, later), { now: later });
  assert.deepEqual(repeated.market.samples, first.market.samples);
  assert.deepEqual(repeated.holdings, first.holdings);
  assert.equal(first.market.samples.at(-1).tick, 1);

  const cash = game.setTestCash(checkpoint, 500);
  const triggered = tools.triggerBill(cash, 'phone', start);
  const charged = game.chargeIncident(triggered);
  assert.equal(charged.cash, 500 - game.incidents.phone.cost);
  assert.equal(tools.triggerBill(charged, 'phone', start), charged);

  const expiry = tools.stepClock({ ...charged, testEvent: 'recession' }, Infinity, start);
  const closed = game.endMonth(expiry, { now: start, timedOut: true, random });
  const report = closed.reports[0];
  assert.equal(report.timedOut, true);
  assert.equal(report.eventId, 'recession');
  assert.equal(report.dailyCloses.length, 30);
  assert.equal(report.developerCredit, 500 - checkpoint.cash);
  assert.equal(closed.testEvent, undefined);
  assert.equal(game.results(closed).achievements.length, 0);

  const randomReport = game.endMonth(tools.stepClock(checkpoint, Infinity, start), { now: start, timedOut: true, random });
  const repeatedReport = game.endMonth(tools.stepClock(checkpoint, Infinity, later), { now: later, timedOut: true, random: () => 0.01 });
  assert.equal(repeatedReport.reports[0].eventId, randomReport.reports[0].eventId);
  const next = game.continueGame(randomReport, start, random);
  const repeatedNext = game.continueGame(repeatedReport, later, () => 0.99);
  assert.equal(repeatedNext.clock.incidentId, next.clock.incidentId);
  assert.equal(repeatedNext.clock.incidentAt - later, next.clock.incidentAt - start);
});
