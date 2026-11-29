/* Game rules and financial calculations. All money is stored in cents. */
const Moneyverse = (() => {
  const rules = Object.freeze({
    startCash: 500_000,
    months: 12,
    monthSeconds: 300,
    daysPerMonth: 30,
    actions: 5,
    developerCredit: 1_000_000,
    income: 50_000,
    expenses: 40_000,
    minimumInvestment: 10_000,
    firstMarketPrice: 10_000,
    marketTickMs: 5_000,
    businessLimit: 3,
    marketBonusPercent: 25,
    upgradeCost: 100_000,
    upgradeProfit: 15_000,
    savingsRate: 300,
    minimumSavings: 100,
    minimumWithdrawal: 1,
    minimumCertificate: 10_000,
  });

  const standProducts = {
    apples: { name: 'Apple bags', retail: 500, wholesale: 200, orders: [50] },
    strawberries: { name: 'Strawberry baskets', retail: 600, wholesale: 300, orders: [32, 70, 40] },
    herbs: { name: 'Herb bunches', retail: 400, wholesale: 200, orders: [70, 55, 90] },
  };
  const defaultProduce = 'apples';

  function standSales(product, month) {
    const { retail, wholesale, orders } = standProducts[product];
    const units = orders[(month - 1) % orders.length];
    const revenue = units * retail;
    const cost = units * wholesale;
    return { product, units, revenue, cost, profit: revenue - cost };
  }

  const businesses = {
    cafe: { name: 'Café', price: 200_000, profit: 25_000, description: 'A neighborhood favorite. Its profits depend on how much customers spend.' },
    store: { name: 'Online Store', price: 300_000, profit: 40_000, description: 'Sell to customers online. Watch for competition and changes in demand.' },
    tutoring: { name: 'Tutoring Center', price: 110_000, profit: 12_500, examBonus: 6_500, description: 'Run study sessions and exam prep. Bookings pick up every third month.' },
    laundry: { name: 'Laundromat', price: 175_000, profit: 20_000, recessionFactor: 0.8, description: 'Run a self-service laundry. Customers still need clean clothes when budgets tighten.' },
    electronics: { name: 'Electronics Repair Shop', price: 240_000, profit: 27_500, recessionFactor: 1.2, description: 'Fix cracked screens and worn-out batteries. Repair demand rises during a downturn.' },
    stand: { name: 'Fresh Produce Stand', price: 120_000, profit: standSales(defaultProduce, 1).profit, description: 'Buy produce from a local grower and fill customer orders at Market Hall. At month end you keep the sales revenue after paying the grower.' },
    nursery: { name: 'Plant Nursery', market: 'farmers', price: 85_000, profit: 9_000, description: 'Grow herbs and young plants for gardeners and window boxes.' },
    bakery: { name: 'Corner Bakery', market: 'farmers', price: 165_000, profit: 21_000, description: 'Bake rolls for the morning crowd and loaves for nearby shops.' },
    bikes: { name: 'Bike Workshop', market: 'makers', price: 140_000, profit: 17_500, description: 'Repair commuter bikes and build racks for local vendors.' },
    print: { name: 'Print Studio', market: 'makers', price: 240_000, profit: 31_000, description: 'Print posters, signs, and small runs of illustrated bookmarks.' },
  };

  const localMarkets = {
    farmers: {
      name: 'Farmers Market',
      orders: [
        { id: 'seedlings', cargo: 'Herb seedlings', business: 'nursery', to: 'makers', supplies: 2_000, payment: 10_500 },
        { id: 'rolls', cargo: 'Breakfast rolls', business: 'bakery', to: 'library', supplies: 4_500, payment: 18_000 },
        { id: 'planters', cargo: 'Window-box plants', business: 'nursery', to: 'market', supplies: 3_500, payment: 15_000 },
        { id: 'bread', cargo: 'Bread baskets', business: 'bakery', to: 'business', supplies: 6_000, payment: 24_000 },
      ],
    },
    makers: {
      name: 'Makers Market',
      orders: [
        { id: 'posters', cargo: 'Market posters', business: 'print', to: 'market', supplies: 4_000, payment: 20_000 },
        { id: 'baskets', cargo: 'Bike baskets', business: 'bikes', to: 'farmers', supplies: 3_000, payment: 12_000 },
        { id: 'bookmarks', cargo: 'Reading bookmarks', business: 'print', to: 'library', supplies: 2_500, payment: 14_000 },
        { id: 'racks', cargo: 'Delivery racks', business: 'bikes', to: 'business', supplies: 6_500, payment: 25_000 },
      ],
    },
  };
  const deliveryOrders = Object.fromEntries(Object.values(localMarkets).flatMap(market =>
    market.orders.map(order => [order.id, order])));

  // Keep the original three IDs so older positions and price histories still load.
  const investments = {
    stable: { name: 'VTI', company: 'Vanguard Morningstar Total Stock Market ETF', type: 'Stock ETF', risk: 'Lower risk', marketBeta: 1, volatility: 10, referencePE: 18 },
    bond: { name: 'BND', company: 'Vanguard Total Bond Market ETF', type: 'Bond ETF', risk: 'Lower risk', marketBeta: 0.07, volatility: 10 },
    aapl: { name: 'AAPL', company: 'Apple', type: 'Stock', risk: 'Medium risk', marketBeta: 1.1, volatility: 60, referencePE: 24 },
    growth: { name: 'NVDA', company: 'NVIDIA', type: 'Stock', risk: 'High risk', marketBeta: 1.35, volatility: 105, referencePE: 34 },
    amd: { name: 'AMD', company: 'Advanced Micro Devices', type: 'Stock', risk: 'High risk', marketBeta: 1.3, volatility: 125, referencePE: 40 },
    tsla: { name: 'TSLA', company: 'Tesla', type: 'Stock', risk: 'Very high risk', marketBeta: 1.2, volatility: 155, referencePE: 55 },
    mrna: { name: 'MRNA', company: 'Moderna', type: 'Stock', risk: 'Very high risk', marketBeta: 0.7, volatility: 195, referencePE: 65 },
  };
  const investmentIds = Object.keys(investments);
  const minimumMarketPrice = 100;
  const maximumMarketPrice = 10_000_000;
  // Drift and the shared price swing are in basis points per five-second update.
  const marketTrends = {
    bull: { drift: 4, volatilityScale: 1, reversalChance: 0.006 },
    bear: { drift: -5, volatilityScale: 1.35, reversalChance: 0.012 },
  };
  const marketSwing = 48;
  const seedRange = 0x100000000;

  const coffee = Object.freeze({ price: 1_000, seconds: 30, speed: 2 });

  const certificates = {
    cd3: { name: '3-month CD', months: 3, rate: 600 },
    cd6: { name: '6-month CD', months: 6, rate: 800 },
  };

  const payday = Object.freeze({ amounts: Object.freeze([10_000, 20_000, 30_000]), monthlyInterestPercent: 10 });
  const previousLoanAnnualRate = 1_200;

  const incidents = {
    car: { title: 'Car accident', description: 'A fender bender leaves you with a repair bill.', cost: 20_000 },
    illness: { title: 'Sudden illness', description: 'You need a clinic visit and medicine.', cost: 9_000 },
    pipe: { title: 'Burst pipe', description: 'A leak at home needs an emergency plumber.', cost: 14_000 },
    travel: { title: 'Emergency trip', description: 'You have to book a last-minute trip to help family.', cost: 11_000 },
    phone: { title: 'Broken phone', description: 'Your phone stops working and needs a repair.', cost: 7_500 },
    keys: { title: 'Lost keys', description: 'A locksmith has to replace your keys.', cost: 4_500 },
  };

  const poolIncident = {
    title: 'Phone dropped in the pool',
    description: 'Your phone slips out of your pocket as you step into the water. It needs a repair.',
    cost: 7_500,
  };

  const monthlyEvents = {
    boom: { title: 'Economic Boom', description: 'Customers are spending more. Businesses that earn profit this month get a 50% boost.', profitFactor: 1.5 },
    recession: { title: 'Recession', description: 'Customers cut back. Most businesses earn half their usual profit. Laundry and repair services hold up better.', profitFactor: 0.5 },
    expense: { title: 'Unexpected Expense', description: 'An unexpected bill costs you $400.', cash: -40_000 },
    bonus: { title: 'Surprise Bonus', description: 'A surprise bonus adds $300 to your cash.', cash: 30_000 },
    viral: { title: 'Viral Business', description: 'One business that is already earning profit gets a $500 boost.', businessBonus: 50_000 },
    competitor: { title: 'New Competitor', description: 'A rival takes up to $150 of one eligible business’s profit this month.', businessBonus: -15_000 },
    forecastCut: { title: 'NVIDIA Lowers Its Forecast', description: 'A weaker sales forecast pushes NVDA down at the close.', growthAdjustment: -225 },
    forecastRaise: { title: 'NVIDIA Raises Its Forecast', description: 'A stronger sales forecast lifts NVDA at the close.', growthAdjustment: 200 },
    repair: { title: 'Equipment Repair', description: 'A repair bill costs you $250.', cash: -25_000 },
    opportunity: { title: 'Special Opportunity', description: 'A one-time opportunity adds $200 to your cash.', cash: 20_000 },
  };
  const events = {
    ...monthlyEvents,
    // Display the original headlines for reports saved before the trend model.
    crash: { title: 'Market Crash', description: 'A simulated sell-off pushes NVDA’s closing price down.' },
    rally: { title: 'Market Rally', description: 'A simulated rally lifts NVDA’s closing price.' },
  };

  const saveKey = 'moneyverse-game-v1';
  const saveVersion = 2;
  const failureMessages = {
    'net-worth': 'Your net worth reached $0 or less at the end of the month.',
    'liquid-shortfall': 'Your liquid balance was below $0 at the end of two months in a row.',
  };

  function newGame(player = null, now = Date.now(), random = Math.random) {
    return startClock({
      version: saveVersion,
      phase: 'playing',
      player,
      month: 1,
      cash: rules.startCash,
      debt: 0,
      paydayFee: 0,
      paydayTimeAtBorrow: null,
      actions: rules.actions,
      owned: {},
      holdings: Object.fromEntries(investmentIds.map(id => [id, 0])),
      discoveries: [],
      poolRepair: null,
      savings: 0,
      deposits: [],
      transactions: [],
      reports: [],
    }, now, random);
  }

  function startClock(state, now = Date.now(), random = Math.random) {
    if (state.phase !== 'playing' || state.clock) return state;
    random = testRandom(state, random);
    const ids = Object.keys(incidents);
    const durationMs = rules.monthSeconds * 1000;
    const clock = {
      durationMs,
      deadline: now + durationMs,
      incidentAt: now + roll(random, 60, 180) * 1000,
      incidentId: ids[roll(random, 0, ids.length - 1)],
      charged: false,
    };
    const seed = state.market?.seed ?? roll(random, 0, seedRange - 1);
    return { ...state, market: startMarket(state, 0, seed), clock };
  }

  function isManuallyPaused(state) {
    return state.clock?.pausedAt !== undefined && !state.clock.interactionPause;
  }

  function pauseGame(state, now = Date.now(), { interaction = false } = {}) {
    const clock = state.clock;
    if (state.phase !== 'playing' || !clock || clock.pausedAt !== undefined || now >= clock.deadline) return state;
    const updated = advanceMarket(state, { now });
    return {
      ...updated,
      clock: { ...clock, pausedAt: now, ...(interaction ? { interactionPause: true } : {}) },
    };
  }

  function resumeGame(state, now = Date.now()) {
    if (state.phase !== 'playing' || state.clock?.pausedAt === undefined) return state;
    const { pausedAt, interactionPause, ...clock } = state.clock;
    const pausedFor = Math.max(0, now - pausedAt);
    clock.deadline += pausedFor;
    clock.incidentAt += pausedFor;
    if (clock.coffeeEndsAt !== undefined) clock.coffeeEndsAt += pausedFor;
    return { ...state, clock };
  }

  function coffeeTimeLeft(state, now = Date.now()) {
    const clock = state.clock;
    if (state.phase !== 'playing' || clock?.coffeeEndsAt === undefined) return 0;
    return Math.max(0, clock.coffeeEndsAt - (clock.pausedAt ?? now));
  }

  function chargeIncident(state) {
    if (state.phase !== 'playing' || !state.clock || state.clock.charged || state.clock.pausedAt !== undefined) return state;
    const incidentCost = incidents[state.clock.incidentId].cost;
    return {
      ...state,
      clock: { ...state.clock, charged: true, incidentCost },
      cash: state.cash - incidentCost,
    };
  }

  function chargePoolRepair(state) {
    if (state.phase !== 'playing' || !state.clock || state.clock.pausedAt !== undefined || state.poolRepair) return state;
    return {
      ...state,
      poolRepair: { month: state.month, cost: poolIncident.cost },
      cash: state.cash - poolIncident.cost,
    };
  }

  function liquidBalance({ cash, investmentValue = 0, savings = 0 }) {
    return cash + investmentValue + savings;
  }

  function totals(state, now = Date.now()) {
    const businessValue = Object.keys(state.owned).reduce((sum, id) => sum + businesses[id].price, 0);
    const investmentValue = Object.values(state.holdings).reduce((sum, value) => sum + value, 0);
    const cdValue = state.deposits.reduce((sum, deposit) => sum + deposit.principal, 0);
    const available = liquidBalance({ cash: state.cash, investmentValue, savings: state.savings });
    const debt = paydayBalance(state, now)?.total ?? state.debt;
    return {
      cash: state.cash,
      businessValue,
      investmentValue,
      savings: state.savings,
      cdValue,
      bankValue: state.savings + cdValue,
      liquidBalance: available,
      debt,
      netWorth: available + businessValue + cdValue - debt,
    };
  }

  function netGain(netWorth) {
    return netWorth - rules.startCash;
  }

  function monthDurationMs(clock) {
    return clock?.durationMs ?? rules.monthSeconds * 1000;
  }

  function elapsedMonthMs(clock, now) {
    const remaining = Math.max(0, clock.deadline - (clock.pausedAt ?? now));
    return Math.max(0, monthDurationMs(clock) - remaining);
  }

  function completedMarketDays(clock, now) {
    if (!clock) return 0;
    return Math.floor(elapsedMonthMs(clock, now) * rules.daysPerMonth / monthDurationMs(clock));
  }

  function marketDay(state, now = Date.now()) {
    return Math.min(rules.daysPerMonth, completedMarketDays(state.clock, now) + 1);
  }

  function elapsedMarketTicks(clock, now) {
    return Math.floor(elapsedMonthMs(clock, now) / rules.marketTickMs);
  }

  function openingQuote(id, previousReport) {
    return priceWithMove(previousReport?.market?.[id]?.price ?? rules.firstMarketPrice, 0);
  }

  function marketTrend(state) {
    return state.market?.trend ?? 'bull';
  }

  function startMarket(state, tick = 0, seed = (state.clock?.deadline ?? 0) >>> 0) {
    const previous = state.reports.at(-1);
    const prices = Object.fromEntries(investmentIds.map(id => [id, openingQuote(id, previous)]));
    return { samples: [{ tick, prices }], gains: {}, trend: marketTrend(state), seed };
  }

  function marketPrices(state) {
    return (state.market ?? startMarket(state)).samples.at(-1).prices;
  }

  function averageBuyIn(state, id) {
    if (!state.holdings[id]) return null;
    let cost = 0;
    let shares = 0;
    for (let index = state.transactions.length - 1; index >= 0; index--) {
      const transaction = state.transactions[index];
      if (transaction.id !== id) continue;
      if (transaction.type === 'sell-investment') break;
      if (transaction.type !== 'buy-investment') continue;
      if (transaction.sharePrice === undefined) return null;
      const spend = -transaction.cashChange;
      cost += spend;
      // A dollar amount buys fractional shares at each recorded quote.
      shares += spend / transaction.sharePrice;
    }
    return shares ? Math.round(cost / shares) : null;
  }

  function priceRate(previous, current) {
    return Math.round((current / previous - 1) * 10_000);
  }

  function priceWithMove(price, move) {
    return Math.max(minimumMarketPrice, Math.min(maximumMarketPrice, Math.round(price * (1 + move / 10_000))));
  }

  function tickPrice(price, move) {
    const next = priceWithMove(price, move);
    if (next !== price) return next;
    // Cent rounding and the price floor can otherwise make a scheduled tick invisible.
    return price === maximumMarketPrice || (price > minimumMarketPrice && move < 0) ? price - 1 : price + 1;
  }

  function repriceHolding(holdings, gains, id, from, to) {
    const value = holdings[id];
    if (value <= 0) return 0;
    const next = Math.round(value * (to / from));
    const change = next - value;
    holdings[id] = next;
    gains[id] = (gains[id] ?? 0) + change;
    return change;
  }

  function advanceMarket(state, { now = Date.now() } = {}) {
    if (state.phase !== 'playing' || !state.clock) return state;
    const target = elapsedMarketTicks(state.clock, now);
    const market = state.market ?? startMarket(state, target);
    const last = market.samples.at(-1);
    if (target <= last.tick) return state.market ? state : { ...state, market };

    const samples = [...market.samples];
    const holdings = { ...state.holdings };
    const gains = { ...market.gains };
    let { trend, seed } = market;
    const random = () => {
      seed = nextSeed(seed);
      return seed / seedRange;
    };
    const ticksPerDay = monthDurationMs(state.clock) / (rules.daysPerMonth * rules.marketTickMs);
    let prices = last.prices;
    for (let tick = last.tick + 1; tick <= target; tick++) {
      // Roll at the first quote of each trading day after the game opens.
      const previousDay = Math.floor((tick - 2) / ticksPerDay);
      const day = Math.floor((tick - 1) / ticksPerDay);
      if ((state.month > 1 || tick > 1) && day !== previousDay && random() < marketTrends[trend].reversalChance) {
        trend = trend === 'bull' ? 'bear' : 'bull';
      }
      const { drift, volatilityScale } = marketTrends[trend];
      const sharedMove = drift + (random() - random()) * marketSwing * volatilityScale;
      const next = {};
      for (const id of investmentIds) {
        const { marketBeta, type, volatility } = investments[id];
        const stockSwing = type === 'Bond ETF' ? volatility : volatility * volatilityScale;
        const move = sharedMove * marketBeta + (random() - random()) * stockSwing;
        next[id] = tickPrice(prices[id], move);
        repriceHolding(holdings, gains, id, prices[id], next[id]);
      }
      prices = next;
      samples.push({ tick, prices });
    }
    return { ...state, holdings, market: { samples, gains, trend, seed } };
  }

  function nextSeed(seed) {
    return (Math.imul(seed, 1_664_525) + 1_013_904_223) >>> 0;
  }

  function seededRandom(seed) {
    let value = seed;
    return () => {
      value = nextSeed(value);
      return value / seedRange;
    };
  }

  function testRandom(state, random) {
    // A checkpoint can reproduce the same event draws using its saved market seed.
    return state.testRun && state.market ? seededRandom(state.market.seed ^ (state.month << 16)) : random;
  }

  function marketSeed(id) {
    return [...investments[id].name].reduce((hash, character) => Math.imul(hash, 31) + character.charCodeAt(0), 0);
  }

  function simulatedMarketCloses(id) {
    const asset = investments[id];
    const assetRandom = seededRandom(marketSeed(id));
    const marketRandom = seededRandom(219);
    const assetDrift = roll(assetRandom, -80, 100);
    const assetSwing = asset.volatility * 4;
    const phases = [
      { months: 12, trend: 80, swing: 260 },
      { months: 6, trend: -270, swing: 320 },
      { months: 8, trend: 210, swing: 280 },
      { months: 10, trend: 70, swing: 240 },
    ];
    // Rates are in basis points. Each asset shares a market cycle and has its own noise.
    const moves = phases.flatMap(({ months, trend, swing }) => Array.from({ length: months }, () => {
      const marketMove = trend + roll(marketRandom, -swing, swing);
      return asset.marketBeta * marketMove + assetDrift + roll(assetRandom, -assetSwing, assetSwing);
    }));

    // Work backward from the opening quote so the simulated history joins the game at that price.
    const closes = [rules.firstMarketPrice];
    for (const move of moves.reverse()) {
      closes.push(priceWithMove(closes.at(-1) / (1 + move / 10_000), 0));
    }
    return closes.reverse().map((price, index, prices) => ({
      month: index - moves.length,
      price,
      rate: index ? priceRate(prices[index - 1], price) : null,
    }));
  }

  function recordedDailyCloses(state, days) {
    const { samples } = state.market ?? startMarket(state);
    const duration = monthDurationMs(state.clock);
    const firstTick = samples[0].tick;
    const lastTick = samples.at(-1).tick;
    const closes = [];
    for (let day = 1; day <= days; day++) {
      const tick = Math.floor(day * duration / (rules.daysPerMonth * rules.marketTickMs));
      if (tick > lastTick) break;
      closes.push(samples[tick - firstTick]?.prices ?? null);
    }
    return closes;
  }

  function reconstructDailyPrices(id, month, opening, closing, days) {
    const random = seededRandom(marketSeed(id) + month * 28_933);
    const { volatility } = investments[id];
    const noise = [0];
    for (let day = 1; day <= days; day++) {
      noise.push(noise.at(-1) + roll(random, -volatility, volatility) / 10_000);
    }
    // Anchor the reconstructed path to the next recorded price.
    const lastOffset = noise.at(-1);
    return noise.slice(1).map((offset, index) => {
      const fraction = (index + 1) / days;
      const trend = opening * (closing / opening) ** fraction;
      return priceWithMove(trend * Math.exp(offset - fraction * lastOffset), 0);
    });
  }

  function dailyPriceHistory(state, id, month, now) {
    const report = state.reports[month - 1];
    if (report ? !report.market?.[id] : month !== state.month) return [];

    const opening = openingQuote(id, state.reports[month - 2]);
    const closes = report
      ? (report.dailyCloses?.map(prices => prices?.[id] ?? null) ??
        [...Array(rules.daysPerMonth - 1).fill(null), report.market[id].price])
      : recordedDailyCloses(state, completedMarketDays(state.clock, now)).map(prices => prices?.[id] ?? null);

    const firstRecorded = closes.findIndex(price => price !== null);
    const missing = firstRecorded < 0 ? closes.length : firstRecorded;
    const anchor = firstRecorded < 0 ? (state.market?.samples[0].prices[id] ?? opening) : closes[firstRecorded];
    const reconstructed = missing
      ? reconstructDailyPrices(id, month, opening, anchor, missing + Number(firstRecorded >= 0)).slice(0, missing)
      : [];
    return [opening, ...reconstructed, ...closes.slice(missing)].map((price, day, prices) => ({
      day,
      price,
      rate: day ? priceRate(prices[day - 1], price) : null,
      reconstructed: day > 0 && day <= missing,
    }));
  }

  function priceHistory(state, id, period = 'closes', { month = state.month, now = Date.now() } = {}) {
    if (period === 'daily') return dailyPriceHistory(state, id, month, now);
    if (period === 'current') {
      const { samples } = state.market ?? startMarket(state);
      return samples.map(({ tick, prices }, index) => ({
        time: tick * rules.marketTickMs / 1000,
        price: prices[id],
        rate: index ? priceRate(samples[index - 1].prices[id], prices[id]) : null,
      }));
    }

    const closes = state.reports.flatMap(report => report.market?.[id]
      ? [{ month: report.month, ...report.market[id] }]
      : []);
    return [...simulatedMarketCloses(id), ...closes];
  }

  function marketOrder(site, month) {
    const orders = localMarkets[site].orders;
    return orders[(month - 1) % orders.length];
  }

  function demandBonus(id, month) {
    const business = businesses[id];
    if (business.examBonus && month % 3 === 0) return business.examBonus;
    if (!business.market || marketOrder(business.market, month).business !== id) return 0;
    return Math.round(business.profit * rules.marketBonusPercent / 100);
  }

  function monthlyDelivery(state, month = state.month) {
    const pickup = state.transactions.find(tx => tx.month === month && tx.type === 'pickup-order');
    if (!pickup) return null;
    const order = deliveryOrders[pickup.orderId];
    const receipt = state.transactions.find(tx => tx.month === month && tx.type === 'deliver-order' && tx.orderId === order.id);
    return { ...order, from: pickup.id, supplies: -pickup.cashChange, payment: pickup.payment,
      delivered: Boolean(receipt), net: pickup.cashChange + (receipt?.cashChange ?? 0) };
  }

  function selectStandProduce(state, product, now = Date.now()) {
    const stand = state.owned.stand;
    if (state.phase !== 'playing' || !stand || !Object.hasOwn(standProducts, product) ||
      stand.produce === product || !state.clock || isManuallyPaused(state) ||
      (state.clock.pausedAt ?? now) >= state.clock.deadline) return state;
    return { ...state, owned: { ...state.owned, stand: { ...stand, produce: product } } };
  }

  function eligibleBusinesses(state) {
    return Object.entries(state.owned).flatMap(([id, owned]) => {
      if (owned.purchaseMonth >= state.month) return [];
      const bonus = demandBonus(id, state.month);
      const sales = id === 'stand' ? standSales(owned.produce ?? defaultProduce, state.month) : null;
      const profit = (sales?.profit ?? businesses[id].profit) + (owned.upgraded ? rules.upgradeProfit : 0) + bonus;
      return [{ id, profit, ...(bonus ? { demandBonus: bonus } : {}), ...(sales ? { sales } : {}) }];
    });
  }

  function quote(state, type, id, amount, now = Date.now()) {
    if (state.phase !== 'playing') return { error: 'Finish the monthly report before trading.' };
    if (isManuallyPaused(state)) return { error: 'Resume the game before trading.' };
    now = state.clock?.pausedAt ?? now;
    const buyingCoffee = type === 'buy-coffee' && id === 'coffee';
    const repayingPayday = type === 'repay-payday' && id === 'advance';
    const usesAction = !buyingCoffee && !repayingPayday && type !== 'deliver-order';
    if (usesAction && state.actions < 1) return { error: 'You have no actions left this month.' };
    const business = Object.hasOwn(businesses, id) ? businesses[id] : null;
    const investment = Object.hasOwn(investments, id) ? investments[id] : null;
    const owned = Object.hasOwn(state.owned, id) ? state.owned[id] : null;
    const certificate = Object.hasOwn(certificates, id) ? certificates[id] : null;
    let label;
    let cashChange;
    let sharePrice;
    let debtAfter;
    let advanceTime;
    let paydayPayment;
    let order;

    if (buyingCoffee) {
      if (!state.clock || now >= state.clock.deadline) return { error: 'The month has ended.' };
      if (coffeeTimeLeft(state, now) > 0) return { error: 'Wait for your current coffee boost to wear off.' };
      label = 'Buy coffee';
      cashChange = -coffee.price;
    } else if (type === 'pickup-order' || type === 'deliver-order') {
      if (!state.clock || now >= state.clock.deadline) return { error: 'The delivery deadline has passed.' };
      const delivery = monthlyDelivery(state);
      if (type === 'pickup-order') {
        if (!Object.hasOwn(localMarkets, id)) return { error: 'Pick up an order at a market in Market Square.' };
        if (delivery) return { error: 'You can take one delivery per month.' };
        order = marketOrder(id, state.month);
        cashChange = -order.supplies;
        label = `Pick up ${order.cargo.toLowerCase()}`;
      } else {
        if (!delivery || delivery.delivered || delivery.to !== id) return { error: 'There is no order to deliver here.' };
        order = delivery;
        cashChange = delivery.payment;
        label = `Deliver ${order.cargo.toLowerCase()}`;
      }
    } else if (type === 'buy-business' && business) {
      if (owned) return { error: 'You already own this business.' };
      if (Object.keys(state.owned).length >= rules.businessLimit) return { error: `You can own up to ${rules.businessLimit} businesses.` };
      label = `Buy ${business.name}`;
      cashChange = -business.price;
    } else if (type === 'upgrade-business' && business) {
      if (!owned || owned.upgraded) return { error: 'This business has no upgrade available.' };
      label = `Upgrade ${business.name}`;
      cashChange = -rules.upgradeCost;
    } else if (type === 'sell-business' && business) {
      if (!owned) return { error: 'You don’t own this business.' };
      label = `Sell ${business.name}`;
      cashChange = business.price;
    } else if (type === 'buy-investment' && investment) {
      if (!Number.isSafeInteger(amount) || amount < rules.minimumInvestment) return { error: 'Enter at least $100 (up to two decimal places).' };
      label = `Buy ${investment.name}`;
      cashChange = -amount;
      sharePrice = marketPrices(state)[id];
    } else if (type === 'sell-investment' && investment) {
      if (state.holdings[id] <= 0) return { error: 'You don’t hold this investment.' };
      label = `Sell ${investment.name}`;
      cashChange = state.holdings[id];
      sharePrice = marketPrices(state)[id];
    } else if ((type === 'deposit-savings' || type === 'withdraw-savings') && id === 'savings') {
      const withdrawing = type === 'withdraw-savings';
      const minimum = withdrawing ? rules.minimumWithdrawal : rules.minimumSavings;
      if (!Number.isSafeInteger(amount) || amount < minimum) return { error: withdrawing ? 'Enter a positive amount (up to two decimal places).' : 'Enter at least $1 (up to two decimal places).' };
      if (withdrawing && amount > state.savings) return { error: 'You don’t have that much in savings.' };
      label = withdrawing ? 'Withdraw from savings' : 'Deposit into savings';
      cashChange = withdrawing ? amount : -amount;
    } else if (type === 'open-cd' && certificate) {
      if (maturityMonth(state.month, certificate) > rules.months) return { error: 'This CD would mature after the game ends.' };
      if (!Number.isSafeInteger(amount) || amount < rules.minimumCertificate) return { error: 'Enter at least $100 (up to two decimal places).' };
      label = `Open a ${certificate.name}`;
      cashChange = -amount;
    } else if (type === 'payday-advance') {
      if (!state.clock || now >= state.clock.deadline) return { error: 'The month has ended.' };
      if (state.debt > 0) return { error: 'An outstanding balance must be cleared before taking another advance.' };
      const principal = Number(id);
      if (!payday.amounts.includes(principal) || String(principal) !== id) return { error: 'Choose one of the listed advances.' };
      advanceTime = remainingLoanTime(state.clock, now);
      label = 'Take a payday advance';
      cashChange = principal;
      debtAfter = principal;
    } else if (repayingPayday) {
      if (!state.clock || now >= state.clock.deadline) return { error: 'The month has ended.' };
      paydayPayment = paydayBalance(state, now);
      if (!paydayPayment) return { error: 'There’s no payday loan to repay.' };
      label = 'Repay payday loan';
      cashChange = -paydayPayment.total;
      debtAfter = 0;
    } else if (type === 'repay-loan' && id === 'loan') {
      // Earlier saves can still repay an existing bank loan at the payday counter.
      if (!state.clock || now >= state.clock.deadline) return { error: 'The month has ended.' };
      if (state.debt <= 0 || state.paydayFee || state.paydayTimeAtBorrow != null) return { error: 'There is no previous bank balance to repay.' };
      if (!Number.isSafeInteger(amount) || amount < 1) return { error: 'Enter a positive amount with up to two decimal places.' };
      if (amount > state.debt) return { error: 'Enter an amount no larger than your outstanding balance.' };
      label = 'Repay previous bank balance';
      cashChange = -amount;
      debtAfter = state.debt - amount;
    } else {
      return { error: 'This transaction is unavailable.' };
    }

    if (cashChange < 0 && state.cash < -cashChange) return { error: 'You don’t have enough cash.' };
    return {
      label, cashChange, cashAfter: state.cash + cashChange, actionsAfter: state.actions - Number(usesAction),
      ...(sharePrice !== undefined ? { sharePrice } : {}),
      ...(debtAfter !== undefined ? { debtAfter } : {}),
      ...(advanceTime !== undefined ? { advanceTime } : {}),
      ...(paydayPayment ? { paydayPayment } : {}),
      ...(order ? { order } : {}),
    };
  }

  function remainingLoanTime(clock, now) {
    return Math.max(0, Math.min(rules.monthSeconds * 1000, clock.deadline - (clock.pausedAt ?? now)));
  }

  function paydayInterest(principal, elapsedMs) {
    const monthsHeld = elapsedMs / (rules.monthSeconds * 1000);
    const growth = Math.expm1(Math.log1p(payday.monthlyInterestPercent / 100) * monthsHeld);
    return Math.round(principal * growth);
  }

  function paydayBalance(state, now = Date.now()) {
    if (state.paydayFee > 0) {
      return { principal: state.debt - state.paydayFee, fee: state.paydayFee, interest: 0,
        total: state.debt, dueAtDeadline: state.debt };
    }
    if (state.paydayTimeAtBorrow == null) return null;

    const principal = state.debt;
    const elapsed = Math.max(0, state.paydayTimeAtBorrow - remainingLoanTime(state.clock, now));
    const accrued = paydayInterest(principal, elapsed);
    return {
      principal, fee: 0, interest: accrued, total: principal + accrued,
      dueAtDeadline: principal + paydayInterest(principal, state.paydayTimeAtBorrow),
    };
  }

  function earlyPaydayRepayments(state, month) {
    const paid = { total: 0, interest: 0, fee: 0 };
    for (const payment of state.transactions) {
      if (payment.type !== 'repay-payday' || (month !== undefined && payment.month !== month)) continue;
      paid.total -= payment.cashChange;
      paid.interest += payment.paydayInterest;
      paid.fee += payment.paydayFee;
    }
    return paid;
  }

  function maturityMonth(month, certificate) {
    return month + certificate.months - 1;
  }

  function interest(principal, annualRate, months = 1) {
    return Math.round(principal * annualRate * months / 120_000);
  }

  function transactionLabel({ type, id, orderId }) {
    switch (type) {
      case 'buy-business': return `Bought ${businesses[id].name}`;
      case 'sell-business': return `Sold ${businesses[id].name}`;
      case 'upgrade-business': return `Upgraded ${businesses[id].name}`;
      case 'buy-investment': return `Bought ${investments[id].name}`;
      case 'sell-investment': return `Sold ${investments[id].name}`;
      case 'deposit-savings': return 'Deposited into savings';
      case 'withdraw-savings': return 'Withdrew from savings';
      case 'open-cd': return `Opened a ${certificates[id].name}`;
      case 'payday-advance': return 'Received payday advance';
      case 'repay-payday': return 'Repaid payday loan early';
      case 'borrow-loan': return 'Borrowed from the bank';
      case 'repay-loan': return 'Repaid bank loan';
      case 'buy-coffee': return 'Bought coffee';
      case 'developer-credit': return 'Developer test credit';
      case 'test-cash': return 'Test cash adjustment';
      case 'pickup-order': return `Packed ${deliveryOrders[orderId].cargo.toLowerCase()}`;
      case 'deliver-order': return `Delivered ${deliveryOrders[orderId].cargo.toLowerCase()}`;
    }
  }

  function trade(state, type, id, amount, now = Date.now()) {
    now = state.clock?.pausedAt ?? now;
    const offer = quote(state, type, id, amount, now);
    if (offer.error) return { error: offer.error };
    const owned = { ...state.owned };
    const holdings = { ...state.holdings };
    let savings = state.savings;
    let deposits = state.deposits;
    let clock = state.clock;
    let discoveries = state.discoveries;

    switch (type) {
      case 'buy-business':
        owned[id] = { purchaseMonth: state.month, upgraded: false, ...(id === 'stand' ? { produce: defaultProduce } : {}) };
        break;
      case 'upgrade-business':
        owned[id] = { ...owned[id], upgraded: true };
        break;
      case 'sell-business':
        delete owned[id];
        break;
      case 'buy-investment':
        holdings[id] += amount;
        break;
      case 'sell-investment':
        holdings[id] = 0;
        break;
      case 'deposit-savings':
      case 'withdraw-savings':
        savings -= offer.cashChange;
        break;
      case 'open-cd':
        deposits = [...deposits, { id, principal: amount, due: maturityMonth(state.month, certificates[id]) }];
        break;
      case 'buy-coffee':
        clock = { ...clock, coffeeEndsAt: Math.min(clock.deadline, now + coffee.seconds * 1000) };
        if (!discoveries.includes(id)) discoveries = [...discoveries, id];
        break;
    }

    const repayment = offer.paydayPayment;
    const transaction = {
      month: state.month, type, id, cashChange: offer.cashChange,
      ...(offer.sharePrice !== undefined ? { sharePrice: offer.sharePrice } : {}),
      ...(offer.order ? { orderId: offer.order.id } : {}),
      ...(type === 'pickup-order' ? { payment: offer.order.payment } : {}),
      ...(repayment ? { paydayInterest: repayment.interest, paydayFee: repayment.fee } : {}),
    };
    return {
      label: transactionLabel(transaction),
      state: {
        ...state,
        cash: offer.cashAfter,
        debt: offer.debtAfter ?? state.debt,
        paydayFee: repayment ? 0 : state.paydayFee,
        paydayTimeAtBorrow: repayment ? null : offer.advanceTime ?? state.paydayTimeAtBorrow,
        actions: offer.actionsAfter,
        owned,
        holdings,
        savings,
        deposits,
        clock,
        discoveries,
        transactions: [...state.transactions, transaction],
      },
    };
  }

  function roll(random, min, max) {
    return min + Math.floor(random() * (max - min + 1));
  }

  function setTestCash(state, cash) {
    const cashChange = cash - state.cash;
    if (!state.testRun || state.phase !== 'playing' || !Number.isSafeInteger(cash) ||
      !Number.isSafeInteger(cashChange) || cashChange === 0) return state;
    const transaction = { month: state.month, type: 'test-cash', id: 'developer', cashChange };
    return { ...state, cash, transactions: [...state.transactions, transaction] };
  }

  function developerCredits(state, month) {
    return state.transactions.reduce((sum, tx) =>
      (tx.type === 'developer-credit' || tx.type === 'test-cash') &&
      (month === undefined || tx.month === month) ? sum + tx.cashChange : sum, 0);
  }

  function isTestRun(state) {
    return state.testRun === true || state.transactions.some(tx => tx.type === 'developer-credit');
  }

  function hasConsecutiveLiquidShortfalls(balance, previous) {
    return balance.liquidBalance < 0 && previous?.liquidBalance < 0;
  }

  function endMonth(state, { random = Math.random, timedOut = false, now = Date.now() } = {}) {
    if (state.phase !== 'playing' || isManuallyPaused(state)) return state;
    state = startClock(state, now, random);
    now = timedOut ? state.clock.deadline : (state.clock.pausedAt ?? now);
    state = advanceMarket(state, { now });
    state = chargeIncident(resumeGame(state, now));
    random = testRandom(state, random);
    const { incidentId, incidentCost } = state.clock;
    const poolRepairCost = state.poolRepair?.month === state.month ? state.poolRepair.cost : 0;
    const surpriseCosts = incidentCost + poolRepairCost;

    const eventIds = Object.keys(monthlyEvents);
    const eventId = state.testRun && Object.hasOwn(monthlyEvents, state.testEvent)
      ? state.testEvent
      : eventIds[roll(random, 0, eventIds.length - 1)];
    const event = events[eventId];
    const eligible = eligibleBusinesses(state);
    const target = event.businessBonus && eligible.length
      ? eligible[roll(random, 0, eligible.length - 1)].id
      : null;

    const profits = eligible.map(({ id, profit: base, demandBonus, sales }) => {
      const bonus = id === target ? event.businessBonus : 0;
      const recessionFactor = eventId === 'recession' ? businesses[id].recessionFactor : undefined;
      const profit = Math.max(0, Math.round(base * (recessionFactor ?? event.profitFactor ?? 1)) + bonus);
      return { id, profit, eventChange: profit - base, ...(demandBonus ? { demandBonus } : {}), ...(sales ? { sales } : {}) };
    });
    const businessProfit = profits.reduce((sum, row) => sum + row.profit, 0);
    const businessEvent = profits.reduce((sum, row) => sum + row.eventChange, 0);

    // Ending the month advances the market and any unpaid payday loan to the deadline.
    const closingTime = state.clock.deadline;
    state = advanceMarket(state, { now: closingTime });
    const previous = state.reports.at(-1);
    const holdings = { ...state.holdings };
    const gains = { ...state.market.gains };
    const gainsBeforeClose = Object.values(gains).reduce((sum, change) => sum + change, 0);
    const prices = marketPrices(state);
    const closing = { ...prices };
    let investmentEvent = 0;
    if (event.growthAdjustment) {
      closing.growth = priceWithMove(prices.growth, event.growthAdjustment);
      investmentEvent = repriceHolding(holdings, gains, 'growth', prices.growth, closing.growth);
    }
    const dailyCloses = recordedDailyCloses(state, rules.daysPerMonth);
    dailyCloses[rules.daysPerMonth - 1] = closing;
    const opening = state.market.samples[0].prices;
    const market = Object.fromEntries(investmentIds.map(id => [
      id, { price: closing[id], rate: priceRate(opening[id], closing[id]) },
    ]));
    const returns = Object.entries(gains).map(([id, change]) => ({
      id, rate: market[id].rate, change, eventChange: id === 'growth' ? investmentEvent : 0,
    }));
    const investmentChange = gainsBeforeClose + investmentEvent;
    const cashEvent = event.cash ?? 0;
    const savingsInterest = interest(state.savings, rules.savingsRate);
    const advance = paydayBalance(state, closingTime);
    const paydayRepayment = advance?.total ?? 0;
    const earlyPaydayInterest = earlyPaydayRepayments(state, state.month).interest;
    const previousLoanBalance = advance ? 0 : state.debt;
    const loanInterest = interest(previousLoanBalance, previousLoanAnnualRate);
    const matured = state.deposits.filter(deposit => deposit.due === state.month);
    const cdInterest = matured.reduce((sum, deposit) => {
      const { rate, months } = certificates[deposit.id];
      return sum + interest(deposit.principal, rate, months);
    }, 0);
    const cdPayout = matured.reduce((sum, deposit) => sum + deposit.principal, cdInterest);
    const settlement = rules.income - paydayRepayment - rules.expenses + businessProfit + cashEvent + cdPayout;
    // Delivery supplies and payments already went through cash when the player traded.
    const deliveryNet = monthlyDelivery(state)?.net ?? 0;
    const developerCredit = developerCredits(state, state.month);
    const updated = {
      ...state,
      cash: state.cash + settlement,
      debt: previousLoanBalance + loanInterest,
      paydayFee: 0,
      paydayTimeAtBorrow: null,
      holdings,
      savings: state.savings + savingsInterest,
      deposits: state.deposits.filter(deposit => deposit.due > state.month),
      phase: 'report',
    };
    delete updated.testEvent;
    const balance = totals(updated);
    const failure = balance.netWorth <= 0 ? 'net-worth'
      : hasConsecutiveLiquidShortfalls(balance, previous) ? 'liquid-shortfall' : null;
    const report = {
      month: state.month,
      eventId,
      target,
      before: totals(state, closingTime).netWorth + surpriseCosts - gainsBeforeClose + (advance?.interest ?? 0) + earlyPaydayInterest - deliveryNet - developerCredit,
      ...balance,
      failure,
      cashChange: settlement - surpriseCosts + deliveryNet + developerCredit,
      ...(developerCredit ? { developerCredit } : {}),
      livingExpenses: rules.expenses,
      cashEvent,
      incidentId,
      incidentCost,
      savingsInterest,
      loanInterest,
      paydayRepayment,
      paydayFee: advance?.fee ?? 0,
      paydayInterest: advance?.interest ?? 0,
      cdInterest,
      cdPayout,
      timedOut,
      profits,
      businessProfit,
      businessEvent,
      market,
      dailyCloses,
      returns,
      investmentChange,
      investmentEvent,
    };
    return { ...updated, reports: [...state.reports, report] };
  }

  function continueGame(state, now = Date.now(), random = Math.random) {
    if (state.phase !== 'report') return state;
    if (state.reports.at(-1).failure) return { ...state, phase: 'failed' };
    if (state.month === rules.months) return { ...state, phase: 'finished' };
    return startClock({ ...state, month: state.month + 1, actions: rules.actions, phase: 'playing', clock: null }, now, random);
  }

  function results(state) {
    const balance = totals(state);
    const businessProfit = state.reports.reduce((sum, report) => sum + report.businessProfit, 0);
    const investmentChange = state.reports.reduce((sum, report) => sum + report.investmentChange, 0);
    const bankInterest = state.reports.reduce((sum, report) => sum + (report.savingsInterest ?? 0) + (report.cdInterest ?? 0), 0);
    const loanInterest = state.reports.reduce((sum, report) => sum + (report.loanInterest ?? 0), 0);
    const earlyPayments = earlyPaydayRepayments(state);
    const paydayInterestPaid = state.reports.reduce((sum, report) => sum + (report.paydayInterest ?? 0), earlyPayments.interest);
    const paydayFees = state.reports.reduce((sum, report) => sum + (report.paydayFee ?? 0), earlyPayments.fee);
    const surpriseCosts = state.reports.reduce((sum, report) => sum + (report.incidentCost ?? 0), state.poolRepair?.cost ?? 0);
    const failure = state.reports.at(-1)?.failure ?? null;
    const developerCredit = developerCredits(state);
    const recovered = state.reports.some(report => report.before - report.netWorth >= 35_000 && balance.netWorth >= report.before);
    const achievements = [];
    const completedDeliveries = state.transactions.filter(tx => tx.type === 'deliver-order').length;
    const deliveryEarnings = state.transactions.reduce((sum, tx) =>
      tx.type === 'pickup-order' || tx.type === 'deliver-order' ? sum + tx.cashChange : sum, 0);
    if (netGain(balance.netWorth) >= 350_000) achievements.push('Wealth Builder');
    if (businessProfit >= 200_000) achievements.push('Business Tycoon');
    if (investmentChange >= 50_000) achievements.push('Investment Genius');
    if (completedDeliveries >= 3) achievements.push('Market Courier');
    if (recovered) achievements.push('Comeback Champion');
    if (balance.netWorth > 0 && balance.debt === 0) achievements.push('Risk Manager');
    return {
      ...balance, businessProfit, investmentChange, bankInterest, loanInterest, paydayInterestPaid, paydayFees, surpriseCosts, failure,
      businessCount: Object.keys(state.owned).length, completedDeliveries, deliveryEarnings, developerCredit,
      achievements: failure || isTestRun(state) ? [] : achievements,
    };
  }

  function validTransaction(item) {
    if (!item || !Number.isSafeInteger(item.cashChange) || !Number.isInteger(item.month)) return false;
    if (['buy-business', 'sell-business', 'upgrade-business'].includes(item.type)) return Object.hasOwn(businesses, item.id);
    if (item.type === 'buy-investment' || item.type === 'sell-investment') {
      return Object.hasOwn(investments, item.id) &&
        (item.sharePrice === undefined || (validPrice(item.sharePrice) &&
          (item.type === 'buy-investment' ? item.cashChange < 0 : item.cashChange > 0)));
    }
    if (['deposit-savings', 'withdraw-savings'].includes(item.type)) return item.id === 'savings';
    if (item.type === 'buy-coffee') return item.id === 'coffee' && item.cashChange < 0;
    if (item.type === 'developer-credit') {
      return item.id === 'developer' && item.cashChange === rules.developerCredit && Number.isSafeInteger(item.hour) && item.hour > 0;
    }
    if (item.type === 'test-cash') return item.id === 'developer' && item.cashChange !== 0;
    if (item.type === 'pickup-order' || item.type === 'deliver-order') {
      if (!Object.hasOwn(deliveryOrders, item.orderId)) return false;
      const order = deliveryOrders[item.orderId];
      if (item.type === 'deliver-order') return item.id === order.to && item.cashChange > 0;
      return item.id === businesses[order.business].market && item.cashChange < 0 &&
        Number.isSafeInteger(item.payment) && item.payment > 0;
    }
    if (item.type === 'payday-advance') return item.id === String(item.cashChange) && item.cashChange > 0;
    if (item.type === 'repay-payday') {
      return item.id === 'advance' &&
        [item.paydayInterest, item.paydayFee].every(value => Number.isSafeInteger(value) && value >= 0) &&
        item.paydayInterest + item.paydayFee < -item.cashChange;
    }
    if (item.type === 'borrow-loan') return item.id === 'loan' && item.cashChange > 0;
    if (item.type === 'repay-loan') return item.id === 'loan' && item.cashChange < 0;
    return item.type === 'open-cd' && Object.hasOwn(certificates, item.id);
  }

  function validTransactions(transactions, month, testRun) {
    const pickups = new Map();
    let lastDeveloperHour = 0;
    for (const tx of transactions) {
      if (!validTransaction(tx)) return false;
      if (tx.type === 'test-cash' && (!testRun || tx.month < 1 || tx.month > month)) return false;
      if (tx.type === 'developer-credit') {
        if (tx.hour <= lastDeveloperHour || tx.month < 1 || tx.month > month) return false;
        lastDeveloperHour = tx.hour;
      }
      if (tx.type !== 'pickup-order' && tx.type !== 'deliver-order') continue;
      if (tx.month < 1 || tx.month > month) return false;
      if (tx.type === 'pickup-order') {
        if (pickups.has(tx.month)) return false;
        pickups.set(tx.month, tx);
      } else {
        const pickup = pickups.get(tx.month);
        if (!pickup || tx.orderId !== pickup.orderId || tx.cashChange !== pickup.payment) return false;
        pickups.set(tx.month, null);
      }
    }
    return true;
  }

  function upgradeClockAndBills(saved) {
    // Keep historical charges at the original prices.
    const previousCosts = { car: 45_000, illness: 22_500, pipe: 32_500, travel: 17_500, phone: 16_000, keys: 11_000 };
    for (const report of saved.reports) {
      report.livingExpenses ??= 35_000;
      if (report.incidentId && report.incidentCost === undefined) report.incidentCost = previousCosts[report.incidentId];
    }
    const { clock } = saved;
    if (!clock) return;
    if (clock.charged && clock.incidentCost === undefined) clock.incidentCost = previousCosts[clock.incidentId];
    if (saved.phase !== 'playing' || clock.durationMs !== undefined) return;

    const previousDuration = 90_000;
    const startedAt = clock.deadline - previousDuration;
    clock.durationMs = rules.monthSeconds * 1000;
    clock.deadline = startedAt + clock.durationMs;
    if (!clock.charged) {
      const relativeArrival = (clock.incidentAt - startedAt) / previousDuration;
      clock.incidentAt = startedAt + Math.round(relativeArrival * clock.durationMs);
    }
  }

  function validPrice(price) {
    return Number.isSafeInteger(price) && price >= minimumMarketPrice && price <= maximumMarketPrice;
  }

  function validMarketPrices(prices) {
    return investmentIds.every(id => validPrice(prices?.[id]));
  }

  function validDailyCloses(report) {
    const closes = report.dailyCloses;
    if (closes === undefined) return true;
    if (!Array.isArray(closes) || closes.length !== rules.daysPerMonth) return false;
    const firstRecorded = closes.findIndex(prices => prices !== null);
    return firstRecorded >= 0 && closes.slice(firstRecorded).every(validMarketPrices) &&
      investmentIds.every(id => closes.at(-1)[id] === report.market?.[id]?.price);
  }

  function validMarket(market, clock) {
    if (!clock || !market || !Array.isArray(market.samples) || !market.samples.length ||
      !market.gains || typeof market.gains !== 'object' || Array.isArray(market.gains)) return false;
    if (market.seed !== undefined && (!Number.isInteger(market.seed) || market.seed < 0 || market.seed >= seedRange)) return false;
    if (market.trend !== undefined && !Object.hasOwn(marketTrends, market.trend)) return false;
    const lastPossibleTick = Math.floor(monthDurationMs(clock) / rules.marketTickMs);
    if (market.samples.length > lastPossibleTick + 1) return false;
    const firstTick = market.samples[0]?.tick;
    return Number.isInteger(firstTick) && firstTick >= 0 &&
      firstTick + market.samples.length - 1 <= lastPossibleTick &&
      market.samples.every((sample, index) => sample?.tick === firstTick + index && validMarketPrices(sample.prices)) &&
      Object.entries(market.gains).every(([id, gain]) => Object.hasOwn(investments, id) && Number.isSafeInteger(gain));
  }

  function load(storage, now = Date.now(), key = saveKey) {
    const saved = JSON.parse(storage.getItem(key));
    if (![1, saveVersion].includes(saved?.version) || !['playing', 'report', 'finished', 'failed'].includes(saved.phase)) return null;
    if (saved.testRun !== undefined && saved.testRun !== true) return null;
    if (saved.testEvent !== undefined && (!saved.testRun || saved.phase !== 'playing' || !Object.hasOwn(monthlyEvents, saved.testEvent))) return null;
    const savedActionLimit = saved.version === 1 ? 2 : rules.actions;
    if (!Number.isInteger(saved.month) || saved.month < 1 || saved.month > rules.months) return null;
    if (!Number.isSafeInteger(saved.cash) || !Number.isSafeInteger(saved.debt) ||
      saved.debt < 0 || !Number.isInteger(saved.actions) || saved.actions < 0 || saved.actions > savedActionLimit) return null;
    saved.paydayFee ??= 0;
    if (!Number.isSafeInteger(saved.paydayFee) || saved.paydayFee < 0 ||
      (saved.paydayFee > 0 && (saved.phase !== 'playing' || saved.paydayFee >= saved.debt))) return null;
    saved.paydayTimeAtBorrow ??= null;
    const advanceTime = saved.paydayTimeAtBorrow;
    if (advanceTime !== null && (saved.phase !== 'playing' || !saved.clock || saved.debt <= 0 || saved.paydayFee > 0 ||
      !Number.isSafeInteger(advanceTime) || advanceTime <= 0 || advanceTime > rules.monthSeconds * 1000)) return null;
    if (!saved.owned || !saved.holdings || !Array.isArray(saved.reports) || !Array.isArray(saved.transactions)) return null;
    saved.savings ??= 0;
    saved.deposits ??= [];
    saved.discoveries ??= [];
    saved.poolRepair ??= null;
    const repair = saved.poolRepair;
    if (repair !== null && (!Number.isInteger(repair.month) || repair.month < 1 || repair.month > saved.month ||
      !Number.isSafeInteger(repair.cost) || repair.cost <= 0)) return null;
    if (typeof saved.holdings !== 'object' || Array.isArray(saved.holdings) ||
      !Object.entries(saved.holdings).every(([id, value]) => Object.hasOwn(investments, id) &&
        Number.isSafeInteger(value) && value >= 0)) return null;
    for (const id of investmentIds) if (!Object.hasOwn(saved.holdings, id)) saved.holdings[id] = 0;
    if (!Array.isArray(saved.discoveries) || !saved.discoveries.every(id => typeof id === 'string')) return null;
    if (!Number.isSafeInteger(saved.savings) || saved.savings < 0 || !Array.isArray(saved.deposits)) return null;
    if (!saved.deposits.every(entry => entry && Object.hasOwn(certificates, entry.id) &&
      Number.isSafeInteger(entry.principal) && entry.principal >= rules.minimumCertificate &&
      Number.isInteger(entry.due) && entry.due >= saved.month && entry.due <= rules.months)) return null;
    if (saved.clock && (!Number.isInteger(saved.clock.deadline) || !Number.isInteger(saved.clock.incidentAt) ||
      saved.clock.incidentAt >= saved.clock.deadline || !Object.hasOwn(incidents, saved.clock.incidentId) || typeof saved.clock.charged !== 'boolean' ||
      (saved.clock.durationMs !== undefined && (!Number.isSafeInteger(saved.clock.durationMs) || saved.clock.durationMs <= 0)) ||
      (saved.clock.pausedAt !== undefined && (saved.phase !== 'playing' || !Number.isSafeInteger(saved.clock.pausedAt) || saved.clock.pausedAt >= saved.clock.deadline)) ||
      (saved.clock.interactionPause !== undefined && (saved.clock.interactionPause !== true || saved.clock.pausedAt === undefined)) ||
      (saved.clock.coffeeEndsAt !== undefined && (!Number.isSafeInteger(saved.clock.coffeeEndsAt) ||
        saved.clock.coffeeEndsAt <= 0 || saved.clock.coffeeEndsAt > saved.clock.deadline)) ||
      (saved.clock.incidentCost !== undefined && (!Number.isSafeInteger(saved.clock.incidentCost) || saved.clock.incidentCost <= 0)))) return null;
    if (!Object.entries(saved.owned).every(([id, owned]) => Object.hasOwn(businesses, id) &&
      Number.isInteger(owned?.purchaseMonth) && owned.purchaseMonth >= 1 && owned.purchaseMonth <= saved.month && typeof owned.upgraded === 'boolean')) return null;
    if (saved.owned.stand) {
      if (saved.version === 1) saved.owned.stand.produce ??= defaultProduce;
      if (!Object.hasOwn(standProducts, saved.owned.stand.produce)) return null;
    }
    if (saved.market !== undefined && !validMarket(saved.market, saved.clock)) return null;
    const expectedReports = saved.phase === 'playing' ? saved.month - 1 : saved.month;
    const retiredLegacyGame = saved.month === 6 && !saved.clock;
    if (saved.reports.length !== expectedReports || (saved.phase === 'finished' && saved.month !== rules.months && !retiredLegacyGame)) return null;
    if (!saved.reports.every((report, index) => report?.month === index + 1 && Object.hasOwn(events, report.eventId) &&
      [report.before, report.netWorth, report.cash, report.cashChange, report.cashEvent, report.businessProfit,
        report.businessEvent, report.investmentChange, report.investmentEvent].every(Number.isSafeInteger) &&
      [report.investmentValue, report.savings].every(value => value === undefined || (Number.isSafeInteger(value) && value >= 0)) &&
      Number.isSafeInteger(liquidBalance(report)) &&
      (report.failure == null || (index === expectedReports - 1 &&
        (report.failure === 'cash-shortfall' || Object.hasOwn(failureMessages, report.failure)))) &&
      (report.debt === undefined || (Number.isSafeInteger(report.debt) && report.debt >= 0)) &&
      Number.isSafeInteger(report.developerCredit ?? 0) &&
      [report.loanInterest ?? 0, report.paydayRepayment ?? 0, report.paydayFee ?? 0, report.paydayInterest ?? 0]
        .every(value => Number.isSafeInteger(value) && value >= 0) &&
      (report.paydayFee ?? 0) + (report.paydayInterest ?? 0) <= (report.paydayRepayment ?? 0) &&
      (report.livingExpenses === undefined || (Number.isSafeInteger(report.livingExpenses) && report.livingExpenses >= 0)) &&
      (report.incidentId === undefined || Object.hasOwn(incidents, report.incidentId)) &&
      (report.incidentCost === undefined || (Number.isSafeInteger(report.incidentCost) && report.incidentCost > 0)) &&
      [report.savingsInterest ?? 0, report.cdInterest ?? 0, report.cdPayout ?? 0].every(Number.isSafeInteger) &&
      (report.market === undefined || (report.market && Object.entries(report.market).every(([id, closing]) =>
        Object.hasOwn(investments, id) && Number.isSafeInteger(closing?.price) && closing.price >= 0 && Number.isSafeInteger(closing.rate)))) &&
      validDailyCloses(report) &&
      (report.target === null || Object.hasOwn(businesses, report.target)) &&
      Array.isArray(report.profits) && report.profits.every(row => row && Object.hasOwn(businesses, row.id) &&
        Number.isSafeInteger(row.profit) && Number.isSafeInteger(row.demandBonus ?? 0) && (row.demandBonus ?? 0) >= 0 &&
        (row.sales === undefined || (row.id === 'stand' && row.sales && Object.hasOwn(standProducts, row.sales.product) &&
          Number.isSafeInteger(row.sales.units) && row.sales.units > 0 &&
          [row.sales.revenue, row.sales.cost, row.sales.profit].every(value => Number.isSafeInteger(value) && value >= 0) &&
          row.sales.revenue - row.sales.cost === row.sales.profit))) &&
      Array.isArray(report.returns) && report.returns.every(row => row && Object.hasOwn(investments, row.id) &&
        Number.isSafeInteger(row.rate) && Number.isSafeInteger(row.change)))) return null;
    const lastReport = saved.reports.at(-1);
    if (saved.phase !== 'report' && Boolean(lastReport?.failure) !== (saved.phase === 'failed')) return null;
    if (!validTransactions(saved.transactions, saved.month, saved.testRun)) return null;
    upgradeClockAndBills(saved);
    for (const report of saved.reports) report.liquidBalance = liquidBalance(report);
    if (lastReport?.failure === 'cash-shortfall') {
      // Reopen an older run if its liquid assets covered either month's cash shortfall.
      lastReport.failure = hasConsecutiveLiquidShortfalls(lastReport, saved.reports.at(-2)) ? 'liquid-shortfall' : null;
      if (!lastReport.failure && saved.phase === 'failed') saved.phase = 'report';
    }
    if (saved.phase === 'playing' && saved.clock && !saved.market) {
      // Start intramonth tracking without repricing positions for previously elapsed time.
      saved.market = startMarket(saved, elapsedMarketTicks(saved.clock, now));
    }
    if (saved.market) {
      // Resume old quotes as they were saved, then apply the new model to future ticks.
      saved.market.trend ??= 'bull';
      saved.market.seed ??= saved.clock.deadline >>> 0;
    }
    // Earlier saves tracked a menu location. The town supplies a spawn when player is absent.
    delete saved.location;
    if (saved.phase === 'playing') saved.actions += rules.actions - savedActionLimit;
    saved.version = saveVersion;
    return saved;
  }

  function save(storage, state, key = saveKey) {
    storage.setItem(key, JSON.stringify(state));
  }

  return {
    rules, businesses, standProducts, standSales, selectStandProduce, localMarkets, marketOrder, demandBonus, monthlyDelivery, investments, certificates, payday, coffee,
    incidents, poolIncident, events, monthlyEvents, failureMessages, newGame, startClock, pauseGame, resumeGame, isManuallyPaused,
    coffeeTimeLeft, chargeIncident, chargePoolRepair, totals,
    eligibleBusinesses, maturityMonth, interest, paydayInterest, paydayBalance, earlyPaydayRepayments, netGain, marketDay,
    marketPrices, marketTrend, averageBuyIn, advanceMarket, elapsedMonthMs, seededRandom, priceHistory, quote, trade, setTestCash, isTestRun,
    transactionLabel, endMonth, continueGame, results, load, save,
  };
})();

if (typeof module === 'object' && module.exports) module.exports = Moneyverse;
