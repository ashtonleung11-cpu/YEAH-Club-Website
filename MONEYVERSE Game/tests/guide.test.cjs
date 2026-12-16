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
  assert.equal(guide.plan(state).site, 'bank');
  assert.equal(guide.plan(state).completed, 0);
  assert.equal(guide.plan(state).walkTo, 'bank');
  for (const [id, place] of Object.entries(town.places)) {
    assert.ok(guide.locations[id]);
    const point = town.positionOrSpawn({ x: place.x, y: place.y + 25 });
    assert.equal(town.nearby(point)?.id, id);
  }
});

test('restarting sends the guide to the Bank and a manual stop works after skipping the tour', () => {
  const state = ranked.start(town.spawn, now, null);
  const walker = town.createWalker();
  walker.setRoute(guide.plan(state).walkTo);
  const initialY = walker.actor.y;
  walker.advance(0.5);
  assert.ok(walker.actor.y < initialY);
  const skipped = reload({ ...state, guide: { ...guide.progress(state), enabled: false } });
  assert.equal(guide.plan(skipped).walkTo, null);
  skipped.guide.pin = 'exchange';
  walker.setRoute(guide.plan(skipped).walkTo);
  walker.advance(10);
  assert.equal(walker.actor.stop, 'exchange');
  assert.equal(guide.plan(skipped).enabled, false);
  skipped.guide.pin = null;
  assert.equal(guide.plan(skipped).walkTo, null);
  const delivery = trade(skipped, 'pickup-order', 'farmers');
  assert.equal(guide.plan(delivery).site, 'makers');
  assert.equal(guide.plan(delivery).walkTo, null);
});

test('a free tour can move past optional tasks without inventing trades or skipping deliveries', () => {
  const state = start();
  for (const stop of ['bank', 'business', 'exchange', 'market', 'farmers']) {
    const plan = guide.plan(state);
    assert.equal(plan.walkTo, stop);
    assert.equal(plan.canAdvance, true);
    const progress = guide.progress(state);
    state.guide = { ...progress, skipped: [...progress.skipped, plan.next.id] };
  }
  assert.equal(guide.plan(state).walkTo, 'town');
  assert.equal(guide.plan(state).canAdvance, false);
  assert.equal(guide.plan(state).completed, 0);
  assert.equal(state.cash, game.rules.startCash);
  assert.equal(state.actions, game.rules.actions);
  assert.equal(state.transactions.length, 0);
  const delivery = trade(state, 'pickup-order', 'farmers');
  assert.equal(guide.plan(delivery).walkTo, 'makers');
  assert.equal(guide.plan(delivery).canAdvance, false);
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

test('the Town Guide walks to every service on clear paths and waits without blocking staff', () => {
  const sites = Object.keys(town.places).filter(id => id !== 'guide');
  for (const from of sites) {
    const walker = town.createWalker();
    walker.setRoute(from);
    walker.advance(30);
    for (const to of sites) {
      const trip = town.createWalker(walker.actor);
      trip.setRoute(to);
      const actor = trip.actor;
      for (let i = 0; i < 500 && actor.walking; i++) {
        const { x, y } = actor;
        assert.equal(actor.stop, null);
        trip.advance(1 / 20);
        assert.ok(Math.hypot(actor.x - x, actor.y - y) <= 7.401, `${from} to ${to} jumped`);
        const valid = town.positionOrSpawn(actor);
        assert.equal(valid.x, actor.x, `${from} to ${to} hit an obstacle`);
        assert.equal(valid.y, actor.y);
        assert.ok(actor.x < 1122 || actor.y < 400 || actor.y > 524, 'avoid the pool');
      }
      assert.equal(actor.stop, to);
      const { x, y } = actor;
      trip.advance(5);
      assert.equal(actor.x, x);
      assert.equal(actor.y, y);
      assert.equal(town.nearby({ x, y: y + 28 }, actor)?.id, 'guide');
      assert.equal(town.nearby(town.testLocations[to].position, actor)?.id, to);
    }
  }
});

test('a new destination redirects the moving guide, and the saved route survives a reload', () => {
  const walker = town.createWalker();
  walker.setRoute('makers');
  walker.advance(4);
  assert.equal(walker.actor.walking, true);
  assert.equal(walker.actor.facing, 'right');
  const { x, y } = walker.actor;
  const save = reload({ ...start(), guidePosition: { x, y } });
  const restored = town.createWalker(save.guidePosition);
  restored.setRoute('library');
  assert.equal(restored.actor.x, x);
  assert.equal(restored.actor.y, y);
  restored.advance(0.1);
  assert.ok(restored.actor.x < x);
  restored.advance(15);
  assert.equal(restored.actor.stop, 'library');
  restored.setRoute('coffee');
  restored.advance(0.2);
  assert.equal(restored.actor.y, town.createWalker(restored.actor).actor.y);
  assert.equal(restored.actor.facing, 'right');
  restored.setRoute('business');
  restored.advance(20);
  assert.equal(restored.actor.stop, 'business');
  assert.equal(town.nearby({ x: 490, y: 460 }, restored.actor), null);
});

test('the guide can wait mid-route, return home, and recover from a missing or invalid position', () => {
  const { actor, setRoute, advance } = town.createWalker({ x: -42, y: 30 });
  assert.equal(actor.x, town.places.guide.x);
  assert.equal(actor.y, town.places.guide.y);
  setRoute('bank');
  advance(0.5);
  const { x, y } = actor;
  assert.equal(actor.facing, 'up');
  setRoute('guide');
  advance(3);
  assert.equal(actor.x, x);
  assert.equal(actor.y, y);
  assert.equal(actor.stop, null);
  setRoute('bank');
  advance(2);
  assert.equal(actor.stop, 'bank');
  const player = town.move({ x: actor.x, y: actor.y + 75 }, 0, -1, 80, actor);
  assert.ok(player.y > actor.y + 20);
  assert.equal(town.nearby(player, actor)?.id, 'guide');
  setRoute(null);
  advance(10);
  assert.equal(actor.x, town.places.guide.x);
  assert.equal(actor.y, town.places.guide.y);
  assert.equal(actor.stop, null);
});

test('the opening walk brings the guide face to face with the player before the Bank', () => {
  const { actor, setRoute, advance } = town.createWalker();
  const player = town.spawn;
  const distance = () => Math.hypot(actor.x - player.x, actor.y - player.y);
  setRoute('welcome');
  assert.ok(actor.walking);
  for (let i = 0; i < 80 && actor.walking; i++) {
    const before = distance();
    advance(1 / 30);
    assert.ok(distance() < before);
    assert.ok(before - distance() < 3, 'the guide should walk without jumping');
  }
  assert.equal(actor.stop, 'welcome');
  assert.equal(actor.facing, 'left');
  assert.equal(actor.y, player.y);
  assert.ok(actor.x > player.x && distance() > 22);
  assert.equal(town.nearby(player, actor), actor);
  const meeting = { x: actor.x, y: actor.y };
  advance(5);
  assert.equal(actor.x, meeting.x);
  assert.equal(actor.y, meeting.y);

  const restored = town.createWalker(meeting);
  restored.setRoute(guide.plan(start()).walkTo);
  for (let i = 0; i < 120 && restored.actor.walking; i++) {
    const { x, y } = restored.actor;
    restored.advance(1 / 30);
    const valid = town.positionOrSpawn(restored.actor);
    assert.ok(Math.hypot(valid.x - x, valid.y - y) < 5, 'walk around the Town Center sign');
    assert.equal(valid.x, restored.actor.x);
    assert.equal(valid.y, restored.actor.y);
  }
  assert.equal(restored.actor.stop, 'bank');
});

test('skipping at any point in the greeting lets the guide walk home', () => {
  for (const seconds of [0, 0.2, 0.7, 1.2, 3]) {
    const walker = town.createWalker();
    walker.setRoute('welcome');
    walker.advance(seconds);
    const { x, y } = walker.actor;
    const restored = town.createWalker({ x, y });
    assert.equal(restored.actor.x, x);
    assert.equal(restored.actor.y, y);
    restored.setRoute(null);
    restored.advance(3);
    assert.equal(restored.actor.x, town.places.guide.x);
    assert.equal(restored.actor.y, town.places.guide.y);
    assert.equal(restored.actor.walking, false);
  }
});
