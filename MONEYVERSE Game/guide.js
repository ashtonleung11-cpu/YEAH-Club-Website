// Guidance reads the simulation without changing trades, timing or ranked events.
function MoneyverseGuide(game, town, money, signedMoney) {
  const { rules, businesses, investments, localMarkets } = game;
  const districtMinimum = Math.min(...Object.values(businesses).filter(shop => !shop.market && shop !== businesses.stand).map(shop => shop.price));
  const reserve = Math.max(...Object.values(game.incidents).map(bill => bill.cost));
  const locations = {
    business: 'Buy or upgrade a business', bank: 'Savings, CDs and balances',
    exchange: 'Compare prices and trade', payday: 'Borrow or repay an advance',
    newsroom: 'Review economic events', market: 'Produce stand and delivery board',
    farmers: 'Food businesses and pickups', makers: 'Workshops and pickups',
    town: 'Review bills and end the month', guide: 'Missions and personal tips',
    library: 'Practice budgeting', coffee: 'Take a speed boost',
  };
  const name = id => town.places[id].name;

  // Visits are local to a month. Transactions and balances always come from the engine.
  function progress(state) {
    const saved = state.guide;
    // New runs and saves from before the tour have no guide preference.
    const fresh = { month: state.month, enabled: saved?.enabled !== false, visited: [], skipped: [], pin: null };
    if (saved?.month !== state.month) return fresh;
    return {
      ...fresh,
      visited: Array.isArray(saved.visited) ? saved.visited : [],
      skipped: Array.isArray(saved.skipped) ? saved.skipped : [],
      pin: Object.hasOwn(locations, saved.pin) ? saved.pin : null,
    };
  }

  const lessons = {
    welcome: ['Find your way', 'Follow the yellow arrow. Walk up to a person or door and interact. Walking and talking are free. Menus pause the clock.'],
    bank: ['Save some cash', 'Open bank services. Try depositing $500, or choose your own amount. Your savings earn interest. A deposit or withdrawal uses one action.'],
    business: ['Open a business', 'View businesses and compare the cost with monthly profit. The Café costs $2,000 and starts earning next month. Any business counts.'],
    exchange: ['Read a price chart', 'Choose Trade investments to see the chart. Compare a fund like VTI with a stock like NVDA. Looking is free and buying is optional.'],
    market: ['Find a delivery', 'Open Market Hall and check the delivery board below the produce stand. Compare the payments after packing costs.'],
    pickup: ['Pick up an order', 'Visit the Farmers Market or Makers Market and choose Pick up order. You pay for supplies and use one action.'],
    dropoff: ['Deliver the goods', 'Follow the arrow to your customer. Interact and confirm delivery to collect payment before month end. Drop-off is free.'],
    town: ['Close the month', 'Interact with the Town Center sign. Check your income and bills, then choose End month when ready. Unused actions expire.'],
    report: ['Read your report', 'Compare this month’s change with your total gain since you started. Check which income or expense made the biggest difference.'],
  };

  // Later goals are free to explore, even after spending the last action.
  const monthly = [
    null, null,
    ['Plan a budget', 'library', 'Try the surprise bill puzzle', 'bank', 'Check your savings balance'],
    ['Follow demand', 'farmers', 'Find the featured shop', 'makers', 'Compare next month’s bonus'],
    ['Look for risk', 'exchange', 'Compare a stock and a fund', 'newsroom', 'Read a past headline'],
    ['Check borrowing costs', 'payday', 'Check a loan payoff without borrowing', 'bank', 'Compare it with your savings'],
    ['Halfway check', 'bank', 'Review your net worth', 'business', 'Check upgrade costs'],
    ['Price an order', 'market', 'Compare delivery earnings', 'makers', 'Check packing costs'],
    ['Plan ahead', 'bank', 'Look at CD maturity dates', 'library', 'Try a savings challenge'],
    ['Connect the news', 'newsroom', 'Review an economic event', 'exchange', 'Explore past prices'],
    ['Compare income', 'business', 'Review monthly profits', 'farmers', 'Check the demand bonus'],
    ['Prepare for the finish', 'market', 'Compare the delivery jobs', 'bank', 'Review liquid funds'],
    ['Final check', 'exchange', 'Review your investments', 'bank', 'Check your final balance sheet'],
  ];

  function plan(state) {
    const { month, actions, cash } = state;
    const { enabled, visited, skipped, pin } = progress(state);
    const job = game.monthlyDelivery(state);
    const carrying = job && !job.delivered;
    const trades = state.transactions.filter(tx => tx.month === month);
    const traded = type => trades.some(tx => tx.type === type);
    const close = { id: 'town', site: 'town', label: 'End the month', done: state.phase !== 'playing' };
    const pickupSite = Object.keys(localMarkets).find(id => game.marketOrder(id, month).supplies <= cash);
    const pickup = {
      id: 'pickup', label: 'Pick up an order', site: job?.from ?? pickupSite ?? 'farmers',
      done: Boolean(job), blocked: !actions || !pickupSite,
    };
    const dropoff = { id: 'dropoff', site: job?.to, label: 'Deliver the order', done: Boolean(job?.delivered), blocked: !job };
    let title = 'Your first steps';
    let steps;
    if (month === 1) {
      steps = [
        { id: 'bank', site: 'bank', label: 'Deposit savings', done: traded('deposit-savings'), blocked: !actions || cash < rules.minimumSavings },
        { id: 'business', site: 'business', label: 'Buy a business', done: traded('buy-business'), blocked: !actions || cash < districtMinimum },
        { id: 'exchange', site: 'exchange', label: 'Explore the exchange', done: visited.includes('exchange') },
        { id: 'market', site: 'market', label: 'View the delivery board', done: visited.includes('market') || Boolean(job) },
        pickup, dropoff, close,
      ];
    } else {
      const [theme, first, one, second, two] = monthly[month];
      title = theme;
      steps = [[first, one], [second, two]].map(([site, label]) => ({ id: site, site, label, done: visited.includes(site) }));
      if (month === 7 || month === 11) steps.push(pickup, dropoff);
      steps.push(close);
    }
    for (const step of steps) {
      step.skipped = !step.done && (skipped.includes(step.id) || (step.id === 'dropoff' && !job && skipped.includes('pickup')));
    }
    let next = steps.find(step => !step.done && !step.skipped && !step.blocked);
    if (!actions && !close.done) next = close;
    if (carrying) next = dropoff;
    const site = pin || (carrying || enabled ? next?.site : null);
    // A map request is a one-stop walk even if the automatic tour is off.
    // A delivery on its own still gets an arrow when the player opts out.
    const walkTo = pin || (enabled ? site : null);
    const canAdvance = enabled && Boolean(next) && next.site === site && !['dropoff', 'town'].includes(next.id);
    let hint = '';
    if (pin) hint = locations[pin];
    else if (carrying) hint = `Deliver ${job.cargo.toLowerCase()} for ${money(job.payment)}`;
    else if (site && !actions) hint = 'No actions left. End the month when ready';
    else if (site) {
      hint = next.label;
      if (next.id === 'bank' && month === 1) hint = cash >= 50000 ? 'Try saving $500 or choose your own amount' : 'Choose how much to save';
      if (next.id === 'business' && month === 1) hint = cash >= businesses.cafe.price ? 'Try the Café or pick another business' : 'Compare the shops you can afford';
      if (next.id === 'pickup') hint = 'Pick up an order here or at the other market';
      if (next.id === 'town') hint = 'Check your bills and end the month when ready';
    }
    return { title, steps, next, site, walkTo, canAdvance, hint, pin, enabled, completed: steps.filter(step => step.done).length };
  }

  function advisor(state, { live = false } = {}) {
    const { cash, actions, holdings, month, savings } = state;
    const advance = game.paydayBalance(state);
    const job = game.monthlyDelivery(state);
    const tips = [];
    if (job && !job.delivered) tips.push(`Take ${job.cargo.toLowerCase()} to ${name(job.to)} for ${money(job.payment)}. You can still deliver with zero actions.`);
    if (advance) {
      const saving = advance.dueAtDeadline - advance.total;
      const detail = live ? 'Check the Payday Counter for your early payoff amount.' :
        cash >= advance.total && saving > 0 ? `Paying it off now would save ${money(saving)} and costs no action.` : 'Any unpaid amount comes out of your paycheck.';
      tips.push(`Your payday loan will cost ${money(advance.dueAtDeadline)} at month end. ${detail}`);
    }
    if (cash < reserve) {
      const action = savings && actions ? `You can withdraw from your ${money(savings)} in savings for one action.` :
        'Check expected income and bills at Town Center.';
      tips.push(`You have ${money(cash)} in cash. A surprise bill can cost up to ${money(reserve)}. ${action}`);
    }
    const held = Object.keys(holdings).filter(id => holdings[id] > 0);
    if (held.length === 1 && investments[held[0]].type === 'Stock') {
      tips.push(`All your investments are in ${investments[held[0]].name}. Compare how a broad fund spreads risk across companies.`);
    }
    if (!actions && (!job || job.delivered)) tips.push('All five actions are used. You can still talk to people or end the month at Town Center.');
    else if (month === 1 && !state.transactions.length && cash >= reserve) {
      tips.push('A savings deposit moves money out of cash. Check how your liquid balance stays the same.');
    } else if (actions && month < rules.months && !Object.keys(state.owned).length && cash >= businesses.tutoring.price + reserve) {
      tips.push(`You have no businesses yet. Compare the ${money(businesses.tutoring.price)} Tutoring Center with the Café. Both start earning next month.`);
    }
    if (!tips.length) {
      const profit = game.eligibleBusinesses(state).reduce((total, row) => total + row.profit, 0);
      tips.push(month === rules.months ? 'This is your last month. A new business has no time to earn a profit.' :
        profit ? `Your shops are on track for ${money(profit)} before economic events. Check the markets for upcoming bonuses.` :
        'Compare your savings with the cost of a surprise bill. Town Center shows your expected income and bills.');
    }
    return tips;
  }

  function feedback(state, report) {
    const previous = state.reports[report.month - 2]?.netWorth ?? rules.startCash;
    const change = report.netWorth - previous;
    const job = game.monthlyDelivery(state, report.month);
    const interest = (report.paydayInterest ?? 0) + game.earlyPaydayRepayments(state, report.month).interest;
    const bank = (report.savingsInterest ?? 0) + (report.cdInterest ?? 0);
    const positives = [
      [report.businessProfit, `Your businesses earned ${money(report.businessProfit)}.`],
      [job?.net ?? 0, job ? `Your delivery earned ${money(job.net)} after packing costs.` : ''],
      [bank, `Your bank accounts earned ${money(bank)} in interest.`],
      [report.investmentChange, `Your investments gained ${money(report.investmentChange)}.`],
    ].filter(([amount]) => amount > 0).sort(([a], [b]) => b - a);
    const good = positives[0]?.[1] ?? `Regular income minus living expenses left ${money(rules.income - report.livingExpenses)} before other costs.`;
    let watch = `The surprise bill cost ${money(report.incidentCost ?? 0)}.`;
    let action = 'Compare that bill with your cash before spending.';
    if (job && !job.delivered) {
      watch = `The missed delivery cost ${money(job.supplies)} in supplies.`;
      action = 'Follow the delivery arrow before closing the month.';
    } else if (interest) {
      watch = `Payday interest cost ${money(interest)}.`;
      action = 'Check whether an earlier repayment would leave enough cash for bills.';
    } else if (report.investmentChange < 0) {
      watch = `Your investments lost ${money(-report.investmentChange)}.`;
      action = 'Compare the price swings of your holdings with a broad fund.';
    }
    if (report.liquidBalance < 0 && !report.failure) action = 'Check how much of your money is tied up in businesses and CDs before your next purchase.';
    return { change, good, watch, action, last: Boolean(report.failure) || report.month === rules.months };
  }

  function glossary(state) {
    const b = game.totals(state);
    const loan = game.paydayBalance(state);
    const principal = loan?.principal ?? game.payday.amounts[0];
    const held = Object.keys(state.holdings).filter(id => state.holdings[id] > 0);
    const cd = state.deposits[0];
    return {
      liquid: ['Liquid balance', `Cash ${money(b.cash)} + withdrawable savings ${money(b.savings)} + investments ${money(b.investmentValue)} = ${money(b.liquidBalance)}. A withdrawal or sale uses an action. Businesses and locked CDs are excluded.`],
      worth: ['Net worth gain', `Your net worth is ${money(b.liquidBalance)} in liquid funds plus ${money(b.businessValue + b.cdValue)} in businesses and CDs, minus ${money(b.debt)} in debt. Subtract the starting ${money(rules.startCash)} from ${money(b.netWorth)} to get your score of ${signedMoney(game.netGain(b.netWorth))}.`],
      interest: ['Compound interest', `Interest grows on the original amount and accumulated interest. A ${money(principal)} payday loan held for a full month costs ${money(game.paydayInterest(principal, rules.monthSeconds * 1000))} in interest. ${loan ? `You owe ${money(loan.total)} right now.` : 'Repaying early reduces the time it grows.'}`],
      pe: ['Price to earnings ratio', `P/E compares a share’s price with a year of earnings per share. In this game ${investments.growth.name} has a fixed reference of ${investments.growth.referencePE}×, or $${investments.growth.referencePE} in price per $1 of earnings. It does not predict the next price.`],
      trend: ['Bull and bear markets', `A bull market tends to rise. A bear market tends to fall. Your current market is ${game.marketTrend(state) === 'bear' ? 'bearish' : 'bullish'}, but any single trade can move against the trend.`],
      cd: ['Certificate of deposit', `A CD locks cash until a set month, then pays it back with interest. ${cd ? `Your ${money(cd.principal)} CD matures at the end of month ${cd.due}.` : 'For example, a three-month CD opened in month 1 pays out at the end of month 3.'}`],
      diversify: ['Diversification', `Spreading money across different investments reduces dependence on one company. ${held.length ? `You hold ${held.map(id => investments[id].name).join(', ')}.` : 'Compare the VTI fund with a single stock like AAPL.'} A fund can still lose value.`],
    };
  }

  return { locations, name, progress, plan, advisor, feedback, glossary, lessons };
}

if (typeof module === 'object' && module.exports) module.exports = MoneyverseGuide;
