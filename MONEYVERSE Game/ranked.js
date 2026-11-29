const MoneyverseRanked = (game => {
  const version = 1;
  const monthLength = game.rules.monthSeconds * 1000;
  const maxEvents = game.rules.months * (2 * game.rules.actions + Math.ceil(game.rules.monthSeconds / game.coffee.seconds) + 3) + 1;
  const trades = new Set([
    'buy-business', 'upgrade-business', 'sell-business', 'buy-investment', 'sell-investment',
    'deposit-savings', 'withdraw-savings', 'open-cd', 'payday-advance', 'repay-payday',
    'buy-coffee', 'pickup-order', 'deliver-order',
  ]);

  const validSeed = seed => Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff;
  const randomFor = (seed, month, salt) => game.seededRandom((seed ^ Math.imul(month, 0x9e3779b9) ^ salt) >>> 0);
  const opening = (seed, month) => randomFor(seed, month, 0x85ebca6b);
  const settlement = (seed, month) => randomFor(seed, month, 0xc2b2ae35);

  function validTicket(ticket) {
    return typeof ticket?.token === 'string' && ticket.token.length <= 512 && validSeed(ticket.seed);
  }

  function runOf(state) {
    const run = state?.rankedRun;
    return !state?.testRun && validTicket(run) && Array.isArray(run.events) && run.events.length <= maxEvents ? run : null;
  }

  function start(player, now, ticket) {
    if (!validTicket(ticket)) return game.newGame(player, now);
    const state = game.newGame(player, now, opening(ticket.seed, 1));
    return { ...state, rankedRun: { token: ticket.token, seed: ticket.seed, events: [] } };
  }

  function record(state, updated, event, now) {
    const run = runOf(state);
    if (!run || updated === state) return updated;
    const elapsed = game.elapsedMonthMs(state.clock, now);
    return {
      ...updated,
      rankedRun: { ...run, events: [...run.events, { ...event, month: state.month, elapsed }] },
    };
  }

  function closeMonth(state, timedOut, now) {
    const run = runOf(state);
    const updated = game.endMonth(state, { timedOut, now, random: run ? settlement(run.seed, state.month) : undefined });
    return record(state, updated, { kind: 'close', produce: state.owned.stand?.produce ?? null }, now);
  }

  function nextMonth(state, now) {
    const run = runOf(state);
    return game.continueGame(state, now, run ? opening(run.seed, state.month + 1) : undefined);
  }

  function replay(seed, events, availableTime) {
    if (!validSeed(seed) || !Array.isArray(events) || !events.length || events.length > maxEvents) return null;
    let state = game.newGame(null, 0, opening(seed, 1));
    let previous = 0;
    let total = 0;
    for (const event of events) {
      if (state.phase !== 'playing' || !event || event.month !== state.month) return null;
      const now = event.elapsed;
      if (!Number.isSafeInteger(now) || now < previous || now > monthLength || total + now > availableTime) return null;
      previous = now;
      state = game.advanceMarket(state, { now });

      if (event.kind === 'close') {
        const ownsStand = Boolean(state.owned.stand);
        if (ownsStand ? !Object.hasOwn(game.standProducts, event.produce) : event.produce !== null) return null;
        if (ownsStand) state = game.selectStandProduce(state, event.produce, Math.min(now, monthLength - 1));
        state = game.endMonth(state, { now, timedOut: now === monthLength, random: settlement(seed, state.month) });
        state = game.continueGame(state, 0, opening(seed, state.month + 1));
        total += now;
        previous = 0;
        continue;
      }
      if (event.kind === 'pool') {
        if (state.poolRepair) return null;
        state = game.chargePoolRepair(state);
        continue;
      }
      if (now === monthLength) return null;
      if (event.kind === 'bill') {
        if (state.clock.charged || now < state.clock.incidentAt) return null;
        state = game.chargeIncident(state);
        continue;
      }
      if (event.kind !== 'trade' || !trades.has(event.type) || typeof event.id !== 'string') return null;
      const trade = game.trade(state, event.type, event.id, event.amount, now);
      if (trade.error) return null;
      state = trade.state;
    }

    if (state.phase !== 'finished') return null;
    const netWorth = game.results(state).netWorth;
    return Number.isSafeInteger(netWorth) && netWorth > 0 ? netWorth : null;
  }

  return { version, maxEvents, runOf, start, record, closeMonth, nextMonth, replay };
})(typeof module === 'object' && module.exports ? require('./engine.js') : Moneyverse);

if (typeof module === 'object' && module.exports) module.exports = MoneyverseRanked;
