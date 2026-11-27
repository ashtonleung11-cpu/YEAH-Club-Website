const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const source = readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8');
const game = vm.runInNewContext(source + '\nMoneyverse');
const start = 1_000_000;
const random = () => 0.35;
const fresh = () => game.newGame(null, start, random);
const settle = (state, timedOut = false) => game.endMonth(state, { now: start, random, timedOut });
const advance = state => game.continueGame(settle(state), start, random);
const reload = state => game.load({ getItem: () => JSON.stringify(state) }, start);

function trade(state, type, site, amount) {
  const result = game.trade(state, type, site, amount, start);
  assert.ifError(result.error);
  return result.state;
}

test('the new downtown businesses earn their seasonal and recession payouts after opening', () => {
  const tutoring = trade(fresh(), 'buy-business', 'tutoring');
  assert.equal(settle(tutoring).reports[0].businessProfit, 0);
  const opened = advance(tutoring);
  assert.equal(settle(opened).reports[1].businessProfit, 12_500);
  const examSeason = settle(advance(opened));
  assert.equal(examSeason.reports[2].businessProfit, 19_000);
  assert.equal(examSeason.reports[2].profits[0].demandBonus, 6_500);

  const services = trade(trade(fresh(), 'buy-business', 'laundry'), 'buy-business', 'electronics');
  const downturn = game.endMonth(advance(services), { now: start, random: () => 0.15 });
  const report = reload(downturn).reports[1];
  assert.equal(report.eventId, 'recession');
  assert.equal(report.profits.find(row => row.id === 'laundry').profit, 16_000);
  assert.equal(report.profits.find(row => row.id === 'electronics').profit, 33_000);
  assert.equal(report.businessProfit, 49_000);
});

test('a developer code credits the balance once per hour and keeps test runs separate', () => {
  const initial = trade(fresh(), 'deposit-savings', 'savings', 100);
  const first = game.applyDeveloperCode(initial, 450_000);
  assert.ifError(first.error);
  const credited = reload(first.state);
  assert.equal(credited.cash, initial.cash + 1_000_000);
  assert.equal(credited.actions, 5);
  assert.match(game.applyDeveloperCode(credited, 450_000).error, /already used/);
  assert.ok(game.applyDeveloperCode(credited, 449_999).error);
  assert.equal(game.applyDeveloperCode(credited, 450_001).state.cash, credited.cash + 1_000_000);

  const report = settle(credited);
  const baseline = settle(initial);
  assert.equal(report.reports[0].developerCredit, 1_000_000);
  assert.equal(report.reports[0].before, baseline.reports[0].before);
  assert.equal(report.reports[0].cashChange - baseline.reports[0].cashChange, 1_000_000);
  assert.equal(game.results(reload(report)).achievements.length, 0);
  assert.ok(game.applyDeveloperCode(report, 450_001).error);
});

test('the market calendar features a local business and offers a profitable delivery every month', () => {
  for (const [site, market] of Object.entries(game.localMarkets)) {
    const routes = new Set();
    for (let month = 1; month <= game.rules.months; month++) {
      const order = game.marketOrder(site, month);
      routes.add(order.id);
      assert.equal(game.businesses[order.business].market, site);
      assert.equal(game.demandBonus(order.business, month), game.businesses[order.business].profit / 4);
      assert.notEqual(site, order.to);
      assert.ok(order.payment > order.supplies && order.supplies > 0);
    }
    assert.equal(routes.size, market.orders.length);
  }
  assert.equal(game.demandBonus('cafe', 1), 0);
});

test('each new shop can be bought, upgraded and sold, and earns only after its opening month', () => {
  for (const [id, shop] of Object.entries(game.businesses).filter(([, shop]) => shop.market)) {
    let state = trade(fresh(), 'buy-business', id);
    assert.equal(game.totals(state).businessValue, shop.price);
    assert.equal(settle(state).reports[0].businessProfit, 0);
    state = trade(advance(state), 'upgrade-business', id);
    const bonus = game.demandBonus(id, 2);
    const report = settle(state).reports[1];
    assert.equal(report.businessProfit, shop.profit + game.rules.upgradeProfit + bonus);
    assert.equal(report.profits[0].demandBonus ?? 0, bonus);
    assert.equal(game.trade(state, 'sell-business', id, undefined, start).state.cash, state.cash + shop.price);
    assert.ok(reload(state));
  }

  let state = trade(fresh(), 'buy-business', 'nursery');
  state = trade(state, 'buy-business', 'bakery');
  state = trade(advance(state), 'buy-business', 'bikes');
  assert.match(game.quote(state, 'buy-business', 'print').error, /up to 3/);
  state = trade(state, 'sell-business', 'nursery');
  state = trade(advance(state), 'buy-business', 'print');
  assert.equal(Object.keys(state.owned).length, 3);
});

test('pickup locks a single order and payment survives saving, pausing, and using the last action', () => {
  const startState = fresh();
  const order = game.marketOrder('farmers', 1);
  assert.ok(game.quote({ ...startState, cash: order.supplies - 1 }, 'pickup-order', 'farmers', undefined, start).error);
  assert.ok(game.quote(startState, 'pickup-order', 'market', undefined, start).error);
  let state = trade(startState, 'pickup-order', 'farmers');
  assert.equal(state.cash, startState.cash - order.supplies);
  assert.equal(state.actions, game.rules.actions - 1);
  assert.ok(game.trade(state, 'pickup-order', 'makers', undefined, start).error);
  assert.ok(game.trade(state, 'deliver-order', 'farmers', undefined, start).error);
  state = trade(state, 'buy-business', 'nursery');
  while (state.actions > 0) state = trade(state, 'deposit-savings', 'savings', 100);
  state = reload(state);
  assert.equal(state.actions, 0);
  assert.equal(game.monthlyDelivery(state).to, order.to);
  assert.ok(game.quote(state, 'deliver-order', order.to, undefined, state.clock.deadline).error);
  const frozen = game.pauseGame(state, start + 1000, { interaction: true });
  assert.equal(game.quote(frozen, 'deliver-order', order.to, undefined, state.clock.deadline + 1000).cashChange, order.payment);
  assert.ok(game.quote(game.pauseGame(state, start + 1000), 'deliver-order', order.to).error);
  const paid = reload(trade(frozen, 'deliver-order', order.to));
  assert.equal(paid.cash, state.cash + order.payment);
  assert.equal(paid.actions, 0);
  assert.equal(game.monthlyDelivery(paid).net, order.payment - order.supplies);
  assert.ok(game.trade(paid, 'deliver-order', order.to, undefined, start).error);
  const duplicate = { ...paid, transactions: [...paid.transactions, paid.transactions.at(-1)] };
  assert.equal(reload(duplicate), null);
});

test('reports account for a delivery once and expire unfinished orders on both ways of ending a month', () => {
  const original = fresh();
  const order = game.marketOrder('makers', 1);
  const picked = trade(original, 'pickup-order', 'makers');
  for (const timedOut of [false, true]) {
    const baseline = settle(original, timedOut);
    for (const delivered of [false, true]) {
      const final = settle(delivered ? trade(picked, 'deliver-order', order.to) : picked, timedOut);
      const net = (delivered ? order.payment : 0) - order.supplies;
      assert.equal(final.cash - baseline.cash, net);
      assert.equal(final.reports[0].cashChange - baseline.reports[0].cashChange, net);
      assert.equal(final.reports[0].before, baseline.reports[0].before);
      assert.equal(game.monthlyDelivery(reload(final), 1).delivered, delivered);
      const next = game.continueGame(final, start, random);
      assert.equal(game.monthlyDelivery(next), null);
      assert.ok(game.trade(next, 'deliver-order', order.to, undefined, start).error);
      assert.equal(trade(next, 'pickup-order', 'makers').transactions.at(-1).orderId, game.marketOrder('makers', 2).id);
    }
  }
});

test('the final score includes actual delivery earnings and awards Market Courier after three completions', () => {
  let state = fresh();
  let earned = 0;
  for (let month = 1; month <= game.rules.months; month++) {
    if (month <= 3) {
      const order = game.marketOrder('farmers', month);
      state = trade(trade(state, 'pickup-order', 'farmers'), 'deliver-order', order.to);
      earned += order.payment - order.supplies;
    }
    state = advance(state);
  }
  const result = game.results(reload(state));
  assert.equal(state.phase, 'finished');
  assert.equal(result.completedDeliveries, 3);
  assert.equal(result.deliveryEarnings, earned);
  assert.ok(result.achievements.includes('Market Courier'));
});

test('five actions can be spent each month and reloading cannot refill them', () => {
  let state = fresh();
  assert.equal(state.actions, 5);
  for (let remaining = 4; remaining >= 0; remaining--) {
    state = reload(trade(state, 'deposit-savings', 'savings', 100));
    assert.equal(state.actions, remaining);
  }
  assert.match(game.trade(state, 'deposit-savings', 'savings', 100, start).error, /no actions left/i);
  for (const timedOut of [true, false]) {
    assert.equal(game.continueGame(settle(state, timedOut), start, random).actions, 5);
  }
  assert.equal(advance(trade(fresh(), 'buy-business', 'stand')).actions, 5);
});

test('older saves preserve spent actions, stand ownership, and completed reports', () => {
  for (const remaining of [0, 1, 2]) {
    const legacy = { ...fresh(), version: 1, actions: remaining };
    const restored = reload(legacy);
    assert.equal(restored.actions, remaining + 3);
    assert.equal(reload(restored).actions, restored.actions);
  }
  assert.equal(reload({ ...fresh(), version: 1, actions: 3 }), null);
  assert.equal(reload({ ...fresh(), actions: 6 }), null);
  let legacy = settle(trade(advance(trade(fresh(), 'buy-business', 'stand')), 'upgrade-business', 'stand'));
  legacy.version = 1;
  legacy.actions = 1;
  delete legacy.owned.stand.produce;
  delete legacy.reports[1].profits[0].sales;
  const archived = reload(legacy);
  assert.equal(archived.actions, 1);
  assert.equal(archived.owned.stand.produce, 'apples');
  assert.equal(archived.owned.stand.upgraded, true);
  assert.equal(archived.reports[1].profits[0].sales, undefined);
  const next = game.continueGame(archived, start, random);
  assert.equal(next.actions, 5);
  assert.equal(next.cash, legacy.cash);
  assert.equal(settle(next).reports[2].businessProfit, 30_000);
});

test('the produce choice sets demand, wholesale expense and the single payout after the opening month', () => {
  const initial = fresh();
  assert.equal(game.selectStandProduce(initial, 'herbs', start), initial);
  const bought = trade(initial, 'buy-business', 'stand');
  assert.equal(bought.owned.stand.produce, 'apples');
  assert.equal(settle(bought).reports[0].profits.length, 0);
  const frozen = game.pauseGame(bought, start + 1000, { interaction: true });
  const chosen = game.selectStandProduce(frozen, 'strawberries', frozen.clock.deadline + 1);
  assert.equal(chosen.cash, bought.cash);
  assert.equal(chosen.actions, bought.actions);
  assert.equal(chosen.transactions.length, bought.transactions.length);
  assert.equal(game.selectStandProduce(chosen, 'unknown', start), chosen);
  assert.equal(game.selectStandProduce(bought, 'herbs', bought.clock.deadline), bought);
  const paused = game.pauseGame(bought, start + 1000);
  assert.equal(game.selectStandProduce(paused, 'herbs', start + 1000), paused);
  const opened = advance(reload(chosen));
  const apples = game.selectStandProduce(opened, 'apples', start);
  const sale = game.eligibleBusinesses(opened)[0].sales;
  assert.deepEqual({ ...sale }, { product: 'strawberries', units: 70, revenue: 42_000, cost: 21_000, profit: 21_000 });
  for (const timedOut of [false, true]) {
    const close = reload(settle(opened, timedOut));
    assert.deepEqual({ ...close.reports[1].profits[0].sales }, { ...sale });
    assert.equal(close.reports[1].businessProfit, 21_000);
    assert.equal(close.cash - settle(apples, timedOut).cash, 6_000);
    assert.equal(game.selectStandProduce(close, 'apples', start), close);
  }
  const upgraded = trade(opened, 'upgrade-business', 'stand');
  assert.equal(upgraded.owned.stand.produce, 'strawberries');
  assert.equal(settle(upgraded).reports[1].businessProfit, 36_000);
  const boom = game.endMonth(upgraded, { now: start, random: () => 0 });
  assert.equal(boom.reports[1].businessProfit, 54_000);
  assert.equal(boom.reports[1].profits[0].sales.profit, 21_000);
  const next = advance(opened);
  assert.equal(game.eligibleBusinesses(next)[0].profit, 12_000);
  const herbs = game.selectStandProduce(next, 'herbs', start);
  assert.equal(game.eligibleBusinesses(herbs)[0].profit, 18_000);
  const sold = trade(herbs, 'sell-business', 'stand');
  assert.equal(sold.cash - herbs.cash, 120_000);
  assert.equal(settle(sold).reports[2].profits.length, 0);
  assert.equal(trade(sold, 'buy-business', 'stand').owned.stand.produce, 'apples');
});
