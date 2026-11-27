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

function trade(state, type, site) {
  const result = game.trade(state, type, site, undefined, start);
  assert.ifError(result.error);
  return result.state;
}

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
  assert.equal(state.actions, 1);
  assert.ok(game.trade(state, 'pickup-order', 'makers', undefined, start).error);
  assert.ok(game.trade(state, 'deliver-order', 'farmers', undefined, start).error);
  state = reload(trade(state, 'buy-business', 'nursery'));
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
