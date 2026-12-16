(async () => {
  const { rules, businesses, localMarkets, investments, certificates, payday, coffee, incidents, poolIncident, events, failureMessages } = Moneyverse;
  const app = document.querySelector('#app');
  const service = document.querySelector('#service');
  const pauseDialog = document.querySelector('#pause-dialog');
  const dialog = document.querySelector('#dialog');
  const dialogContent = document.querySelector('#dialog-content');
  const incidentDialog = document.querySelector('#incident');
  const testToolsButton = document.querySelector('#test-tools-button');
  const pauseToolsButton = pauseDialog.querySelector('[data-action="developer-tools"]');
  const requestedTestMode = MoneyverseDeveloper.testTab();
  let canDevelop = requestedTestMode && await MoneyverseDeveloper.hasAccess();
  const testMode = canDevelop;
  if (requestedTestMode && !testMode) {
    try { MoneyverseDeveloper.setTestTab(false); } catch { /* Storage may be unavailable. */ }
  }
  const testSaveKey = testMode ? MoneyverseDeveloper.saveKey : undefined;
  let accessRequest;
  const boardUrl = location.pathname.startsWith('/moneyverse/') ? '/leaderboard' : 'https://yeahub.org/leaderboard';
  const rankingEndpoint = '/api/moneyverse/leaderboard';
  let startingRun = false;
  const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', trailingZeroDisplay: 'stripIfInteger' });
  const money = cents => currency.format(cents / 100);
  const signedMoney = cents => cents > 0 ? `+${money(cents)}` : money(cents);
  const rate = points => `${points > 0 ? '+' : ''}${points / 100}%`;
  const tone = value => value > 0 ? 'gain' : value < 0 ? 'loss' : '';
  const timePerMonth = `${rules.monthSeconds / 60} minutes`;

  const { conversations } = TownDialogue;
  const guide = MoneyverseGuide(Moneyverse, MoneyverseTown, money, signedMoney);

  let state;
  let storageAvailable = true;
  let screen = 'home';
  let notice = '';
  let modalKind = '';
  let town;
  let marketAsset = 'growth';
  let marketPeriod = 'closes';
  let marketMonth = null;

  try {
    state = Moneyverse.load(window.localStorage, Date.now(), testSaveKey);
    if (state?.clock?.interactionPause) commit(Moneyverse.resumeGame(state));
    if (state) screen = 'game';
  } catch {
    storageAvailable = false;
  }

  function commit(updated) {
    state = updated;
    try {
      Moneyverse.save(window.localStorage, updated, testSaveKey);
      storageAvailable = true;
    } catch {
      storageAvailable = false;
    }
  }

  function playTrade(type, id, amount) {
    const now = Date.now();
    const result = Moneyverse.trade(state, type, id, amount, now);
    if (!result.error) result.state = MoneyverseRanked.record(state, result.state, { kind: 'trade', type, id, amount }, now);
    return result;
  }

  function rows(items) {
    return `<dl class="ledger">${items.map(([label, value, valueTone = '']) =>
      `<div><dt>${label}</dt><dd class="${valueTone}">${value}</dd></div>`).join('')}</dl>`;
  }

  function balanceSheetRows(balance) {
    const {
      cash, investmentValue = 0, savings = 0, liquidBalance,
      businessValue = 0, cdValue = 0, debt = 0, netWorth,
    } = balance;
    return [
      ['Cash', money(cash), cash < 0 ? 'loss' : ''],
      ['Investments', money(investmentValue)],
      ['Savings', money(savings)],
      ['Liquid balance', money(liquidBalance), liquidBalance < 0 ? 'loss' : ''],
      ['Business assets', money(businessValue)],
      ['Locked CDs', money(cdValue)],
      ['Outstanding debt', money(debt)],
      ['Net worth', money(netWorth)],
    ];
  }

  function runEnded() {
    return state?.phase === 'finished' || state?.phase === 'failed';
  }


  // NPC lines are plain text. Instructional prompts still work when a line is blank.
  function quoteText(text) {
    const span = document.createElement('span');
    span.textContent = text;
    return span.innerHTML;
  }

  function guideLine(id) {
    const line = TownDialogue.guide[id];
    return line ? `<blockquote>“${quoteText(line)}”</blockquote>` : '';
  }

  const portrait = `<svg class="guide-portrait" viewBox="0 0 24 24" aria-hidden="true" shape-rendering="crispEdges">
    <rect width="24" height="24" fill="#d8ebbc"/><path fill="#eeb643" d="M3 24v-4h3v-2h12v2h3v4z"/>
    <path fill="#955e40" d="M10 17h4v4h-4z"/><path fill="#c88a5b" d="M5 8h14v7h-2v3H7v-3H5z"/>
    <path fill="#513927" d="M5 9h2v4H5zm12 0h2v4h-2z"/><path fill="#173b2e" d="M6 3h12v4h2v2H4V7h2zM9 11h1v2H9zm5 0h1v2h-1zm-3 4h3v1h-3z"/>
    <path fill="#ffdf70" d="M11 4h2v2h-2z"/></svg>`;

  function info(id, label) {
    return `<button type="button" class="term-button" data-action="term" data-id="${id}" aria-label="Explain ${label}">i</button>`;
  }

  function routeBar() {
    const { site, hint, pin, walkTo, canAdvance } = guide.plan(state);
    const walkingTour = walkTo && walkTo !== 'guide';
    return `<div id="route-bar" ${site ? '' : 'hidden'}>
      ${site ? `<div role="status"><strong>${guide.name(site)}</strong>${walkingTour ? '<span data-guide-status></span>' : `<span>${hint}</span>`}</div>
        ${pin ? '<button class="text-button" data-action="unpin">Clear route</button>' :
          canAdvance ? '<button class="text-button" data-action="skip-step">Next stop →</button>' : ''}` : ''}
    </div>`;
  }

  function missions() {
    const { steps, completed, next, title, enabled, pin } = guide.plan(state);
    return `<section class="missions" aria-label="Optional missions">
      <h3>${title} <span>${completed}/${steps.length}</span></h3>
      <progress value="${completed}" max="${steps.length}" aria-label="Missions completed"></progress>
      <ol>${steps.map(step => {
        const active = enabled && !pin && step === next;
        const status = step.done ? 'Complete' : step.skipped ? 'Skipped' : active ? 'Next' : 'Optional';
        return `<li class="${step.done ? 'complete' : active ? 'current' : ''}">
          <span aria-hidden="true">${step.done ? '✓' : step.skipped ? '–' : active ? '→' : '○'}</span>
          <span><span class="visually-hidden">${status} </span>${step.label}</span></li>`;
      }).join('')}</ol>
    </section>`;
  }

  function updateGuide(changes) {
    commit({ ...state, guide: { ...guide.progress(state), ...changes } });
    refreshHud();
  }

  function visitSite(site, menu) {
    const { visited, pin } = guide.progress(state);
    if ((menu && !visited.includes(site)) || pin === site) {
      updateGuide({ visited: menu ? [...new Set([...visited, site])] : visited, pin: pin === site ? null : pin });
    }
  }

  function meetGuide() {
    if (!freezeRound(true)) return;
    // Use the same modal throughout so the game stays paused until the player chooses.
    modalKind = dialog.dataset.kind = 'arrival';
    dialogContent.innerHTML = `<span class="visually-hidden" id="dialog-title">Your Town Guide is coming to say hello.</span>
      <button type="button" class="button subtle" data-action="skip-tutorial">Skip tutorial</button>`;
    app.querySelector('#route-bar').innerHTML = '<strong>Meet your Town Guide</strong>';
    dialog.showModal();
    town.greet(() => {
      if (!dialog.open) return;
      refreshHud();
      showWelcome();
    });
  }

  function showWelcome() {
    const controls = matchMedia('(pointer: coarse)').matches
      ? 'Hold a direction button to walk. Tap Interact near a person or door.'
      : 'Move with WASD or the arrow keys. Press E near a person or door.';
    openDialog({
      title: 'Hi! I’m your Town Guide', kind: 'welcome', label: 'Start tutorial',
      body: `<div class="guide-intro">${portrait}<p>Grow your starting <strong>$5,000</strong> over 12 months. Your score is the change in your net worth.</p></div>
        ${guideLine('welcome')}
        <div class="guide-welcome">
          <h3>Follow me to the Bank</h3><p>${controls} Look for the yellow arrow above me. Talk to me at each stop or choose <strong>Next stop</strong> to keep walking.</p>
          <h3>Take your time</h3><p>Walking and talking are free. You have five financial actions each month. Conversations and menus pause the timer.</p>
          <p>All steps are optional. Open <strong>Guide</strong> anytime to change the hints or replay the tutorial.</p>
        </div>`,
      secondary: '<button type="button" class="button subtle" data-action="skip-tutorial">Skip tutorial</button>',
    });
  }

  function introduceStop(site) {
    const { next, hint, canAdvance, pin, enabled } = guide.plan(state);
    const job = Moneyverse.monthlyDelivery(state);
    const dropoff = job && !job.delivered && job.to === site;
    const pickup = !job && localMarkets[site] && next?.id === 'pickup';
    const topic = dropoff ? 'dropoff' : pickup ? 'pickup' : site;
    const npc = conversations[site];
    const task = dropoff ? `Deliver ${job.cargo.toLowerCase()}` :
      pickup ? 'Pick up an order' : guide.locations[site];
    const line = guideLine(topic);
    const detail = line ? '' : npc?.tip ?? (site === 'payday'
      ? 'Check the cost of an advance here. Any unpaid balance comes out of your paycheck at month end.'
      : `A coffee doubles your walking speed for up to ${coffee.seconds} seconds.`);
    const note = dropoff ? `Collect ${money(job.payment)} before month end. Drop-off is free.` :
      pickup ? 'Check the payment and packing costs before you confirm.' :
      next?.site === site && hint !== task ? hint : '';
    const onward = canAdvance
      ? '<button type="button" class="button subtle" data-action="skip-step">Next stop →</button>'
      : pin && enabled && next?.site !== site
        ? '<button type="button" class="button subtle" data-action="unpin">Resume tour</button>' : '';
    openDialog({
      title: 'Town Guide', kind: 'introduction',
      body: `<div class="guide-intro">${portrait}<div><h3>${guide.name(site)}</h3><p>${task}</p></div></div>
        ${line || `<blockquote>“${quoteText(detail)}”</blockquote>`}
        ${note ? `<p>${note}</p>` : ''}`,
      label: dropoff ? 'Meet the customer' : npc?.service ?? `Visit ${guide.name(site)}`,
      secondary: `<button type="button" class="text-button" id="dialog-cancel">Back to town</button>${onward}`,
      confirm: () => showService(site, true),
    });
  }

  function showGuide() {
    if (!freezeRound(true)) return;
    const { enabled, hint, site, walkTo } = guide.plan(state);
    const onTour = walkTo && walkTo !== 'guide';
    openDialog({
      title: 'Town Guide', kind: 'guide', label: 'Back to town',
      body: `<div class="guide-intro">${portrait}<div><h3>${site ? guide.name(site) : 'Explore at your own pace'}</h3>
        <p>${hint || 'Choose Walk with guide to visit this month’s stops together, or mark a destination on the map.'}</p></div></div>
        ${onTour ? `<p class="guide-directions">${town.guide.walking
          ? 'Follow the yellow arrow. Your guide will wait for you at the next stop.'
          : 'Walk up to the guide under the arrow. Press E or tap Interact for an introduction.'}</p>` : ''}
        <section class="advisor"><h3>Tips for your game</h3>${guide.advisor(state).map(tip => `<p>${tip}</p>`).join('')}</section>
        <div class="guide-options">
          <button class="button subtle" data-action="toggle-guide">${enabled ? 'Turn off hints' : 'Walk with guide'}</button>
          <button class="button subtle" data-action="replay-tutorial">Replay tutorial</button>
          <button class="button subtle" data-action="glossary">Money terms</button>
          <button class="button subtle" data-action="map">Town map</button>
        </div>
        ${missions()}
        <p class="small-note">Missions are optional. They don’t affect your score. ${state.month > 1 ? 'Open each location’s menu to explore its topic.' : ''}</p>
        ${guide.progress(state).skipped.length ? '<button class="text-button" data-action="restore-steps">Restore skipped steps</button>' : ''}`,
    });
  }

  function replayTutorial(index = 0) {
    const keys = Object.keys(guide.lessons);
    const id = keys[index];
    const [title, text] = guide.lessons[id];
    const last = index === keys.length - 1;
    openDialog({
      title: 'First month tutorial', kind: 'lesson', label: last ? 'Back to guide' : 'Next step',
      body: `<div class="guide-intro">${portrait}<div><p>Step ${index + 1} of ${keys.length}</p><h3>${title}</h3></div></div>
        ${guideLine(id)}<p>${text}</p>
        ${index === 0 ? '<p>Use WASD, the arrow keys or the on-screen directions to walk. Press E or tap Interact.</p>' : ''}
        <button class="text-button" data-action="guide">Exit replay</button>`,
      secondary: index ? `<button class="button subtle" data-action="replay-tutorial" data-id="${index - 1}">Previous</button>` : '',
      confirm: () => last ? showGuide() : replayTutorial(index + 1),
    });
  }

  function showMap() {
    if (!freezeRound(true)) return;
    const { width, height, places } = MoneyverseTown;
    const position = MoneyverseTown.positionOrSpawn(state.player);
    const { site, pin } = guide.plan(state);
    const entries = Object.entries(guide.locations);
    const point = ({ x, y }) => `left:${x / width * 100}%;top:${y / height * 100}%`;
    openDialog({
      title: 'Town map', kind: 'map', label: 'Back to town',
      body: `<div class="map-caption"><strong id="map-position"></strong><span>Choose where the guide walks next</span></div>
        <div class="map-preview">
          <canvas aria-hidden="true"></canvas>
          ${entries.map(([id], i) => {
            const place = id === 'guide' ? town.guide : places[id];
            const marker = { x: place.x, y: place.roof !== undefined ? place.roof + 46 : place.y };
            if (id === 'town') marker.y -= 56;
            return `<button class="map-pin${id === site ? ' selected' : ''}" data-action="route" data-id="${id}" style="${point(marker)}" aria-label="Mark ${place.name}">${i + 1}</button>`;
          }).join('')}
          <span class="map-player" style="${point(position)}"></span>
        </div>
        <div class="map-list">${entries.map(([id, text], i) => `
          <button class="${id === site ? 'selected' : ''}" data-action="route" data-id="${id}">
            <span>${i + 1}</span><div><strong>${places[id].name}</strong><small>${text}</small></div>
          </button>`).join('')}</div>`,
      secondary: pin ? '<button class="button subtle" data-action="unpin">Clear route</button>' : '',
    });
    const player = MoneyverseTown.overview(dialog.querySelector('canvas'), position, town.guide);
    dialog.querySelector('#map-position').textContent = `You’re in ${player.district}`;
  }

  function explainTerm(id) {
    const definitions = guide.glossary(state);
    const [title, text] = definitions[id] ?? [];
    openDialog({
      title: title ?? 'Money terms',
      body: text ? `<p>${text}</p>` : Object.values(definitions).map(([name, description]) =>
        `<details class="inset definition"><summary>${name}</summary><p>${description}</p></details>`).join(''),
      label: text ? 'Got it' : 'Back to guide',
      confirm: text ? undefined : showGuide,
    });
  }

  function lessonAt(site, menu) {
    const { enabled, next, steps } = guide.plan(state);
    if (!enabled || state.month !== 1) return '';
    let id;
    if (deliveryDestination() === site) id = 'dropoff';
    else if (next?.id === 'pickup' && localMarkets[site]) id = 'pickup';
    else if (next?.site === site) id = next.id;
    else if (['exchange', 'market'].includes(site) && !steps.find(step => step.id === site)?.skipped) id = site;
    if (!id || !guide.lessons[id]) return '';
    const [title, instruction] = guide.lessons[id];
    const text = id === 'bank' && state.cash < 50000
      ? 'Try a smaller deposit. Leave some cash available for unexpected bills.' : instruction;
    const example = menu && id === 'bank' && state.cash >= 50000
      ? '<button type="button" class="text-button" data-action="try-deposit">Fill in $500 →</button>' : '';
    return `<div class="service-lesson"><strong>${title}</strong><p>${text}</p>${example}</div>`;
  }

  function reportTips(report, current) {
    const { change, good, watch, action, last } = guide.feedback(state, report);
    const progress = current && guide.progress(state).enabled ? guide.plan(state) : null;
    return `<section class="report-tips">
      <h3>Net worth change <span class="${tone(change)}">${signedMoney(change)}</span></h3>
      ${progress ? `<p>Month ${report.month} missions completed <strong>${progress.completed}/${progress.steps.length}</strong></p>` : ''}
      ${progress && report.month === 1 ? `${guideLine('report')}<p>${guide.lessons.report[1]}</p>` : ''}
      <p><strong>Income and gains</strong> ${good}</p>
      <p><strong>Costs and risks</strong> ${watch}</p>
      <p><strong>${last ? 'For your next run' : 'Next step'}</strong> ${action}</p>
    </section>`;
  }

  function startScreen() {
    const label = !state ? 'Play game' : runEnded() ? 'View results' : 'Resume game';
    return `<section class="intro">
      <div class="intro-copy">
        <p class="eyebrow">A financial RPG</p>
        <h1 tabindex="-1">MONEY<span>VERSE</span></h1>
        <p class="intro-lead">Explore the town, build a business, and manage your money for a year of surprises.</p>
        ${!state ? '<p class="intro-goal"><strong>New in town?</strong> Follow the Town Guide through your first month, or explore on your own.</p>' : ''}
        <div class="button-row"><button class="button primary" data-action="play">${label} <span aria-hidden="true">→</span></button>
          ${state ? '<button class="button subtle" data-action="restart">New game</button>' : ''}</div>
      </div>
      <div class="intro-rules" aria-label="Starting conditions">
        <div class="intro-stat"><span>Starting cash</span><strong>$5,000</strong></div>
        <div class="intro-stat"><span>Time to build</span><strong>${rules.months} months</strong></div>
        <div class="intro-stat"><span>Time per month</span><strong>${timePerMonth}</strong></div>
        <div class="intro-stat"><span>Actions per month</span><strong>${rules.actions}</strong></div>
        <p>Your score tracks the gain or loss on your starting $5,000.</p>
      </div>
    </section>`;
  }

  function clockSeconds(now = Date.now()) {
    if (state?.phase !== 'playing' || !state.clock) return 0;
    const { deadline, pausedAt } = state.clock;
    return Math.max(0, Math.ceil((deadline - (pausedAt ?? now)) / 1000));
  }

  function formatTime(seconds) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function countdown() {
    return `<span class="round-clock" data-clock role="timer" aria-label="Time left this month">${formatTime(clockSeconds())}</span>`;
  }

  function marketDayLabel(now) {
    return `Day ${Moneyverse.marketDay(state, now)}/${rules.daysPerMonth}`;
  }

  function dashboard(balance) {
    const score = Moneyverse.netGain(balance.netWorth);
    const advance = Moneyverse.paydayBalance(state);
    const bars = Array.from({ length: rules.months }, (_, index) => {
      const number = index + 1;
      const status = number <= state.reports.length ? 'complete' : number === state.month ? 'current' : '';
      return `<i class="${status}"></i>`;
    }).join('');
    const pips = Array.from({ length: rules.actions }, (_, index) => `<i class="${index < state.actions ? 'available' : ''}"></i>`).join('');

    return `<section class="metrics" id="game-hud" aria-label="Current game status">
      <div class="metric"><span class="metric-label">Month</span><strong>${state.month}<small> / ${rules.months}</small></strong>
        <div class="month-progress"><span class="progress" aria-hidden="true">${bars}</span>${state.phase === 'playing' ? `<small id="market-day">${marketDayLabel()}</small><small aria-hidden="true">·</small><span class="month-time">${countdown()} <small>left</small></span>` : ''}</div></div>
      <div class="metric"><span class="metric-label">Cash</span>
        <strong id="cash-balance" class="${balance.cash < 0 ? 'negative-balance' : ''}">${money(balance.cash)}</strong>
        ${advance ? `<small class="payday-owed">Payday loan owed <b id="payday-owed">${money(balance.debt)}</b></small>` : ''}</div>
      <div class="metric"><span class="metric-label">Liquid balance ${info('liquid', 'liquid balance')}</span>
        <strong id="liquid-balance" class="${balance.liquidBalance < 0 ? 'negative-balance' : ''}">${money(balance.liquidBalance)}</strong></div>
      <div class="metric"><span class="metric-label">Net worth gain ${info('worth', 'net worth gain')}</span><strong id="net-worth-gain" class="${score < 0 ? 'negative-score' : ''}">${signedMoney(score)}</strong><small>${Moneyverse.isTestRun(state) ? 'Developer test run' : MoneyverseRanked.runOf(state) ? 'Leaderboard run' : 'Compared with starting $5,000'}</small></div>
      <div class="metric"><span class="metric-label">Actions left</span><strong>${state.actions}<small> / ${rules.actions}</small></strong><span class="pips" aria-hidden="true">${pips}</span></div>
    </section>`;
  }

  function marketWatchPrices() {
    const prices = Moneyverse.marketPrices(state);
    return rows(Object.entries(investments).map(([id, asset]) => [asset.name, money(prices[id])]));
  }

  function marketTrendLabel() {
    return Moneyverse.marketTrend(state) === 'bear' ? 'Bear market' : 'Bull market';
  }

  function liquidShortfallWarning(report) {
    return `Your liquid balance was ${money(report.liquidBalance)} at the end of month ${report.month}. The game ends if it’s below $0 again after month ${report.month + 1}’s income and bills.`;
  }

  function advisorTip() {
    const tip = guide.advisor(state, { live: true })[0];
    return `<div class="advisor-tip"><button class="text-button" data-action="guide">${portrait} Town Guide</button><p>${tip}</p></div>`;
  }

  function activity() {
    const trades = state.transactions.filter(item => item.month === state.month);
    const incident = state.clock?.charged ? incidents[state.clock.incidentId] : null;
    const poolRepair = state.poolRepair?.month === state.month ? state.poolRepair : null;
    const advance = Moneyverse.paydayBalance(state);
    const delivery = Moneyverse.monthlyDelivery(state);
    const previous = state.reports.find(report => report.month === state.month - 1);
    return `<aside class="activity" id="game-activity">
      <h2>This month</h2>
      ${state.phase === 'playing' ? missions() : ''}
      ${state.phase === 'playing' && delivery && !delivery.delivered ? `<section class="delivery-reminder">
        <h3>On delivery</h3><p><strong>${delivery.cargo}</strong> → ${services[delivery.to].title}</p>
        <p>Arrive before month end to collect ${money(delivery.payment)}.</p></section>` : ''}
      ${previous?.liquidBalance < 0 ? `<p class="cash-warning">${liquidShortfallWarning(previous)}</p>` : ''}
      ${advance ? `<section class="inset payday-reminder" aria-labelledby="payday-reminder-title">
        <h3 id="payday-reminder-title">Payday loan</h3>
        <p><strong>${money(advance.dueAtDeadline)}</strong> due at month end.</p>
        <p>Repay early at the Payday Counter. Any unpaid balance comes out of this month’s paycheck.</p>
      </section>` : ''}
      ${trades.length || incident || poolRepair ? `<ul class="activity-list">${trades.map(item =>
        `<li><span>${Moneyverse.transactionLabel(item)}${item.sharePrice !== undefined ? `<small>at ${money(item.sharePrice)} per share</small>` : ''}</span><strong class="${tone(item.cashChange)}">${signedMoney(item.cashChange)}</strong></li>`).join('')}
        ${incident ? `<li><span>${incident.title}</span><strong class="loss">${signedMoney(-state.clock.incidentCost)}</strong></li>` : ''}
        ${poolRepair ? `<li><span>Pool phone repair</span><strong class="loss">${signedMoney(-poolRepair.cost)}</strong></li>` : ''}</ul>` : ''}
      ${state.actions === 0 && state.phase === 'playing' && state.month < rules.months ? `<p class="small-note">You’ll have ${rules.actions} more actions next month.</p>` : ''}
      ${state.phase === 'playing' && guide.progress(state).enabled ? advisorTip() : ''}
      ${previous ? `<div class="last-event"><span class="eyebrow">Last month’s event</span><strong>${events[previous.eventId].title}</strong>
        <button class="text-button" data-action="history" data-month="${previous.month}">Review month ${previous.month} →</button></div>` : ''}
      ${state.phase === 'playing' ? `<section class="market-watch" aria-labelledby="market-watch-title">
        <h3 id="market-watch-title">Market watch</h3>
        <p><strong id="market-watch-trend">${marketTrendLabel()}</strong> ${info('trend', 'market trends')} · Quotes update every five seconds in town.</p>
        <div id="market-watch-prices">${marketWatchPrices()}</div>
      </section>` : ''}
    </aside>`;
  }

  function townCenter() {
    const expected = Moneyverse.eligibleBusinesses(state).reduce((sum, business) => sum + business.profit, 0);
    const advance = Moneyverse.paydayBalance(state);
    return `<section class="inset">
        <h3>Expected cash this month</h3>
        ${rows([['Regular income', signedMoney(rules.income), 'gain'],
          ...(advance ? [['Payday repayment at month end', signedMoney(-advance.dueAtDeadline), 'loss']] : []),
          ['Living expenses', signedMoney(-rules.expenses), 'loss'], ['Business profit before events', money(expected)]])}
        <p class="small-note">The month closes automatically when time runs out. End it here to advance directly to payday.</p>
      </section>
      <div class="panel-actions"><button class="button primary" data-action="end-month">End month ${state.month} <span aria-hidden="true">→</span></button>
        <span>${state.actions ? `You can end the month with ${state.actions} unused ${state.actions === 1 ? 'action' : 'actions'}.` : 'You’ve used all your actions.'}</span></div>`;
  }

  function tradeButton(type, id, text, style = 'subtle') {
    const offer = Moneyverse.quote(state, type, id);
    return `<button class="button ${style}" data-action="trade" data-type="${type}" data-id="${id}"${offer.error ? ` disabled title="${offer.error}"` : ''}>${text}</button>`;
  }

  function standCounter(owned) {
    const month = owned && owned.purchaseMonth < state.month ? state.month : state.month + 1;
    if (month > rules.months) return '';
    return `<fieldset class="stand-stock"><legend>${owned ? 'Choose what to sell' : 'Customer orders'} for month ${month}</legend>
      <p>${owned ? 'Pick one product. Changing it costs no action, and your choice carries into next month.' : 'When you own the stand, pick one product to sell. Apple bags are stocked first.'}</p>
      ${Object.entries(Moneyverse.standProducts).map(([id, product]) => {
        const sales = Moneyverse.standSales(id, month);
        const details = `<span><strong>${product.name}</strong><small>${sales.units} ordered · Sell for ${money(product.retail)} each · Pay the grower ${money(product.wholesale)} each</small></span>
          <b>${money(sales.profit)} profit</b>`;
        return owned
          ? `<label class="stand-product"><input type="radio" name="stand-produce" value="${id}"${owned.produce === id ? ' checked' : ''}>${details}</label>`
          : `<div class="stand-product">${details}</div>`;
      }).join('')}
      <p class="small-note">${owned?.upgraded ? `Your upgrade adds ${money(rules.upgradeProfit)} to the listed profit before the economic event.` : 'Profits shown are before upgrades and economic events.'}</p>
    </fieldset>`;
  }

  function businessDistrict(ids) {
    const ownedCount = Object.keys(state.owned).length;
    return `<p>Business slots used <strong>${ownedCount} / ${rules.businessLimit}</strong>. Each shop starts paying the month after purchase.</p>
      <div class="shop-list">${ids.map(id => {
        const business = businesses[id];
        const owned = state.owned[id];
        const profit = business.profit + (owned?.upgraded ? rules.upgradeProfit : 0);
        const wait = owned?.purchaseMonth === state.month;
        const firstProfitMonth = owned ? owned.purchaseMonth + 1 : state.month + 1;
        const timing = firstProfitMonth > rules.months ? 'No profit before this game ends.' : `First profit in month ${firstProfitMonth}.`;
        return `<section class="shop-card">
          <div class="shop-heading"><h3>${business.name}</h3><span class="tag${owned ? ' owned' : ''}">${owned ? (owned.upgraded ? 'Upgraded' : 'Owned') : money(business.price)}</span></div>
          <p>${business.description}</p>
          ${id === 'stand' ? standCounter(owned) : `<p class="shop-fact">${money(profit)} per month <span>before ${business.market || business.examBonus ? 'demand bonuses and ' : ''}events</span></p>`}
          ${business.examBonus ? `<p class="small-note"><strong>Exam demand</strong> adds ${money(business.examBonus)} in months 3, 6, 9, and 12.</p>` : ''}
          ${business.recessionFactor ? `<p class="small-note"><strong>Recession profit</strong> ${money(Math.round(profit * business.recessionFactor))} per month.</p>` : ''}
          ${!owned || wait ? `<p class="small-note">${timing}</p>` : ''}
          ${!owned && state.actions > 0 && state.cash < business.price ? '<p class="small-note loss">You don’t have enough cash for this business.</p>' : ''}
          ${owned && !owned.upgraded && state.actions > 0 && state.cash < rules.upgradeCost ? '<p class="small-note loss">You need $1,000 in cash to upgrade.</p>' : ''}
          <div class="button-row">${owned
            ? `${owned.upgraded ? '' : tradeButton('upgrade-business', id, 'Upgrade · $1,000')}${tradeButton('sell-business', id, `Sell for ${money(business.price)}`)}`
            : tradeButton('buy-business', id, `Buy for ${money(business.price)}`, 'primary')}</div>
        </section>`;
      }).join('')}</div>`;
  }

  function marketHall() {
    return `${businessDistrict(['stand'])}<section class="order-board"><h3>Delivery board</h3>
      <p>Both pickup markets are on the main road east of Market Hall. You can pick up one job per month. Packing costs come out of your cash.</p>
      <div class="order-list">${Object.entries(localMarkets).map(([site, market]) => {
        const order = Moneyverse.marketOrder(site, state.month);
        return `<div><h4>${order.cargo}</h4><p>${market.name} → ${services[order.to].title}</p>
          <p>Spend ${money(order.supplies)} for supplies. Earn <strong>${money(order.payment - order.supplies)} net</strong> if delivered.</p></div>`;
      }).join('')}</div></section>`;
  }

  function localMarket(site) {
    const order = Moneyverse.marketOrder(site, state.month);
    const delivery = Moneyverse.monthlyDelivery(state);
    const pickup = Moneyverse.quote(state, 'pickup-order', site);
    const next = Moneyverse.marketOrder(site, state.month + 1);
    const stallIds = Object.keys(businesses).filter(id => businesses[id].market === site);
    const nextForecast = state.month < rules.months ? ` Next month the bonus goes to the <strong>${businesses[next.business].name}</strong>.` : '';
    return `<section class="order-board"><h3>Delivery job</h3>
      <div class="order-heading"><h4>${order.cargo}</h4><span>Month ${state.month}</span></div>
      <p>Take this order to the <strong>${services[order.to].title}</strong> before month end.</p>
      ${rows([['Packing supplies', money(order.supplies)], ['Payment on delivery', money(order.payment)],
        ['Net earnings', signedMoney(order.payment - order.supplies), 'gain']])}
      ${delivery ? `<p>${delivery.delivered ? 'You finished this month’s delivery.' : `You’re carrying ${delivery.cargo.toLowerCase()} to the ${services[delivery.to].title}.`}</p>` :
        `<p>Pickup uses one action. Drop-off is free. A missed delivery earns no payment.</p>
        ${tradeButton('pickup-order', site, 'Pick up order', 'primary')}
        ${pickup.error ? `<p class="small-note">${pickup.error}</p>` : ''}`}</section>
      <section class="market-forecast"><h3>Customer demand</h3>
        <p>The <strong>${businesses[order.business].name}</strong> earns an extra ${money(Moneyverse.demandBonus(order.business, state.month))}
        this month if it was open before the month began. That’s ${rules.marketBonusPercent}% of its base profit.${nextForecast}</p></section>
      ${businessDistrict(stallIds)}`;
  }

  function deliveryDropoff(site) {
    const job = Moneyverse.monthlyDelivery(state);
    if (!job || job.delivered || job.to !== site) return '';
    return `<section class="order-board dropoff"><h3>Delivery drop-off</h3><p>The customer is ready for your ${job.cargo.toLowerCase()}.</p>
      ${tradeButton('deliver-order', site, `Deliver and collect ${money(job.payment)}`, 'primary')}</section>`;
  }

  function deliveryDestination() {
    const job = Moneyverse.monthlyDelivery(state);
    return job && !job.delivered ? job.to : null;
  }

  function moneyForm({ type, id, name, verb, minimum, max, disabled = false }) {
    const field = type.endsWith('savings') || id === 'loan' ? type : id;
    const disabledAttr = disabled || state.actions < 1 || max < minimum ? ' disabled' : '';
    return `<form class="money-form" data-type="${type}" data-id="${id}" data-max="${Math.max(0, max)}" novalidate>
      <label for="amount-${field}">${verb} ${name} (dollars)</label>
      <div class="invest-fields"><div class="amount-field"><span aria-hidden="true">$</span><input id="amount-${field}" name="amount" type="text" inputmode="decimal" maxlength="12" placeholder="${minimum / 100}" aria-describedby="error-${field}"${disabledAttr}></div>
        <button type="button" class="button subtle" data-action="max"${disabledAttr}>Max</button>
        <button type="submit" class="button primary" aria-label="${verb} ${name}"${disabledAttr}>${verb}</button></div>
      <p class="form-error" id="error-${field}" role="alert"></p>
    </form>`;
  }

  function bank(balance) {
    const score = Moneyverse.netGain(balance.netWorth);
    const actionsUsed = state.actions === 0;
    const depositCash = Math.max(0, balance.cash);
    const depositGuide = depositCash < rules.minimumSavings
      ? 'You need at least $1 in spendable cash to make a savings deposit.'
      : `Available to deposit: ${money(depositCash)} in cash.`;
    return `<section class="inset bank-balances"><h3>Balance sheet</h3>
        ${rows([...balanceSheetRows(balance), ['Gain vs. starting $5,000', signedMoney(score), tone(score)]])}
      </section>
      ${actionsUsed
        ? '<p class="bank-note bank-limit">You have no actions left this month.</p>'
        : `<p class="bank-note">${state.actions} ${state.actions === 1 ? 'action' : 'actions'} left this month. Depositing, withdrawing, and opening a CD each use one action.</p>`}
      <details class="bank-section" id="savings-section" open>
        <summary>Savings account <span>${money(balance.savings)}</span></summary>
        <div class="bank-options"><p>${rules.savingsRate / 100}% annual rate. Interest is paid monthly. Withdraw money whenever you have an action available.</p>
          ${actionsUsed ? '' : `<p class="deposit-guide${depositCash < rules.minimumSavings ? ' bank-limit' : ''}">${depositGuide}</p>`}
          ${moneyForm({ type: 'deposit-savings', id: 'savings', name: 'into savings', verb: 'Deposit', minimum: rules.minimumSavings, max: state.cash })}
          ${moneyForm({ type: 'withdraw-savings', id: 'savings', name: 'from savings', verb: 'Withdraw', minimum: rules.minimumWithdrawal, max: state.savings })}
        </div>
      </details>
      <details class="bank-section" id="cd-section">
        <summary>Certificates of deposit (CDs) <span>${money(balance.cdValue)}</span></summary>
        <div class="bank-options"><p>Certificates of deposit ${info('cd', 'certificates of deposit')}</p><p>Deposit at least $100. Your money stays locked until maturity, when the principal and interest return to cash automatically.</p>
          <div class="shop-list">${Object.entries(certificates).map(([id, plan]) => {
            const due = Moneyverse.maturityMonth(state.month, plan);
            return `<section class="shop-card"><div class="shop-heading"><h3>${plan.name}</h3><span class="tag">${plan.rate / 100}% annual rate</span></div>
              <p>${due <= rules.months ? `Pays out at the end of month ${due}.` : 'This CD would mature after the game ends.'}</p>
              ${moneyForm({ type: 'open-cd', id, name: plan.name, verb: 'Open', minimum: rules.minimumCertificate, max: state.cash, disabled: due > rules.months })}
            </section>`;
          }).join('')}</div>
          ${state.deposits.length ? `<h3 class="deposit-heading">Your open CDs</h3>${rows(state.deposits.map(deposit =>
            [`${certificates[deposit.id].name} · Due month ${deposit.due}`, money(deposit.principal)]))}` : ''}
        </div>
      </details>
      <details class="bank-section history" id="bank-history"><summary>Month history</summary>${state.reports.length ?
        `<ul>${[...state.reports].reverse().map(report => `<li><button class="history-row" data-action="history" data-month="${report.month}">
          <span><strong>Month ${report.month}</strong><small>${events[report.eventId].title}</small></span><span>${signedMoney(Moneyverse.netGain(report.netWorth))} <span aria-hidden="true">→</span></span>
        </button></li>`).join('')}</ul>` : '<p class="bank-options small-note">Your first report will appear after you end month 1.</p>'}</details>`;
  }

  function paydayCounter(balance) {
    const advance = Moneyverse.paydayBalance(state);
    if (advance) {
      return `<section class="inset">
        <h3>Payday loan repayment ${info('interest', 'compound interest')}</h3>
        ${rows([['Owed now', money(advance.total), 'loss'],
          ['Cash advanced', money(advance.principal)],
          advance.fee ? ['Original one-time fee', money(advance.fee), 'loss'] :
            ['Interest accrued', money(advance.interest), 'loss'],
          ['Owed at month end', money(advance.dueAtDeadline)],
          ['Paycheck after that repayment', money(rules.income - advance.dueAtDeadline)]])}
        <p class="small-note">Repay the current balance here without using an action. Advancing to month end takes the payoff shown above from your paycheck.</p>
        <div class="panel-actions">
          ${tradeButton('repay-payday', 'advance', `Repay ${money(advance.total)} now`, 'primary')}
          ${state.cash < advance.total ? '<span>Early repayment requires enough cash to pay in full.</span>' : ''}
        </div>
      </section>`;
    }
    if (balance.debt > 0) {
      return `<section class="inset">
        <h3>Previous bank balance</h3>
        <p>You still owe <strong>${money(balance.debt)}</strong> on an earlier bank loan. Its original terms still apply. Repay it here before taking a payday advance.</p>
        ${moneyForm({ type: 'repay-loan', id: 'loan', name: 'previous balance', verb: 'Repay', minimum: 1, max: Math.min(balance.cash, balance.debt) })}
      </section>`;
    }

    return `<p>Compound interest ${info('interest', 'compound interest')} accrues at ${payday.monthlyInterestPercent}% per full ${rules.monthSeconds / 60}-minute game month, based on how long you hold the advance. Any unpaid balance comes out of your ${money(rules.income)} paycheck when this month closes. Taking an advance costs one action.</p>
      ${state.actions === 0 ? '<p class="bank-note bank-limit">You have no actions left this month.</p>' : ''}
      <div class="shop-list">${payday.amounts.map(amount => {
        const fullMonthInterest = Moneyverse.paydayInterest(amount, rules.monthSeconds * 1000);
        return `<section class="shop-card">
          <div class="shop-heading"><h3>${money(amount)} advance</h3><span class="tag">Up to ${money(fullMonthInterest)} interest</span></div>
          <p>Repay up to <strong>${money(amount + fullMonthInterest)}</strong> if you hold it for the entire month.</p>
          <div class="button-row">${tradeButton('payday-advance', String(amount), `Take ${money(amount)} advance`, 'primary')}</div>
        </section>`;
      }).join('')}</div>`;
  }

  function marketTime(point, compact = false) {
    if (point.time !== undefined) return formatTime(point.time);
    if (point.day !== undefined) {
      if (point.day === 0) return compact ? 'Open' : 'Month opening';
      return compact ? `D${point.day}` : `Day ${point.day} close`;
    }
    const { month } = point;
    if (month < 0) {
      const months = -month;
      if (compact) return months % 12 === 0 ? `−${months / 12}y` : `−${months}m`;
      return `${months} ${months === 1 ? 'month' : 'months'} before game`;
    }
    if (month === 0) return compact ? 'Start' : 'Game opening';
    return compact ? `M${month}` : `Month ${month} close`;
  }

  function selectedMarketMonth() {
    return marketMonth && state.reports[marketMonth - 1]?.market?.[marketAsset] ? marketMonth : state.month;
  }

  function marketPoints() {
    return Moneyverse.priceHistory(state, marketAsset, marketPeriod, { month: selectedMarketMonth() });
  }

  function marketMonthPicker() {
    const selected = selectedMarketMonth();
    const months = state.reports.filter(report => report.market?.[marketAsset]).reverse();
    return `<div class="market-month">
      <label for="market-month">Game month</label>
      <select id="market-month">
        <option value="">This month (Month ${state.month})</option>
        ${months.map(({ month }) => `<option value="${month}"${month === selected ? ' selected' : ''}>Month ${month}</option>`).join('')}
      </select>
    </div>`;
  }

  function paintMarketChart() {
    const canvas = service.querySelector('#market-chart');
    if (canvas) drawMarketChart(canvas, marketPoints(), point => marketTime(point, true));
  }

  function buyInSummary(id) {
    if (!state.holdings[id]) return '';
    const average = Moneyverse.averageBuyIn(state, id);
    return `<p class="buy-in-price">${average === null
      ? 'Avg. buy-in unavailable for earlier purchases.'
      : `Avg. buy-in per share <strong>${money(average)}</strong>`}</p>`;
  }

  function peSummary({ referencePE }) {
    return referencePE ? `<p class="pe-ratio">Reference P/E <strong>${referencePE}×</strong> ${info('pe', 'P/E ratio')}</p>` : '';
  }

  function marketView() {
    const points = marketPoints();
    const latest = points.at(-1);
    const current = marketPeriod === 'current';
    const daily = marketPeriod === 'daily';
    const name = investments[marketAsset].name;
    const quote = current ? latest : Moneyverse.priceHistory(state, marketAsset, 'current').at(-1);
    const tablePoints = current ? points.slice(-12) : [...points].reverse();
    const chartLabel = current ? 'price this month' : daily ? `daily closes for month ${selectedMarketMonth()}`
      : 'monthly closing prices, including simulated pre-game history';
    const timeColumn = current ? 'Elapsed time' : daily ? 'Trading day' : 'Month';
    let note = '';
    if (current && points.length === 1) note = 'The first price move appears after five seconds in town.';
    if (daily) {
      note = `${points.length - 1} of ${rules.daysPerMonth} daily closes.`;
      if (points.some(point => point.reconstructed)) note += ' Missing closes were simulated from the saved prices.';
    }
    if (marketPeriod === 'closes') note = `${-points[0].month} months of simulated closes before the game, plus your month-end prices. Select Daily closes for individual trading days.`;
    return `${daily ? marketMonthPicker() : ''}
      <div class="market-quote"><strong>${money(quote.price)}</strong><span>Current ${name} price per share</span>
        ${quote.rate === null ? '' :
          `<span class="${tone(quote.rate)}">${rate(quote.rate)} since last update</span>`}</div>
      ${peSummary(investments[marketAsset])}
      ${buyInSummary(marketAsset)}
      <canvas id="market-chart" role="img" aria-label="${name} ${chartLabel}, ending at ${money(latest.price)}">Open the price table for the values.</canvas>
      ${note ? `<p class="market-note">${note}</p>` : ''}
      <details id="market-price-table"><summary>${current && tablePoints.length < points.length ? 'View recent prices' : 'View price table'}</summary>
        <table class="price-table"><caption class="visually-hidden">${name} ${chartLabel}</caption>
          <thead><tr><th scope="col">${timeColumn}</th><th scope="col">Price</th><th scope="col">Change</th></tr></thead>
          <tbody>${tablePoints.map(point => `<tr><th scope="row">${marketTime(point)}</th>
            <td>${money(point.price)}</td><td class="${tone(point.rate)}">${point.rate === null ? '—' : rate(point.rate)}</td></tr>`).join('')}</tbody></table>
      </details>`;
  }

  function updateMarketView(action, id) {
    if (action === 'market-asset') marketAsset = id;
    else marketPeriod = id;
    for (const choice of service.querySelectorAll(`[data-action="${action}"]`)) {
      choice.setAttribute('aria-pressed', String(choice.dataset.id === id));
    }
    redrawMarketView();
  }

  function redrawMarketView() {
    const priceTableOpen = service.querySelector('#market-price-table').open;
    service.querySelector('#market-view').innerHTML = marketView();
    service.querySelector('#market-price-table').open = priceTableOpen;
    paintMarketChart();
  }

  function stockExchange() {
    const prices = Moneyverse.marketPrices(state);
    return `<section class="market-panel" aria-labelledby="market-title">
        <h3 id="market-title">Market price history</h3>
        <p><strong>${marketTrendLabel()}</strong> ${info('trend', 'market trends')} · Stocks tend to ${Moneyverse.marketTrend(state) === 'bear' ? 'fall' : 'rise'} during this trend. Prices update every five seconds in town and freeze while you trade.</p>
        <p>Compare investments to explore diversification ${info('diversify', 'diversification')}</p>
        <div class="market-picker" role="group" aria-label="Choose an investment to chart">${Object.entries(investments).map(([id, asset]) =>
          `<button class="button subtle" data-action="market-asset" data-id="${id}" aria-pressed="${marketAsset === id}">${asset.name}</button>`).join('')}</div>
        <div class="market-picker" role="group" aria-label="Price history period">
          <button class="button subtle" data-action="market-period" data-id="closes" aria-pressed="${marketPeriod === 'closes'}">Monthly history</button>
          <button class="button subtle" data-action="market-period" data-id="daily" aria-pressed="${marketPeriod === 'daily'}">Daily closes</button>
          <button class="button subtle" data-action="market-period" data-id="current" aria-pressed="${marketPeriod === 'current'}">This month</button>
        </div>
        <div id="market-view">${marketView()}</div>
      </section>
      ${state.actions > 0 && state.cash < rules.minimumInvestment ? '<p class="small-note loss">You need at least $100 in cash to invest.</p>' : ''}
      <div class="shop-list">${Object.entries(investments).map(([id, asset]) => `<section class="shop-card">
        <div class="shop-heading"><h3>${asset.name}</h3><span class="tag">${asset.risk}</span></div>
        <p>${asset.company} · ${asset.type}</p>
        <p class="shop-fact">${money(prices[id])} <span>per share</span> · ${money(state.holdings[id])} <span>current holding</span></p>
        ${peSummary(asset)}
        ${buyInSummary(id)}
        ${moneyForm({ type: 'buy-investment', id, name: asset.name, verb: 'Buy', minimum: rules.minimumInvestment, max: state.cash })}
        ${state.holdings[id] > 0 ? tradeButton('sell-investment', id, `Sell all for ${money(state.holdings[id])}`) : ''}
      </section>`).join('')}</div>`;
  }

  function library() {
    const clinicBill = incidents.illness.cost;
    return `<p>Work each one out, then open the answer to check your reasoning.</p>
      <div class="lesson-list">
        <details class="inset" id="lesson-cash">
          <summary>Budget for a surprise bill</summary>
          <p>You earn ${money(rules.income)} and pay ${money(rules.expenses)} in living expenses, then get a ${money(clinicBill)} clinic bill. What is your balance after paying both?</p>
          <details id="answer-cash"><summary>Reveal answer</summary><p><strong>${money(rules.income - rules.expenses - clinicBill)}.</strong> Subtract ${money(rules.expenses)} for living expenses and ${money(clinicBill)} for the clinic from your ${money(rules.income)} income.</p></details>
        </details>
        <details class="inset" id="lesson-savings">
          <summary>Choose where to keep your cash</summary>
          <p>You’ll need $200 next month. Would a regular savings account or a three-month CD make that money easier to access?</p>
          <details id="answer-savings"><summary>Reveal answer</summary><p><strong>Regular savings.</strong> You can withdraw it when needed. A CD locks up the cash until maturity.</p></details>
        </details>
        <details class="inset" id="lesson-business">
          <summary>Compare two businesses</summary>
          <p>You have $2,000 in cash and want $500 left for bills. Which can you afford right now, a $2,000 Café or a $1,200 Fresh Produce Stand?</p>
          <details id="answer-business"><summary>Reveal answer</summary><p><strong>The Fresh Produce Stand.</strong> It leaves $800 in cash. Buying the Café would use all $2,000.</p></details>
        </details>
      </div>`;
  }

  function newsroom() {
    if (!state.reports.length) return '<p>The first headline will appear after month 1 closes.</p>';
    const stories = [...state.reports].reverse().map(report => {
      const impact = report.cashEvent + report.businessEvent + report.investmentEvent;
      return `<li><button class="history-row" data-action="history" data-month="${report.month}">
        <span><strong>${events[report.eventId].title}</strong><small>Month ${report.month} · View report</small></span>
        <span class="${tone(impact)}">${signedMoney(impact)}</span>
      </button></li>`;
    }).join('');
    return `<p>Browse past headlines and see how each event affected your finances.</p>
      <div class="history newsroom-history"><ul>${stories}</ul></div>`;
  }

  function coffeeStand() {
    return `<p>Take a coffee to go and move at ${coffee.speed}× walking speed for ${coffee.seconds} seconds. The purchase leaves your monthly actions available.</p>
      <div class="panel-actions">
        <button type="button" class="button primary" data-action="buy-coffee" aria-describedby="coffee-message">Buy coffee · ${money(coffee.price)}</button>
        <span id="coffee-message" role="status"></span>
      </div>`;
  }

  function gameScreen() {
    const balance = Moneyverse.totals(state);
    return `${dashboard(balance)}
      <div class="game-layout">
        <section class="town-stage" aria-labelledby="town-title">
          <div class="town-heading">
            <div class="town-location">
              <h1 id="town-title">Town</h1><span id="town-district"></span>
              <span class="coffee-boost" id="coffee-boost" hidden>${coffee.speed}× speed · <span role="timer" aria-label="Coffee boost time left"></span></span>
            </div>
            <p class="town-keys" id="town-keys"><span><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> Move</span><span><kbd>E</kbd> Interact</span><span class="town-touch-hint">Hold a direction button to move</span></p>
            <div class="town-tools">
              <button type="button" class="button subtle" data-action="guide">${portrait} Guide</button>
              <button type="button" class="button subtle" data-action="map" aria-keyshortcuts="M">Map <kbd>M</kbd></button>
              <button type="button" class="button subtle pause-button" data-action="pause" aria-keyshortcuts="Escape"><span aria-hidden="true">Ⅱ</span> Pause</button>
            </div>
          </div>
          ${routeBar()}
          <div class="town-viewport">
            <canvas width="800" height="460" tabindex="0" aria-label="Top-down town with Downtown, Market Row, Library Walk, Pond Park, and Market Square east of Market Hall" aria-describedby="town-keys town-district town-prompt">Your browser needs canvas support to display the town.</canvas>
            <div hidden class="guide-hello">Hi!</div>
            <div hidden class="route-arrow" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M3 11H15V3L30 16L15 29V21H3Z" fill="#ffde54" stroke="#46340d" stroke-width="2.5" stroke-linejoin="round"/></svg></div>
          </div>
          <div class="town-controls">
            <p id="town-prompt" role="status"></p>
            <div class="touch-move" role="group" aria-label="Move character">
              <button type="button" data-move="left" aria-label="Move left">←</button><button type="button" data-move="up" aria-label="Move up">↑</button>
              <button type="button" data-move="down" aria-label="Move down">↓</button><button type="button" data-move="right" aria-label="Move right">→</button>
            </div>
            <button type="button" class="button subtle" data-action="interact" disabled>Interact</button>
          </div>
        </section>
        ${activity()}
      </div>
      <div class="game-bottom"><p id="notice" role="status">${notice}</p></div>`;
  }

  const services = {
    town: { title: 'Town Center', content: townCenter },
    coffee: { title: 'Coffee Stand', content: coffeeStand },
    business: { title: 'Business District', content: () => businessDistrict(['cafe', 'store', 'tutoring', 'laundry', 'electronics']) },
    bank: { title: 'Bank', content: bank },
    payday: { title: 'Payday Counter', content: paydayCounter },
    exchange: { title: 'Stock Exchange', content: stockExchange },
    market: { title: 'Market Hall', content: marketHall },
    farmers: { title: localMarkets.farmers.name, content: () => localMarket('farmers') },
    makers: { title: localMarkets.makers.name, content: () => localMarket('makers') },
    library: { title: 'Community Library', content: library },
    newsroom: { title: 'Economic Archive', content: newsroom },
  };

  function showService(site, showMenu = !conversations[site], feedback = '') {
    if (!freezeRound(true)) return;
    visitSite(site, showMenu);
    const npc = conversations[site];
    const location = services[site];
    const title = showMenu ? location.title : npc.title;
    const plan = guide.plan(state);
    const onward = feedback && plan.enabled && plan.site && plan.site !== site
      ? `<p class="onward service-notice" role="status">${feedback} Return to town and follow the arrow to <strong>${guide.name(plan.site)}</strong>.</p>` : '';
    const body = showMenu ? location.content(Moneyverse.totals(state)) : `<blockquote>“${quoteText(npc.quote)}”</blockquote><p>${quoteText(npc.tip)}</p>`;
    service.dataset.site = site;
    service.dataset.menu = String(showMenu);
    service.innerHTML = `<div class="dialog-head">
        <h2 id="service-title" tabindex="-1">${title}</h2>
        <p class="service-status">Cash ${money(state.cash)} <span aria-hidden="true">·</span> Actions left ${state.actions} / ${rules.actions} <span aria-hidden="true">·</span> ${countdown()} left (paused)</p>
      </div>
      <div class="dialog-body">${onward}${deliveryDropoff(site)}${lessonAt(site, showMenu)}${body}${feedback && !onward ? `<p class="service-notice" role="status">${feedback}</p>` : ''}</div>
      <div class="dialog-actions">
        <button class="button subtle" data-action="close-service">Back to town</button>
        ${showMenu ? '' : `<button class="button primary" data-action="service-menu">${npc.service} <span aria-hidden="true">→</span></button>`}
      </div>`;
    if (!service.open) service.showModal();
    if (site === 'coffee') refreshCoffee();
    paintMarketChart();
    service.scrollTop = 0;
    const firstControl = service.querySelector('[data-type="deliver-order"]') ??
      service.querySelector(showMenu ? '#service-title' : '[data-action="service-menu"]');
    firstControl.focus({ preventScroll: true });
  }

  function refreshService(feedback, preserveAmounts = false) {
    if (!service.open) return;
    const opened = [...service.querySelectorAll('details[id]')].map(details => [details.id, details.open]);
    const amounts = preserveAmounts ? [...service.querySelectorAll('input[name="amount"]')].map(input => [input.id, input.value]) : [];
    const scroll = service.scrollTop;
    showService(service.dataset.site, service.dataset.menu === 'true', feedback);
    for (const [id, open] of opened) document.getElementById(id).open = open;
    for (const [id, value] of amounts) document.getElementById(id).value = value;
    service.scrollTop = service.querySelector('.onward') ? 0 : scroll;
  }

  function resultsScreen() {
    const result = Moneyverse.results(state);
    const failure = result.failure ? failureMessages[result.failure] : '';
    const score = Moneyverse.netGain(result.netWorth);
    const ranked = state.phase === 'finished' ? MoneyverseRanked.runOf(state) : null;
    const best = ranked?.bestNetWorth;
    return `<section class="results">
      <div class="results-hero${failure ? ' failed' : ''}">
        ${failure
          ? `<p class="eyebrow">Run ended in month ${state.month}</p><h1 tabindex="-1">Game over</h1><p class="failure-reason">${failure}</p><p class="score-label">Net worth gain</p>`
          : `<p class="eyebrow">${state.month} months complete</p><h1 tabindex="-1">Net worth gain</h1>`}
        <strong class="score${score < 0 ? ' negative-score' : ''}">${signedMoney(score)}</strong>
        <p>Compared with starting $5,000</p>
        ${Moneyverse.isTestRun(state) ? '<p>Developer test run</p>' : ''}
        ${result.achievements.length ? `<ul class="achievements" aria-label="Achievements">${result.achievements.map(name => `<li>${name}</li>`).join('')}</ul>` : ''}</div>
      <section class="panel result-details"><h2>Final balance sheet</h2>
        ${rows(balanceSheetRows(result))}
        <h2>Across your run</h2>
        ${rows([['Businesses still owned', result.businessCount], ['Total business profit', money(result.businessProfit)],
          ...(result.developerCredit ? [['Test cash adjustments', signedMoney(result.developerCredit)]] : []),
          ...(result.completedDeliveries || result.deliveryEarnings ? [['Market orders delivered', result.completedDeliveries],
            ['Net delivery earnings', signedMoney(result.deliveryEarnings), tone(result.deliveryEarnings)]] : []),
          ['Total investment gain or loss', signedMoney(result.investmentChange), tone(result.investmentChange)],
          ['Bank interest earned', money(result.bankInterest)],
          ...(result.loanInterest ? [['Interest on previous bank loan', money(result.loanInterest), 'loss']] : []),
          ...(result.paydayInterestPaid ? [['Interest on payday advances', money(result.paydayInterestPaid), 'loss']] : []),
          ...(result.paydayFees ? [['Fees on earlier payday advances', money(result.paydayFees), 'loss']] : []),
          ['Surprise bills paid', money(result.surpriseCosts)]])}
        ${ranked ? `<div class="score-submission">
          ${Number.isSafeInteger(best)
            ? `<p role="status">Score verified. Your best net worth gain is <strong>${signedMoney(Moneyverse.netGain(best))}</strong>.</p>`
            : `<p id="score-status" class="small-note" role="status">Submitting shares your YEAH account name and net worth gain.</p>
              <button type="button" class="button primary" data-action="submit-score">Submit score</button>`}
          <a class="button subtle game-link" href="${boardUrl}" target="_blank" rel="noopener">View leaderboard</a>
        </div>` : state.phase === 'finished' && !Moneyverse.isTestRun(state)
          ? '<p class="small-note score-submission">Sign in before starting a new run to submit a leaderboard score.</p>' : ''}
        <div class="button-row"><button class="button primary" data-action="play-again">Play again</button><button class="button subtle" data-action="home">Return to homepage</button></div>
      </section>
    </section>`;
  }

  function visit(target) {
    if (syncRound()) return;
    if (target.id === 'guide') {
      visitSite('guide', true);
      const { walkTo } = guide.plan(state);
      if (walkTo && target.stop === walkTo) introduceStop(walkTo);
      else showGuide();
      return;
    }
    if (!target.secret) {
      showService(target.id);
      return;
    }
    if (!state.discoveries.includes(target.id)) {
      commit({ ...state, discoveries: [...state.discoveries, target.id] });
    }
    openDialog({
      title: target.title,
      body: `<p>${target.text}</p><p class="discovery-count">Town secrets found: ${state.discoveries.length} / ${MoneyverseTown.secretCount}</p>`,
      label: 'Back to town',
    });
  }

  function render({ focus = false } = {}) {
    town?.dispose();
    town = null;
    if (screen === 'game' && state.phase === 'playing' && !state.clock) commit(Moneyverse.startClock(state));
    refreshDeveloperButtons();
    app.innerHTML = screen === 'home' ? startScreen() : runEnded() ? resultsScreen() : gameScreen();
    const stage = app.querySelector('.town-stage');
    if (stage) {
      town = MoneyverseTown.mount(stage, {
        position: state.player,
        guideAt: state.guidePosition,
        deliveryTo: deliveryDestination(),
        active: () => roundActive() && !isPaused() && Date.now() < state.clock.deadline && !service.open && !dialog.open && !incidentDialog.open,
        speedMultiplier: () => Moneyverse.coffeeTimeLeft(state) > 0 ? coffee.speed : 1,
        onInteract: visit,
        onPosition: (player, guidePosition) => commit({ ...state, player, guidePosition }),
        onEnterPool: handlePoolEntry,
      });
      town.setDestination(guide.plan(state));
      refreshCoffee();
      if (state.phase === 'playing') town.focus();
    } else if (focus) app.querySelector('h1').focus();
    if (!storageAvailable) app.insertAdjacentHTML('beforeend', '<p class="save-warning">Browser saving is unavailable. Keep this tab open to keep your progress.</p>');
    if (screen === 'game' && state.phase === 'report') openReport(state.reports.at(-1), true);
    if (roundActive() && Moneyverse.isManuallyPaused(state)) openPauseMenu();
    syncRound();
  }

  function refreshHud() {
    app.querySelector('#game-hud').outerHTML = dashboard(Moneyverse.totals(state));
    app.querySelector('#game-activity').outerHTML = activity();
    app.querySelector('#notice').textContent = notice;
    app.querySelector('#route-bar').outerHTML = routeBar();
    town?.setDeliveryDestination(deliveryDestination());
    town?.setDestination(guide.plan(state));
  }

  function refreshMarketHud() {
    const balance = Moneyverse.totals(state);
    const prices = app.querySelector('#market-watch-prices');
    const liquidity = app.querySelector('#liquid-balance');
    prices.innerHTML = marketWatchPrices();
    app.querySelector('#market-watch-trend').textContent = marketTrendLabel();
    liquidity.textContent = money(balance.liquidBalance);
    liquidity.classList.toggle('negative-balance', balance.liquidBalance < 0);
    refreshDebtAndScore(balance);
  }

  function refreshDebtAndScore(balance) {
    const owed = app.querySelector('#payday-owed');
    if (owed) {
      const amount = money(balance.debt);
      if (owed.textContent !== amount) owed.textContent = amount;
    }

    const metric = app.querySelector('#net-worth-gain');
    const score = Moneyverse.netGain(balance.netWorth);
    const amount = signedMoney(score);
    if (metric.textContent !== amount) metric.textContent = amount;
    metric.classList.toggle('negative-score', score < 0);
  }

  function refreshCoffee(now = Date.now()) {
    const badge = app.querySelector('#coffee-boost');
    if (!badge) return;
    const seconds = Math.ceil(Moneyverse.coffeeTimeLeft(state, now) / 1000);
    const timer = badge.querySelector('[role="timer"]');
    const time = `${seconds}s`;
    badge.hidden = seconds === 0;
    if (timer.textContent !== time) timer.textContent = time;

    const button = service.open && service.querySelector('[data-action="buy-coffee"]');
    if (button) {
      const { error } = Moneyverse.quote(state, 'buy-coffee', 'coffee', undefined, now);
      button.disabled = Boolean(error);
      const message = service.querySelector('#coffee-message');
      if (message.textContent !== (error ?? '')) message.textContent = error ?? '';
    }
  }

  function buyCoffee() {
    const result = playTrade('buy-coffee', 'coffee');
    if (result.error) {
      refreshCoffee();
      return;
    }
    const found = result.state.discoveries.length > state.discoveries.length;
    commit(result.state);
    notice = found ? `Easter egg found · ${state.discoveries.length} / ${MoneyverseTown.secretCount}` : '';
    refreshHud();
    refreshCoffee();
    service.close();
  }

  function roundActive() {
    return screen === 'game' && state?.phase === 'playing';
  }

  function isPaused() {
    return state?.clock?.pausedAt !== undefined;
  }

  function freezeRound(interaction) {
    town?.pause();
    if (!roundActive()) return true;
    if (!isPaused()) {
      const frozen = Moneyverse.pauseGame(state, Date.now(), { interaction });
      if (frozen === state) {
        syncRound();
        return false;
      }
      commit(frozen);
      refreshMarketHud();
      refreshClock(state.clock.pausedAt);
    } else if (!interaction && state.clock.interactionPause) {
      const { interactionPause, ...clock } = state.clock;
      commit({ ...state, clock });
    }
    return true;
  }

  function openPauseMenu() {
    if (!roundActive() || service.open || pauseDialog.open || syncRound() || !freezeRound(false)) return;
    document.querySelector('#pause-time').textContent = formatTime(clockSeconds());
    pauseDialog.querySelector('[data-action="home"]').textContent = storageAvailable ? 'Save and return to title' : 'Return to title';
    pauseDialog.showModal();
  }

  function refreshDeveloperButtons() {
    if (testToolsButton) testToolsButton.hidden = !canDevelop || (!testMode && screen === 'game' && !runEnded());
    if (pauseToolsButton) pauseToolsButton.hidden = !canDevelop;
  }

  function refreshDeveloperAccess() {
    if (accessRequest) return accessRequest;
    accessRequest = MoneyverseDeveloper.hasAccess().then(allowed => {
      canDevelop = allowed;
      refreshDeveloperButtons();
      if (!allowed) {
        if (testMode) exitTest();
        else if (dialog.open && dialog.querySelector('#developer-tools-form')) dialog.close();
      }
      return allowed;
    }).finally(() => { accessRequest = null; });
    return accessRequest;
  }

  async function openDeveloperTools() {
    const fromPause = pauseDialog.open;
    const fromScreen = screen;
    if (!await refreshDeveloperAccess() || fromScreen !== screen || (fromPause && !pauseDialog.open)) return;
    if (!dialog.open && !service.open && !incidentDialog.open) showDeveloperTools();
  }

  function hasLocalSave(key) {
    try { return window.localStorage.getItem(key) !== null; }
    catch { return false; }
  }

  function showDeveloperTools() {
    openDialog({
      title: 'Developer tools',
      body: MoneyverseDeveloper.controls(state, {
        active: testMode, live: roundActive(), money,
        saved: hasLocalSave(MoneyverseDeveloper.saveKey),
        checkpoint: hasLocalSave(MoneyverseDeveloper.checkpointKey),
      }),
      label: pauseDialog.open ? 'Back to pause' : 'Back to game',
    });
  }

  function enterTest(updated) {
    Moneyverse.save(window.localStorage, MoneyverseDeveloper.pauseTest(updated), MoneyverseDeveloper.saveKey);
    MoneyverseDeveloper.setTestTab(true);
    location.reload();
  }

  function exitTest() {
    if (!testMode) return;
    if (state) commit(MoneyverseDeveloper.pauseTest(state));
    MoneyverseDeveloper.setTestTab(false);
    location.reload();
  }

  function runTestClock(updated, action) {
    if (updated === state) return;
    const openSections = [...dialog.querySelectorAll('details[open]')].map(section => section.id);
    const scroll = dialog.scrollTop;
    dialog.close();
    if (pauseDialog.open) pauseDialog.close();
    commit(updated);
    if (syncRound()) return;
    showDeveloperTools();
    for (const section of dialog.querySelectorAll('details')) section.open = openSections.includes(section.id);
    dialog.scrollTop = scroll;
    dialog.querySelector(`button[value="${action}"]`)?.focus({ preventScroll: true });
  }

  function downloadTestSnapshot() {
    const file = new Blob([MoneyverseDeveloper.snapshot(state)], { type: 'application/json' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = `moneyverse-test-month-${state.month}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function submitDeveloperTools(event) {
    const form = event.target;
    if (form.id !== 'developer-tools-form') return;
    event.preventDefault();
    const action = event.submitter?.value;
    const status = form.querySelector('#test-status');
    if (action === 'exit-test') {
      exitTest();
      return;
    }
    if (!action || form.dataset.checking) return;
    form.dataset.checking = 'true';
    const allowed = await refreshDeveloperAccess();
    delete form.dataset.checking;
    if (!allowed || !dialog.open || !form.isConnected) return;

    try {
      if (action === 'resume-test' || action === 'restore') {
        const key = action === 'resume-test' ? MoneyverseDeveloper.saveKey : MoneyverseDeveloper.checkpointKey;
        const saved = Moneyverse.load(window.localStorage, Date.now(), key);
        if (saved?.testRun) enterTest(saved);
        else status.textContent = 'That test save is unavailable.';
        return;
      }
      if (action === 'copy-game') {
        const original = testMode ? Moneyverse.load(window.localStorage) : state;
        if (original) enterTest(original);
        else status.textContent = 'Start a regular game before copying a save.';
        return;
      }
      if (action === 'fresh-test' || action === 'scenario') {
        const scenario = MoneyverseDeveloper.makeScenario(action === 'fresh-test' ? 'fresh' : form.elements.scenario.value);
        if (scenario) enterTest(scenario);
        return;
      }
      if (!testMode || !state) return;
      if (action === 'checkpoint') {
        const checkpoint = MoneyverseDeveloper.pauseTest(state);
        Moneyverse.save(window.localStorage, checkpoint, MoneyverseDeveloper.checkpointKey);
        form.querySelector('button[value="restore"]').disabled = false;
        status.textContent = 'Checkpoint saved.';
        return;
      }
      if (action === 'download') {
        downloadTestSnapshot();
        status.textContent = 'Snapshot downloaded.';
        return;
      }
      if (!roundActive()) return;
      switch (action) {
        case 'quote':
        case 'day':
        case 'deadline': {
          const step = action === 'quote' ? rules.marketTickMs
            : action === 'day' ? rules.monthSeconds * 1000 / rules.daysPerMonth
            : Infinity;
          runTestClock(MoneyverseDeveloper.stepClock(state, step), action);
          break;
        }
        case 'bill':
          runTestClock(MoneyverseDeveloper.triggerBill(state, form.elements.bill.value), action);
          break;
        case 'event': {
          const selected = form.elements.event.value;
          if (selected && !Object.hasOwn(Moneyverse.monthlyEvents, selected)) return;
          commit({ ...state, testEvent: selected || undefined });
          status.textContent = selected ? `Month ${state.month} will end with ${events[selected].title}.` : 'Month-end event set to random.';
          break;
        }
        case 'cash':
        case 'add-cash': {
          const value = form.elements.cash.value.trim();
          const cash = action === 'add-cash' ? state.cash + rules.developerCredit : Math.round(Number(value) * 100);
          if ((action === 'cash' && !/^-?\d+(?:\.\d{1,2})?$/.test(value)) || !Number.isSafeInteger(cash)) {
            status.textContent = 'Enter a dollar amount with up to two decimal places.';
            return;
          }
          commit(Moneyverse.setTestCash(state, cash));
          form.elements.cash.value = (state.cash / 100).toFixed(2);
          status.textContent = `Test cash set to ${money(state.cash)}.`;
          refreshHud();
          break;
        }
        case 'actions':
        case 'refill': {
          const actions = action === 'refill' ? rules.actions : Number(form.elements.actions.value);
          if (!Number.isInteger(actions) || actions < 0 || actions > rules.actions) return;
          commit({ ...state, actions });
          form.elements.actions.value = actions;
          status.textContent = `Test actions set to ${actions}.`;
          refreshHud();
          break;
        }
        case 'teleport': {
          const place = MoneyverseTown.testLocations[form.elements.location.value];
          if (!place?.position) return;
          commit({ ...state, player: MoneyverseTown.positionOrSpawn(place.position) });
          dialog.close();
          resumePlay();
          render({ focus: true });
          break;
        }
      }
    } catch {
      status.textContent = 'The browser could not update the test save.';
    }
  }

  function resumePlay() {
    if (isPaused()) commit(Moneyverse.resumeGame(state));
    if (pauseDialog.open) pauseDialog.close();
    town?.resume();
    town?.focus();
  }

  function resumeAfterInteraction() {
    if (roundActive() && state.clock.interactionPause && !service.open && !dialog.open && !incidentDialog.open && !pauseDialog.open) {
      commit(Moneyverse.resumeGame(state));
      town?.resume();
    }
  }

  function settleMonth(timedOut = false) {
    if (!roundActive() || Moneyverse.isManuallyPaused(state)) return;
    town?.pause();
    for (const overlay of [incidentDialog, dialog, service]) {
      if (overlay.open) overlay.close();
    }
    commit(MoneyverseRanked.closeMonth(state, timedOut, timedOut ? state.clock.deadline : Date.now()));
    notice = '';
    render();
  }

  function incidentCard(event, cost) {
    return `<section class="event-card surprise-card"><p class="eyebrow">Surprise bill</p><h3>${event.title}</h3>
      <p>${event.description}</p><strong class="loss">${signedMoney(-cost)} from cash</strong></section>`;
  }

  function handlePoolEntry(player) {
    const next = Moneyverse.chargePoolRepair(state);
    if (next === state) return false;
    commit(MoneyverseRanked.record(state, { ...next, player }, { kind: 'pool' }, Date.now()));
    refreshHud();
    showIncident(poolIncident, next.poolRepair.cost);
    return true;
  }

  function showIncident(event, cost) {
    if (!freezeRound(true)) return;
    incidentDialog.innerHTML = `<div class="dialog-head"><h2 id="incident-title">An unexpected expense</h2>
        <p class="service-status">${countdown()} left (paused)</p></div>
      <div class="dialog-body">${incidentCard(event, cost)}<p>Cash after paying the bill: <strong>${money(state.cash)}</strong>.</p>
        ${state.cash < 0 ? '<p class="loss">Your cash is below zero. You can withdraw savings or sell an asset if you have an action left.</p>' : ''}</div>
      <div class="dialog-actions"><button type="button" class="button primary" autofocus>Continue</button></div>`;
    incidentDialog.querySelector('button').addEventListener('click', () => incidentDialog.close());
    incidentDialog.showModal();
  }

  function refreshClock(now) {
    const day = app.querySelector('#market-day');
    const label = marketDayLabel(now);
    if (day.textContent !== label) day.textContent = label;

    const seconds = clockSeconds(now);
    const time = formatTime(seconds);
    for (const clock of document.querySelectorAll('[data-clock]')) {
      if (clock.textContent !== time) clock.textContent = time;
      clock.classList.toggle('urgent', seconds <= 15);
    }
  }

  function syncRound() {
    if (!roundActive() || isPaused()) return false;
    const now = Date.now();
    if (now >= state.clock.deadline) {
      settleMonth(true);
      return true;
    }

    const updated = Moneyverse.advanceMarket(state, { now });
    if (updated !== state) {
      commit(updated);
      refreshMarketHud();
    } else if (state.paydayTimeAtBorrow != null) {
      refreshDebtAndScore(Moneyverse.totals(state, now));
    }

    refreshClock(now);
    refreshCoffee(now);
    if (state.clock.charged || incidentDialog.open || now < state.clock.incidentAt) return false;
    town?.pause();
    const event = incidents[state.clock.incidentId];
    commit(MoneyverseRanked.record(state, Moneyverse.chargeIncident(state), { kind: 'bill' }, now));
    refreshHud();
    showIncident(event, state.clock.incidentCost);
    return true;
  }

  function openDialog({ title, body, label = 'Close', confirm, cancel = false, kind = 'info', secondary = '' }) {
    if (!freezeRound(true)) return;
    modalKind = kind;
    dialog.dataset.kind = kind;
    dialogContent.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2>
      ${roundActive() ? `<p class="service-status">${countdown()} left${isPaused() ? ' (paused)' : ''}</p>` : ''}</div>
      <div class="dialog-body">${body}</div>
      <div class="dialog-actions">${secondary}${cancel ? '<button type="button" class="button subtle" id="dialog-cancel" autofocus>Cancel</button>' : ''}
        <button type="button" class="button primary" id="dialog-confirm"${cancel ? '' : ' autofocus'}>${label}</button></div>`;
    dialogContent.querySelector('#dialog-cancel')?.addEventListener('click', () => dialog.close());
    dialogContent.querySelector('#dialog-confirm').addEventListener('click', () => {
      dialog.close();
      if (!syncRound()) confirm?.();
    });
    dialog.showModal();
    dialog.scrollTop = 0;
    if (['report', 'guide', 'map', 'lesson', 'introduction', 'welcome'].includes(kind)) {
      const titleElement = dialogContent.querySelector('#dialog-title');
      titleElement.tabIndex = -1;
      titleElement.focus({ preventScroll: true });
    }
  }

  function reportMarketCloses(report) {
    const ids = Object.keys(investments).filter(id => report.market?.[id]);
    if (!ids.length) return '';
    const prices = ids.map(id => Moneyverse.priceHistory(state, id, 'daily', { month: report.month }).slice(1));
    return `<details class="report-market">
      <summary>Daily market closes</summary>
      ${prices.some(series => series.some(point => point.reconstructed)) ? '<p>Missing closes were simulated from the saved prices.</p>' : ''}
      <div class="report-market-table" role="region" aria-label="Daily market closing prices" tabindex="0">
        <table class="price-table"><caption class="visually-hidden">Daily market closes for month ${report.month}</caption>
          <thead><tr><th scope="col">Day</th>${ids.map(id => `<th scope="col">${investments[id].name}</th>`).join('')}</tr></thead>
          <tbody>${prices[0].map(({ day }, index) => `<tr><th scope="row">${day}</th>
            ${prices.map(series => `<td>${money(series[index].price)}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>
    </details>`;
  }

  function openReport(report, current = false) {
    const event = events[report.eventId];
    const incident = incidents[report.incidentId];
    const poolRepair = state.poolRepair?.month === report.month ? state.poolRepair : null;
    const effect = report.cashEvent + report.businessEvent + report.investmentEvent;
    let effectLabel = 'No effect on your finances this month.';
    if (event.cash) effectLabel = `${signedMoney(report.cashEvent)} in cash`;
    if (report.businessEvent) effectLabel = `${signedMoney(report.businessEvent)} in ${report.target ? businesses[report.target].name : 'business'} profit`;
    if (report.investmentEvent) effectLabel = `${signedMoney(report.investmentEvent)} in ${investments.growth.name} value`;
    const finalMonth = report.month === rules.months;
    const score = Moneyverse.netGain(report.netWorth);
    const failure = report.failure ? failureMessages[report.failure] : '';
    const paidEarly = Moneyverse.earlyPaydayRepayments(state, report.month);
    const delivery = Moneyverse.monthlyDelivery(state, report.month);
    const featured = report.profits.filter(row => row.demandBonus > 0);
    const stand = report.profits.find(row => row.id === 'stand' && row.sales);
    const balanceStatus = failure
      ? `<section class="event-card cash-warning"><h3>Game over</h3><p>${failure}</p></section>`
      : current && !finalMonth && report.liquidBalance < 0
        ? `<section class="event-card cash-warning"><h3>Liquid balance warning</h3><p>${liquidShortfallWarning(report)}</p></section>`
        : '';

    openDialog({
      title: `Month ${report.month} report`,
      body: `${balanceStatus}${report.timedOut ? '<p class="timeout-note">Time ran out. The month closed automatically.</p>' : ''}
        ${reportTips(report, current)}
        ${incident ? incidentCard(incident, report.incidentCost) : ''}
        <section class="event-card"><p class="eyebrow">Economic event</p><h3>${event.title}</h3><p>${event.description}</p><strong class="${tone(effect)}">${effectLabel}</strong></section>
        ${paidEarly.total ? `<section class="event-card"><h3>Payday loan repaid early</h3>
          ${rows([['Paid at the Payday Counter', money(paidEarly.total)],
            ...(paidEarly.interest ? [['Interest included', money(paidEarly.interest)]] : []),
            ...(paidEarly.fee ? [['Fee included', money(paidEarly.fee)]] : [])])}
        </section>` : ''}
        ${delivery ? `<section class="order-board"><h3>${delivery.delivered ? 'Order delivered' : 'Delivery expired'}</h3>
          <p>${delivery.cargo} from the ${localMarkets[delivery.from].name} to the ${services[delivery.to].title}.</p>
          <p>${delivery.delivered ? `You collected ${money(delivery.payment)}.` : 'The customer’s deadline passed.'}
          Packing cost ${money(delivery.supplies)}.</p></section>` : ''}
        ${stand ? `<section class="order-board"><h3>Fresh Produce Stand receipt</h3>
          <p>Sold ${stand.sales.units} ${Moneyverse.standProducts[stand.sales.product].name.toLowerCase()}.</p>
          ${rows([['Sales revenue', money(stand.sales.revenue)], ['Wholesale cost', signedMoney(-stand.sales.cost)],
            ['Produce profit', money(stand.sales.profit)],
            ['Included in business profit after upgrades and events', money(stand.profit)]])}</section>` : ''}
        <h3>Monthly breakdown</h3>
        ${rows([['Regular income', signedMoney(rules.income), 'gain'],
          ...(report.paydayRepayment ? [[report.paydayFee ? `Payday repayment from paycheck (${money(report.paydayFee)} fee included)` :
            `Payday repayment from paycheck (${money(report.paydayInterest ?? 0)} interest included)`, signedMoney(-report.paydayRepayment), 'loss']] : []),
          ['Living expenses', signedMoney(-report.livingExpenses), 'loss'],
          ['Business profit', signedMoney(report.businessProfit), tone(report.businessProfit)], ['Cash from event', signedMoney(report.cashEvent), tone(report.cashEvent)],
          ...(report.developerCredit ? [['Test cash adjustments', signedMoney(report.developerCredit), tone(report.developerCredit)]] : []),
          ...(delivery ? [['Net delivery earnings', signedMoney(delivery.net), tone(delivery.net)]] : []),
          ...(incident ? [['Surprise bill', signedMoney(-report.incidentCost), 'loss']] : []),
          ...(poolRepair ? [['Pool phone repair', signedMoney(-poolRepair.cost), 'loss']] : []),
          ...(report.cdPayout ? [['Matured CD payout to cash', signedMoney(report.cdPayout), 'gain']] : []),
          ['Cash change from monthly activity', signedMoney(report.cashChange), tone(report.cashChange)],
          ['Investment gain or loss', signedMoney(report.investmentChange), tone(report.investmentChange)],
          ...(report.savingsInterest ? [['Interest added to savings', signedMoney(report.savingsInterest), 'gain']] : []),
          ...(report.loanInterest ? [['Loan interest added to debt', money(report.loanInterest), 'loss']] : []),
          ...(report.cdInterest ? [['Interest included in CD payout', signedMoney(report.cdInterest), 'gain']] : [])])}
        ${report.returns.length ? `<ul class="returns">${report.returns.map(row => `<li>${investments[row.id].name}: <strong class="${tone(row.change)}">${rate(row.rate)} (${signedMoney(row.change)})</strong></li>`).join('')}</ul>` : ''}
        ${reportMarketCloses(report)}
        ${featured.map(row => `<p class="small-note">Customer demand added ${money(row.demandBonus)} to the ${businesses[row.id].name}’s profit before the economic event.</p>`).join('')}
        <div class="report-totals">${rows([...balanceSheetRows(report), ['Gain vs. starting $5,000', signedMoney(score), tone(score)]])}</div>`,
      label: current ? (finalMonth || failure ? 'See final results' : `Continue to month ${report.month + 1}`) : 'Close report',
      kind: current ? 'report' : 'info',
      confirm: current ? () => {
        commit(MoneyverseRanked.nextMonth(state, Date.now()));
        render({ focus: true });
      } : undefined,
    });
  }

  function confirmTrade(type, id, amount) {
    const offer = Moneyverse.quote(state, type, id, amount);
    if (offer.error) return offer.error;
    let detail = '';
    if (type === 'pickup-order') detail = `Spend ${money(offer.order.supplies)} on packing supplies and take the ${offer.order.cargo.toLowerCase()} to the ${services[offer.order.to].title}. Deliver before month end to collect ${money(offer.order.payment)}. Supplies are spent even if you miss the deadline.`;
    if (type === 'deliver-order') detail = 'Hand the order to the customer and collect the agreed payment. Drop-off uses no monthly action.';
    if (type === 'buy-business') detail = state.month === rules.months
      ? 'The business will count toward your final net worth. The game ends before it can earn profit.'
      : `The business starts earning profit in month ${state.month + 1}.`;
    if (type === 'upgrade-business') detail = 'The upgrade adds $150 to eligible monthly profit. Resale value stays the same.';
    if (type === 'sell-business') detail = 'You receive the original purchase price. The business stops earning profit.';
    if (type === 'sell-investment') detail = 'The full holding is converted to cash at its current value.';
    if (type === 'buy-investment') detail = 'Your dollar amount can buy part of a share. The exchange uses the price shown below.';
    if (type === 'deposit-savings') detail = 'The deposit moves cash to savings, where it can earn interest at the end of the month.';
    if (type === 'withdraw-savings') detail = 'The withdrawal moves money from savings back into spendable cash.';
    if (type === 'payday-advance') detail = `Interest accrues while you hold the loan. Any unpaid balance comes out of your paycheck when month ${state.month} closes.`;
    if (type === 'repay-payday') detail = 'This pays off your payday loan in full without using an action.';
    if (type === 'repay-loan') detail = 'The payment comes out of cash and reduces your previous bank balance.';
    if (type === 'open-cd') {
      const plan = certificates[id];
      const due = Moneyverse.maturityMonth(state.month, plan);
      detail = `Locked until the end of month ${due}. You’ll get back your deposit plus ${money(Moneyverse.interest(amount, plan.rate, plan.months))} in interest.`;
    }

    const interestAtDeadline = offer.advanceTime === undefined ? null : Moneyverse.paydayInterest(offer.debtAfter, offer.advanceTime);
    const confirmLabels = { 'pickup-order': 'Confirm pickup', 'deliver-order': 'Confirm delivery', 'repay-payday': 'Confirm repayment' };
    openDialog({
      title: offer.label,
      body: `${detail ? `<p>${detail}</p>` : ''}${rows([
        ...(offer.sharePrice === undefined ? [] : [[type === 'buy-investment' ? 'Buy-in price per share' : 'Sell price per share', money(offer.sharePrice)]]),
        ['Cash change', signedMoney(offer.cashChange), tone(offer.cashChange)], ['Cash after trade', money(offer.cashAfter)],
        ...(interestAtDeadline !== null
          ? [['Interest at month end', money(interestAtDeadline), 'loss'],
            ['Total at month end', money(offer.debtAfter + interestAtDeadline), 'loss']]
          : offer.debtAfter !== undefined ? [['Remaining loan balance', money(offer.debtAfter)]] : []),
        ['Actions left afterward', offer.actionsAfter],
      ])}`,
      label: confirmLabels[type] ?? 'Confirm trade',
      cancel: true,
      confirm: () => {
        const result = playTrade(type, id, amount);
        if (result.error) {
          refreshService(result.error, true);
          return;
        }
        commit(result.state);
        notice = type === 'repay-payday' ? 'Payday loan repaid in full.'
          : `${result.label}. ${state.actions} ${state.actions === 1 ? 'action' : 'actions'} left.`;
        refreshHud();
        refreshService(notice);
        if (type === 'deposit-savings' && !service.querySelector('.onward')) {
          service.querySelector('#amount-deposit-savings:enabled')?.focus();
        }
      },
    });
    return null;
  }

  function showInstructions() {
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const billCosts = Object.values(incidents).map(bill => bill.cost);
    const advances = new Intl.ListFormat('en-US', { type: 'disjunction' }).format(payday.amounts.map(money));
    openDialog({
      title: 'How to play',
      body: `<p>Open <strong>Guide</strong> for monthly missions, tips and the tutorial. Use <strong>Map</strong> or press M to send the guide to a place. Follow the yellow arrow and interact at each stop. Choose <strong>Next stop</strong> to move on without making a purchase.</p><ol class="instructions">
        <li><strong>${touch ? 'Hold a direction button to move.' : 'Explore with WASD or the arrow keys.'}</strong> Walk up to a person, entrance, or the Town Center sign and ${touch ? 'tap Interact' : 'press E'} when prompted. ${touch ? 'Tap Pause to pause while exploring.' : 'Press Esc to close a menu or pause while exploring.'}</li>
        <li><strong>Start with ${money(rules.startCash)} in cash.</strong> Visit the Business District to manage a business, the Bank to save or open a CD, and the Stock Exchange to trade.</li>
        <li><strong>Explore beyond Downtown.</strong> Follow the main road east from the Newsroom to Market Hall. Choose produce for your stand or check delivery jobs there. Continue east to the Farmers Market and Makers Market. The library and Pond Park are south of the main road.</li>
        <li><strong>Earn delivery money.</strong> Take one order per month. Pickup costs packing supplies and one action. Follow the parcel marker to the customer and collect your payment before month end. Drop-off is free.</li>
        <li><strong>Use up to ${rules.actions} actions each month.</strong> Deposits, withdrawals, opening CDs, asset trades, business upgrades, and taking a payday advance each use one action. Talking and choosing produce are free. Unused actions expire at month end.</li>
        <li><strong>Build your portfolio.</strong> Own up to ${rules.businessLimit} businesses. A shop starts earning the month after purchase, and a one-time ${money(rules.upgradeCost)} upgrade adds ${money(rules.upgradeProfit)} to its usual monthly profit. Eligible shops featured at the Farmers or Makers Market earn ${rules.marketBonusPercent}% extra base profit. At the Stock Exchange, invest ${money(rules.minimumInvestment)} or more in stocks or funds.</li>
        <li><strong>Read the market trend.</strong> Bull markets tend to rise and bear markets tend to fall. There’s a small chance the trend reverses each trading day. Compare the current price with your average buy-in per share.</li>
        <li><strong>Compare P/E ratios.</strong> Price-to-earnings compares a share’s price with its annual earnings per share. The exchange uses fixed reference ratios for the game, with higher values for riskier stocks.</li>
        <li><strong>You have up to ${timePerMonth} per month.</strong> Conversations, menus, and surprise bill notices pause the timer, prices, and payday interest. Quotes update every ${rules.marketTickMs / 1000} active seconds. Each month has ${rules.daysPerMonth} trading days. Let the timer run out or choose End month at the Town Center to see the report.</li>
        <li><strong>Leave room for a surprise bill.</strong> Each month charges ${money(Math.min(...billCosts))} to ${money(Math.max(...billCosts))} in unexpected expenses. You earn ${money(rules.income)}, pay ${money(rules.expenses)} in living expenses, and get one random economic event.</li>
        <li><strong>Track what you borrow.</strong> The Payday Counter lends ${advances}. Interest compounds at ${payday.monthlyInterestPercent}% over a full game month. The top of the screen shows the current balance. You can repay early at the counter without using an action. Any unpaid balance comes out of your month-end paycheck.</li>
        <li><strong>Watch cash and liquid balance.</strong> Cash shows money on hand. Liquid balance adds your investments and withdrawable savings. The run ends if liquid balance is below $0 at the end of two months in a row or net worth is $0 or less at month end.</li>
        <li><strong>Finish ${rules.months} months.</strong> Net worth includes cash, investments, bank balances, and business value, minus debt. Your score is your final net worth minus the starting ${money(rules.startCash)}.</li>
      </ol>`,
    });
  }

  function leaderboardRequest(body, timeout) {
    return fetch(rankingEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
  }

  async function submitScore(button) {
    const run = state?.phase === 'finished' && MoneyverseRanked.runOf(state);
    if (!run || Number.isSafeInteger(run.bestNetWorth) || button.disabled) return;
    const status = document.getElementById('score-status');
    button.disabled = true;
    status.textContent = 'Verifying your run…';
    try {
      const response = await leaderboardRequest({
        action: 'submit',
        token: run.token,
        events: run.events,
        netWorth: Moneyverse.results(state).netWorth,
      }, 10000);
      const result = await response.json();
      if (!response.ok) {
        const errors = {
          LOGIN_REQUIRED: 'Sign in to YEAH with the account you started this run with.',
          RUN_ACCOUNT_REQUIRED: 'Switch to the YEAH account you started this run with.',
          INVALID_RUN: 'The server could not verify this run. Start a fresh game to try again.',
          RUN_ALREADY_SUBMITTED: 'This run already has a score on the leaderboard.',
          RUN_REMOVED: 'A developer cleared your leaderboard scores. Start a fresh game to post again.',
        };
        status.textContent = errors[result.code] ?? 'The leaderboard is unavailable. Try again shortly.';
        return;
      }
      if (!Number.isSafeInteger(result.bestNetWorth)) throw new Error('Invalid leaderboard reply.');
      if (MoneyverseRanked.runOf(state)?.token !== run.token) return;
      commit({ ...state, rankedRun: { ...run, bestNetWorth: result.bestNetWorth } });
      render({ focus: true });
    } catch {
      status.textContent = 'The leaderboard is unavailable. Try again shortly.';
    } finally {
      button.disabled = false;
    }
  }

  async function startGame() {
    if (startingRun) return;
    startingRun = true;
    notice = '';
    freezeRound(false);
    let ticket = null;
    if (!testMode && location.protocol !== 'file:') {
      try {
        const response = await leaderboardRequest({ action: 'start' }, 4000);
        if (response.ok) ticket = await response.json();
        else if (![401, 404, 405].includes(response.status)) throw new Error('Leaderboard unavailable.');
      } catch {
        notice = 'Leaderboard unavailable for this run.';
      }
    }
    if (pauseDialog.open) pauseDialog.close();
    const started = MoneyverseRanked.start(MoneyverseTown.spawn, Date.now(), ticket);
    commit(testMode ? { ...started, testRun: true } : started);
    screen = 'game';
    startingRun = false;
    render({ focus: true });
    meetGuide();
  }

  function restart() {
    if (runEnded()) {
      startGame();
      return;
    }
    openDialog({
      title: 'Start a new game?',
      body: '<p>This replaces your current save and starts at month 1 with $5,000.</p>',
      label: 'Start new game',
      confirm: startGame,
      cancel: true,
    });
  }

  function goHome() {
    if (!freezeRound(false)) return;
    if (pauseDialog.open) pauseDialog.close();
    screen = 'home';
    render({ focus: true });
  }

  function handleAction(event) {
    const button = event.target.closest('button[data-action]');
    if (!button || startingRun || syncRound()) return;
    const { action, type, id, month } = button.dataset;
    switch (action) {
      case 'play':
        if (!state) startGame();
        else {
          resumePlay();
          screen = 'game';
          render({ focus: true });
        }
        break;
      case 'home':
        goHome();
        break;
      case 'play-again':
        startGame();
        break;
      case 'submit-score':
        submitScore(button);
        break;
      case 'restart':
        restart();
        break;
      case 'pause':
        openPauseMenu();
        break;
      case 'resume':
        resumePlay();
        break;
      case 'developer-tools':
        openDeveloperTools();
        break;
      case 'skip-tutorial':
        updateGuide({ enabled: false });
        dialog.close();
        break;
      case 'skip-step': {
        const { next, canAdvance } = guide.plan(state);
        if (!canAdvance) break;
        updateGuide({ pin: null, skipped: [...guide.progress(state).skipped, next.id] });
        if (dialog.open) dialog.close();
        town.focus();
        break;
      }
      case 'restore-steps':
        updateGuide({ skipped: [], enabled: true, pin: null });
        showGuide();
        break;
      case 'toggle-guide':
        updateGuide({ enabled: !guide.progress(state).enabled, pin: null });
        dialog.close();
        break;
      case 'guide':
        showGuide();
        break;
      case 'replay-tutorial':
        replayTutorial(Number(id ?? 0));
        break;
      case 'map':
        showMap();
        break;
      case 'route':
      case 'unpin':
        updateGuide({ pin: action === 'route' ? id : null });
        if (dialog.open) dialog.close();
        town.focus();
        break;
      case 'term':
      case 'glossary':
        explainTerm(id);
        break;
      case 'interact':
        town?.interact();
        break;
      case 'service-menu':
        showService(service.dataset.site, true);
        break;
      case 'close-service':
        service.close();
        break;
      case 'market-asset':
      case 'market-period':
        updateMarketView(action, id);
        break;
      case 'buy-coffee':
        buyCoffee();
        break;
      case 'trade':
        confirmTrade(type, id);
        break;
      case 'try-deposit': {
        const amount = service.querySelector('#amount-deposit-savings');
        service.querySelector('#savings-section').open = true;
        amount.value = '500';
        amount.focus();
        amount.scrollIntoView({ block: 'center' });
        break;
      }
      case 'max': {
        const form = button.closest('form');
        const available = Number(form.dataset.max);
        form.elements.amount.value = (available / 100).toFixed(2);
        form.querySelector('.form-error').textContent = '';
        form.elements.amount.removeAttribute('aria-invalid');
        form.elements.amount.focus();
        break;
      }
      case 'end-month': {
        const advance = Moneyverse.paydayBalance(state);
        const delivery = Moneyverse.monthlyDelivery(state);
        openDialog({
          title: `End month ${state.month}?`,
          body: `<p>Your monthly finances will settle, including any surprise bill that hasn’t arrived yet. The market will simulate the remaining trading days, which can change your investment values.${state.actions ? ' Any unused actions expire.' : ''}</p>
            ${delivery && !delivery.delivered ? `<p>Your <strong>${delivery.cargo.toLowerCase()}</strong> order will expire. You’ve spent ${money(delivery.supplies)} on supplies and will miss the ${money(delivery.payment)} payment.</p>` : ''}
            ${advance ? `<p>Your paycheck will automatically repay <strong>${money(advance.dueAtDeadline)}</strong> to the Payday Counter. To repay the current balance, visit the Payday Counter before ending the month.</p>` : ''}`,
          label: `End month ${state.month}`,
          cancel: true,
          confirm: () => settleMonth(),
        });
        break;
      }
      case 'history':
        openReport(state.reports[Number(month) - 1]);
        break;
    }
  }

  app.addEventListener('click', handleAction);
  pauseDialog.addEventListener('click', handleAction);
  service.addEventListener('click', handleAction);
  dialog.addEventListener('click', handleAction);
  service.addEventListener('close', () => {
    resumeAfterInteraction();
    if (!dialog.open && !incidentDialog.open) town?.focus();
  });
  dialog.addEventListener('close', () => {
    if (modalKind === 'arrival' && !dialog.open) refreshHud();
    resumeAfterInteraction();
  });
  dialog.addEventListener('submit', submitDeveloperTools);
  dialog.addEventListener('change', event => {
    if (event.target.id !== 'test-scenario') return;
    const scenario = MoneyverseDeveloper.scenarios[event.target.value];
    dialog.querySelector('#test-scenario-note').textContent = scenario?.description ?? '';
  });

  service.addEventListener('change', event => {
    if (event.target.name === 'stand-produce' && service.dataset.site === 'market') {
      if (!syncRound()) commit(Moneyverse.selectStandProduce(state, event.target.value));
      return;
    }
    if (event.target.id !== 'market-month') return;
    marketMonth = event.target.value ? Number(event.target.value) : null;
    redrawMarketView();
    service.querySelector('#market-month').focus({ preventScroll: true });
  });

  service.addEventListener('submit', event => {
    const form = event.target.closest('form[data-type]');
    if (!form) return;
    event.preventDefault();
    if (syncRound()) return;
    const input = form.elements.amount;
    const value = input.value.trim();
    const amount = /^\d+(?:\.\d{1,2})?$/.test(value) ? Math.round(Number(value) * 100) : NaN;
    const error = confirmTrade(form.dataset.type, form.dataset.id, amount);
    form.querySelector('.form-error').textContent = error ?? '';
    if (error) {
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    } else input.removeAttribute('aria-invalid');
  });

  dialog.addEventListener('cancel', event => {
    if (modalKind === 'report') event.preventDefault();
  });

  pauseDialog.addEventListener('cancel', event => {
    event.preventDefault();
    if (dialog.open) dialog.close();
    else resumePlay();
  });

  document.addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 'm' && !event.altKey && !event.metaKey && !event.ctrlKey && !event.repeat &&
        roundActive() && !service.open && !incidentDialog.open && !pauseDialog.open) {
      if (dialog.open && modalKind === 'map') dialog.close();
      else if (!dialog.open && !syncRound()) showMap();
      return;
    }
    if (event.key !== 'Escape' || !roundActive() || service.open || incidentDialog.open) return;
    if (dialog.open && !pauseDialog.open) return;
    event.preventDefault();
    if (event.repeat) return;
    if (dialog.open) dialog.close();
    else if (pauseDialog.open) resumePlay();
    else openPauseMenu();
  });

  incidentDialog.addEventListener('close', () => {
    resumeAfterInteraction();
    if (!service.open && !dialog.open) town?.focus();
  });

  document.querySelector('#home').addEventListener('click', goHome);
  document.querySelector('#leaderboard-link').href = boardUrl;
  testToolsButton?.addEventListener('click', openDeveloperTools);
  document.querySelector('#how-to').addEventListener('click', showInstructions);
  document.querySelector('#about').addEventListener('click', () => openDialog({
    title: 'About MONEYVERSE',
    body: '<p>MONEYVERSE is a financial RPG for middle school students. It began as a Nueva School Creative Project idea and is designed as an activity for an economics club.</p><p>Use the same starting budget each run to explore how business income, investment risk, and economic events shape your choices. All transactions take place in the game.</p>',
  }));

  render();
  if (!testMode) refreshDeveloperAccess();
  window.setInterval(syncRound, 200);
  window.addEventListener('resize', paintMarketChart);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    syncRound();
    refreshDeveloperAccess();
  });
  window.addEventListener('focus', refreshDeveloperAccess);
})();
