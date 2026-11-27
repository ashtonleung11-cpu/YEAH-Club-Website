const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const source = readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8');
const game = vm.runInNewContext(source + '\nMoneyverse');
const start = 2_000_000;
const event = () => 0.35;
const ticker = 'growth';

function advance(state, tick) {
  const now = state.clock.deadline - state.clock.durationMs + tick * game.rules.marketTickMs;
  return game.advanceMarket(state, { now });
}

function trade(state, type, amount, now = start) {
  const result = game.trade(state, type, ticker, amount, now);
  assert.ifError(result.error);
  return result.state;
}

function restore(state, now = start) {
  const stored = new Map();
  const storage = { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) };
  game.save(storage, state);
  return game.load(storage, now);
}

test('reference P/E increases with equity risk and is absent for the bond fund', () => {
  const equities = Object.values(game.investments).filter(asset => asset.type !== 'Bond ETF');
  equities.sort((a, b) => a.volatility - b.volatility);
  let previousPE = 0;
  for (const { referencePE } of equities) {
    assert.ok(referencePE > previousPE);
    previousPE = referencePE;
  }
  assert.equal(game.investments.bond.referencePE, undefined);
});

test('confirmations and transactions use the same quote, and buy-in weights fractional shares', () => {
  const opening = game.newGame(null, start, event);
  const first = game.quote(opening, 'buy-investment', ticker, 10_000, start);
  assert.equal(first.sharePrice, game.marketPrices(opening)[ticker]);
  let state = trade(opening, 'buy-investment', 10_000);
  assert.equal(state.transactions.at(-1).sharePrice, first.sharePrice);
  assert.equal(game.averageBuyIn(state, ticker), first.sharePrice);

  const secondTime = start + game.rules.marketTickMs;
  state = game.pauseGame(advance(state, 1), secondTime, { interaction: true });
  const second = game.quote(state, 'buy-investment', ticker, 23_100, state.clock.deadline + 1);
  assert.notEqual(second.sharePrice, first.sharePrice);
  state = restore(trade(state, 'buy-investment', 23_100, state.clock.deadline + 1));
  const expected = Math.round(33_100 / (10_000 / first.sharePrice + 23_100 / second.sharePrice));
  assert.equal(state.transactions.at(-1).sharePrice, second.sharePrice);
  assert.equal(game.averageBuyIn(state, ticker), expected);
  assert.notEqual(expected, Math.round((first.sharePrice + second.sharePrice) / 2));

  const report = game.endMonth(state, { now: secondTime, random: event });
  state = restore(game.continueGame(report, secondTime, event));
  assert.equal(game.averageBuyIn(state, ticker), expected);
  const sale = game.quote(state, 'sell-investment', ticker, undefined, secondTime);
  state = trade(state, 'sell-investment', undefined, secondTime);
  assert.equal(state.transactions.at(-1).sharePrice, sale.sharePrice);
  assert.equal(game.averageBuyIn(state, ticker), null);
  state = trade(state, 'buy-investment', 10_000, secondTime);
  assert.equal(game.averageBuyIn(state, ticker), sale.sharePrice);
});

test('older saves keep earlier quotes and investments without guessing the old purchase price', () => {
  let legacy = trade(game.newGame(null, start, event), 'buy-investment', 10_000);
  legacy = advance(legacy, 8);
  delete legacy.market.seed;
  delete legacy.market.trend;
  delete legacy.transactions[0].sharePrice;

  let state = restore(legacy, start + 40_000);
  assert.equal(state.cash, legacy.cash);
  assert.equal(state.holdings[ticker], legacy.holdings[ticker]);
  assert.deepEqual(state.market.samples, legacy.market.samples);
  assert.equal(game.averageBuyIn(state, ticker), null);
  state = trade(advance(state, 9), 'buy-investment', 12_400, start + 45_000);
  assert.equal(game.averageBuyIn(state, ticker), null);
  const corrupt = { ...state, transactions: [...state.transactions, { ...state.transactions.at(-1), sharePrice: 0 }] };
  assert.equal(restore(corrupt), null);
  state = trade(state, 'sell-investment', undefined, start + 45_000);
  state = trade(state, 'buy-investment', 10_000, start + 45_000);
  assert.equal(game.averageBuyIn(restore(state), ticker), game.marketPrices(state)[ticker]);
});

test('bull and bear reversals wait for trading-day openings and persist through month end', () => {
  const seed = 1_102_733_535 / 0x100000000;
  const initial = game.newGame(null, start, () => seed);
  assert.equal(game.marketTrend(initial), 'bull');
  assert.equal(game.marketTrend(advance(initial, 10)), 'bull');
  assert.equal(game.marketTrend(advance(initial, 11)), 'bear');
  assert.equal(game.marketTrend(advance(initial, 12)), 'bear');
  assert.equal(game.marketTrend(advance(initial, 13)), 'bull');

  const firstReport = game.endMonth(initial, { now: start, random: event });
  const monthTwo = game.continueGame(firstReport, start, event);
  const secondReport = game.endMonth(monthTwo, { now: start, random: event });
  assert.equal(game.marketTrend(secondReport), 'bear');
  const monthThree = game.continueGame(restore(secondReport), start, event);
  assert.equal(game.marketTrend(monthThree), 'bear');
  assert.equal(game.marketTrend(advance(monthThree, 2)), 'bear');
  assert.equal(game.marketTrend(advance(monthThree, 3)), 'bull');
  assert.equal(game.marketPrices(monthThree)[ticker], secondReport.reports.at(-1).market[ticker].price);
});

test('pausing, saving and taking skipped ticks in batches produce the same market path', () => {
  const initial = trade(game.newGame(null, start, event), 'buy-investment', 57_125);
  const pausedAt = start + 30_000;
  const paused = restore(game.pauseGame(initial, pausedAt, { interaction: true }));
  const resumedAt = pausedAt + 120_000;
  assert.equal(advance(paused, 60), paused);
  const resumed = game.resumeGame(paused, resumedAt);
  const caughtUp = advance(resumed, 60);

  let stepByStep = initial;
  for (let tick = 1; tick <= 60; tick++) stepByStep = advance(stepByStep, tick);
  assert.deepEqual(caughtUp.market, stepByStep.market);
  assert.deepEqual(caughtUp.holdings, stepByStep.holdings);

  const result = game.endMonth(resumed, { now: resumedAt, random: event });
  const report = result.reports[0];
  assert.equal(report.dailyCloses.length, game.rules.daysPerMonth);
  assert.deepEqual(report.dailyCloses.at(-1), game.marketPrices(caughtUp));
  assert.equal(restore(result).market.seed, caughtUp.market.seed);
});
