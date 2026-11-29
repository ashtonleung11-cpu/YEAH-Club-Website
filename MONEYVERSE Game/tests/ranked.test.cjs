const assert = require('node:assert/strict');
const { test } = require('node:test');
const game = require('../engine.js');
const ranking = require('../ranked.js');

const duration = game.rules.monthSeconds * 1000;
const seed = 379921;
const openingTime = 1_000_000_000;

function completedRun() {
  let state = ranking.start(null, openingTime, { token: 'test-run', seed });
  const clockAt = elapsed => state.clock.deadline - duration + elapsed;

  function transact(elapsed, type, id, amount) {
    const pausedAt = clockAt(elapsed);
    state = game.pauseGame(state, pausedAt, { interaction: true });
    const afterConfirmation = pausedAt + 2300;
    const trade = game.trade(state, type, id, amount, afterConfirmation);
    assert.equal(trade.error, undefined, type);
    state = ranking.record(state, trade.state, { kind: 'trade', type, id, amount }, afterConfirmation);
    state = game.resumeGame(state, afterConfirmation);
  }

  for (let month = 1; month <= game.rules.months; month++) {
    if (month === 1) {
      transact(8000, 'buy-business', 'cafe');
      transact(17000, 'buy-business', 'stand');
      transact(23000, 'buy-investment', 'growth', 60_000);
      transact(31000, 'deposit-savings', 'savings', 15_000);
      transact(35000, 'payday-advance', '10000');
      transact(41000, 'buy-coffee', 'coffee');
      transact(53000, 'repay-payday', 'advance');
      state = ranking.record(state, game.chargePoolRepair(state), { kind: 'pool' }, clockAt(56000));
    }
    if (month === 2) {
      state = game.selectStandProduce(state, 'strawberries', clockAt(3100));
      const order = game.marketOrder('makers', state.month);
      transact(20000, 'pickup-order', 'makers');
      transact(29000, 'deliver-order', order.to);
      transact(47000, 'open-cd', 'cd3', 25_000);
      transact(53000, 'payday-advance', '20000');
      transact(68000, 'sell-investment', 'growth');
    }
    const billTime = state.clock.incidentAt;
    state = game.advanceMarket(state, { now: billTime });
    state = ranking.record(state, game.chargeIncident(state), { kind: 'bill' }, billTime);
    const closeTime = clockAt(month % 2 ? 200000 : duration);
    state = ranking.closeMonth(state, month % 2 === 0, closeTime);
    state = ranking.nextMonth(state, closeTime + 2500);
  }
  return state;
}

test('the server replays the normal game through 12 months and calculates the same net worth', () => {
  const state = completedRun();
  assert.equal(state.phase, 'finished');
  assert.ok(state.reports[1].paydayRepayment > 20_000);
  assert.equal(state.reports[1].profits.find(business => business.id === 'stand').sales.product, 'strawberries');
  assert.ok(state.reports[3].cdPayout > 25_000);
  assert.equal(ranking.replay(seed, state.rankedRun.events, duration * game.rules.months), game.results(state).netWorth);

  const storage = new Map();
  const local = { setItem: (key, value) => storage.set(key, value), getItem: key => storage.get(key) };
  game.save(local, state);
  const restored = game.load(local);
  assert.equal(ranking.runOf(restored).events.length, state.rankedRun.events.length);
  assert.equal(ranking.runOf({ ...restored, testRun: true }), null);
});

test('incomplete, impossible, and developer-only decisions cannot produce a leaderboard score', () => {
  const { events } = completedRun().rankedRun;
  const budget = duration * game.rules.months;
  assert.equal(ranking.replay(seed, events.slice(0, -1), budget), null);
  assert.equal(ranking.replay(seed, events, 1), null);
  assert.equal(ranking.replay(seed, [{ ...events[0], type: 'developer-credit' }, ...events.slice(1)], budget), null);
  assert.equal(ranking.replay(seed, [{ ...events[0], elapsed: -1 }, ...events.slice(1)], budget), null);
  assert.equal(ranking.replay(seed, [{ ...events[0], month: 2 }, ...events.slice(1)], budget), null);
  const pool = events.findIndex(event => event.kind === 'pool');
  assert.equal(ranking.replay(seed, [...events.slice(0, pool), events[pool], ...events.slice(pool)], budget), null);
});
