const MoneyverseDeveloper = (() => {
  const saveKey = 'moneyverse-test-save-v1';
  const checkpointKey = 'moneyverse-test-checkpoint-v1';
  const tabKey = 'moneyverse-test-tab';
  const accessKey = 'moneyverse-test-access-until';
  const hourMs = 60 * 60 * 1000;
  const emailWindowMs = 15 * 60 * 1000;

  const scenarios = {
    fresh: { name: 'Fresh test', description: 'Start in Town Center with $5,000 and five actions.' },
    shortfall: { name: 'Liquid balance warning', description: 'Start at the Town Center with negative cash and a café as a fixed asset.' },
    payday: { name: 'Payday advance', description: 'Start at the Payday Counter with a $300 advance already on the books.' },
    portfolio: { name: 'Stock and bond holdings', description: 'Start at the Stock Exchange with NVDA and BND holdings.' },
    delivery: { name: 'Delivery in progress', description: 'Carry an order to the customer and test that drop-off pays once.' },
    pool: { name: 'Pool phone repair', description: 'Stand just north of the pool. Resume and walk south to trigger the repair.' },
  };

  function tabValue(key) {
    try { return sessionStorage.getItem(key); }
    catch { return null; }
  }

  function testTab() {
    return tabValue(tabKey) === 'true';
  }

  function setTestTab(active) {
    if (active) sessionStorage.setItem(tabKey, 'true');
    else sessionStorage.removeItem(tabKey);
  }

  function unlocked(now = Date.now()) {
    return Number(tabValue(accessKey)) > now;
  }

  function unlock(validForMs, now = Date.now()) {
    if (!Number.isSafeInteger(validForMs) || validForMs <= 0 || validForMs > 2 * hourMs) return false;
    sessionStorage.setItem(accessKey, String(now + validForMs));
    return true;
  }

  function codeSchedule(now = Date.now()) {
    const start = Math.floor(now / hourMs) * hourMs;
    const next = start + hourMs;
    return {
      currentWindow: [start, start + emailWindowMs],
      nextWindow: [next, next + emailWindowMs],
      secondsUntilNext: Math.ceil((next - now) / 1000),
    };
  }

  function pauseTest(state, now = Date.now()) {
    if (state.phase !== 'playing') return { ...state, testRun: true };
    const started = Moneyverse.startClock({ ...state, testRun: true }, now);
    if (started.clock.pausedAt === undefined) return Moneyverse.pauseGame(started, now);
    const { interactionPause, ...clock } = started.clock;
    return { ...started, clock };
  }

  function makeScenario(id, now = Date.now()) {
    if (!Object.hasOwn(scenarios, id)) return null;
    const locations = MoneyverseTown.testLocations;
    let state = { ...Moneyverse.newGame(MoneyverseTown.spawn, now, () => 0.35), testRun: true };
    const trade = (type, asset, amount) => {
      const result = Moneyverse.trade(state, type, asset, amount, now);
      if (result.error) throw new Error(result.error);
      state = result.state;
    };
    switch (id) {
      case 'shortfall':
        trade('buy-business', 'cafe');
        state = { ...Moneyverse.setTestCash(state, -22_500), player: locations.town.position, testEvent: 'expense' };
        break;
      case 'payday':
        trade('payday-advance', '30000');
        state = { ...state, player: locations.payday.position };
        break;
      case 'portfolio':
        trade('buy-investment', 'growth', 50_000);
        trade('buy-investment', 'bond', 50_000);
        state = { ...state, player: locations.exchange.position };
        break;
      case 'delivery':
        trade('pickup-order', 'makers');
        state = { ...state, player: locations[Moneyverse.monthlyDelivery(state).to].position };
        break;
      case 'pool':
        state = { ...state, player: locations.pool.position };
        break;
    }
    return pauseTest(state, now);
  }

  function stepClock(state, milliseconds, now = Date.now()) {
    if (!state.testRun || state.phase !== 'playing' || !state.clock) return state;
    const running = Moneyverse.resumeGame(state, now);
    const clock = { ...running.clock };
    const step = Math.max(0, Math.min(milliseconds, clock.deadline - now));
    clock.deadline -= step;
    clock.incidentAt -= step;
    if (clock.coffeeEndsAt !== undefined) clock.coffeeEndsAt -= step;
    return { ...running, clock };
  }

  function triggerBill(state, id, now = Date.now()) {
    if (state.clock?.charged || !Object.hasOwn(Moneyverse.incidents, id)) return state;
    const running = stepClock(state, 0, now);
    if (running === state || now >= running.clock.deadline) return state;
    return { ...running, clock: { ...running.clock, incidentId: id, incidentAt: now } };
  }

  function snapshot(state) {
    return JSON.stringify({ format: 'moneyverse-test-v1', capturedAt: new Date().toISOString(), game: state }, null, 2);
  }

  function controls(state, { active, live, saved, checkpoint, money }) {
    const button = (action, label, style = 'subtle', disabled = false) =>
      `<button class="button ${style}" type="submit" value="${action}"${disabled ? ' disabled' : ''}>${label}</button>`;
    const select = (id, label, choices, current = '') =>
      `<label for="test-${id}">${label}</label><select id="test-${id}" name="${id}">${choices.map(([value, text]) =>
        `<option value="${value}"${String(value) === String(current) ? ' selected' : ''}>${text}</option>`).join('')}</select>`;
    if (!active) return `<form id="developer-tools-form" class="test-tools">
      <p>Open a separate test save. Copy your current run to reproduce a bug or start from scratch.</p>
      <div class="button-row">${button('resume-test', 'Resume test save', 'primary', !saved)}
        ${button('copy-game', 'Copy regular save', 'subtle', !state)}
        ${button('fresh-test', 'Start fresh test')}</div>
      <p id="test-status" role="status" class="small-note"></p>
    </form>`;

    const { rules, incidents, monthlyEvents } = Moneyverse;
    return `<form id="developer-tools-form" class="test-tools" novalidate>
      <p>Test save${state ? ` · Month ${state.month}${live ? ` · Day ${Moneyverse.marketDay(state)}` : ''}` : ''}</p>
      <p id="test-status" role="status" class="small-note"></p>
      ${live ? `<details class="bank-section" id="test-time-panel" open>
        <summary>Time and events</summary><div class="bank-options">
          <div class="button-row">${button('quote', '+5 seconds')}${button('day', '+1 trading day')}${button('deadline', 'Run to deadline')}</div>
          <div class="test-field">${select('event', 'Month-end event',
            [['', 'Random event'], ...Object.entries(monthlyEvents).map(([id, event]) => [id, event.title])], state.testEvent)}
            ${button('event', 'Set event')}</div>
          <div class="test-field">${select('bill', 'Surprise bill', Object.entries(incidents).map(([id, bill]) => [id, bill.title]), state.clock?.incidentId)}
            ${button('bill', 'Trigger bill', 'subtle', state.clock?.charged)}</div>
        </div>
      </details>
      <details class="bank-section" id="test-player-panel">
        <summary>Cash, actions, and travel</summary><div class="bank-options">
          <div class="test-field"><label for="test-cash">Cash balance (dollars)</label>
            <input id="test-cash" name="cash" type="text" inputmode="decimal" maxlength="15" value="${(state.cash / 100).toFixed(2)}">
            ${button('cash', 'Set cash')}${button('add-cash', `Add ${money(rules.developerCredit)}`)}</div>
          <div class="test-field">${select('actions', 'Actions left', Array.from({ length: rules.actions + 1 }, (_, n) => [n, n]), state.actions)}
            ${button('actions', 'Set actions')}${button('refill', 'Refill actions')}</div>
          <div class="test-field">${select('location', 'Teleport to', Object.entries(MoneyverseTown.testLocations).map(([id, place]) => [id, place.name]))}
            ${button('teleport', 'Teleport and resume')}</div>
        </div>
      </details>` : ''}
      <details class="bank-section" id="test-scenario-panel"${live ? '' : ' open'}>
        <summary>Scenarios</summary><div class="bank-options">
          <p>Loading a scenario replaces the current test save.</p>
          <div class="test-field">${select('scenario', 'Scenario', Object.entries(scenarios).map(([id, item]) => [id, item.name]), 'fresh')}
            ${button('scenario', 'Load scenario')}</div>
          <p class="small-note" id="test-scenario-note">${scenarios.fresh.description}</p>
          <div class="button-row">${button('copy-game', 'Copy regular save')}</div>
        </div>
      </details>
      <details class="bank-section" id="test-snapshot-panel">
        <summary>Checkpoint and bug snapshot</summary><div class="bank-options">
          <p>Save a checkpoint before reproducing a bug. Restore it to try again or download the game state for a bug report.</p>
          <div class="button-row">${button('checkpoint', 'Save checkpoint', 'subtle', !state)}
            ${button('restore', 'Restore checkpoint', 'subtle', !checkpoint)}
            ${button('download', 'Download snapshot', 'subtle', !state)}</div>
        </div>
      </details>
      <div class="button-row">${button('exit-test', 'Return to regular game')}</div>
    </form>`;
  }

  return { saveKey, checkpointKey, scenarios, testTab, setTestTab, unlocked, unlock, pauseTest, makeScenario,
    stepClock, triggerBill, snapshot, controls, codeSchedule };
})();
