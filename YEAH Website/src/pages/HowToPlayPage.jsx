import { Compass, Flag, Landmark, Store, TrendingUp, Wallet, Zap } from 'lucide-react';
import Controls from '../components/Controls';
import { Eyebrow, PageIntro, PlayLink } from '../components/ui';

const steps = [
  { icon: Compass, title: 'Get to know the neighborhood', copy: 'Walk up to a person, building entrance, or the Town Center sign and follow the prompt. Talking is free and pauses the clock, stock prices, and payday interest.' },
  { icon: Wallet, title: 'Choose your next move', copy: 'You have five financial actions each month. Trades, banking, business upgrades, taking a payday advance, and picking up a delivery each use one action.' },
  { icon: Zap, title: 'Review the month', copy: 'You have up to five minutes of active play per month. End the month at the Town Center or let the timer run out. Check the report for bills, profits, loan payments, and 30 daily closes.' },
  { icon: Flag, title: 'Make 12 months count', copy: 'Your score is your final net worth minus the $5,000 you started with. Use your reports to compare strategies across runs.' },
];

export default function HowToPlayPage() {
  return <div className="container guide-page">
    <PageIntro label="MONEYVERSE GAME GUIDE" title="Big ideas and simple rules">Learn how to move around town, make financial decisions, and read your results.</PageIntro>
    <section className="objective-banner">
      <div className="objective-icon"><Flag size={32} aria-hidden="true" /></div>
      <div><Eyebrow gold>CHOOSE YOUR OWN PATH</Eyebrow><h2>Build your net worth</h2><p>Start with $5,000 in cash and no businesses, investments, or debt. Decide how much to save, spend, or put to work.</p></div>
      <span className="objective-months"><strong>12</strong><span>IN-GAME MONTHS</span></span>
    </section>
    <section className="guide-loop section">
      <div className="section-heading"><div><Eyebrow>THE GAMEPLAY LOOP</Eyebrow><h2>Explore and decide how to adapt</h2></div></div>
      <div className="guide-steps">{steps.map(({ icon: Icon, title, copy }) => <article className="guide-step" key={title}>
        <Icon size={26} strokeWidth={1.5} aria-hidden="true" /><div><h3>{title}</h3><p>{copy}</p></div>
      </article>)}</div>
    </section>
    <section className="guide-options">
      <div className="section-heading"><div><Eyebrow>FIND YOUR STRATEGY</Eyebrow><h2>Where will you start</h2></div></div>
      <div className="strategy-grid">
        <article className="strategy-card">
          <span className="feature-icon mint"><Store size={24} aria-hidden="true" /></span>
          <h3>Build a business</h3>
          <p>Choose from ten businesses and own up to three at once. Each starts earning the month after you buy it. A one-time $1,000 upgrade adds $150 to monthly profit before events.</p>
          <div className="asset-row"><span>Neighborhood café<small>Base monthly profit of $250</small></span><strong>$2,000</strong></div>
          <div className="asset-row"><span>Online store<small>Base monthly profit of $400</small></span><strong>$3,000</strong></div>
          <div className="asset-row"><span>Tutoring Center<small>$125 each month with extra demand during exams</small></span><strong>$1,100</strong></div>
          <small className="card-footnote">Each market features one shop per month. An eligible featured shop earns an extra 25% of its base profit before economic events.</small>
        </article>
        <article className="strategy-card">
          <span className="feature-icon blue"><TrendingUp size={24} aria-hidden="true" /></span>
          <h3>Explore investing</h3>
          <p>Invest $100 or more. Prices and holding values update every five seconds of active play. The exchange shows the bull or bear trend, your average buy-in per share, and each trading day’s closing price.</p>
          <div className="asset-row"><span>VTI<small>Stock ETF</small></span><span className="risk low">LOWER RISK</span></div>
          <div className="asset-row"><span>BND<small>Bond ETF</small></span><span className="risk low">LOWER RISK</span></div>
          <div className="asset-row"><span>NVDA<small>Individual stock</small></span><span className="risk medium">HIGH RISK</span></div>
          <small className="card-footnote">You can also trade AAPL, AMD, TSLA, and MRNA. All prices and reference P/E ratios are for the simulation.</small>
        </article>
      </div>
    </section>
    <section className="guide-bottom section">
      <div className="info-panel">
        <div className="panel-heading"><Landmark size={20} aria-hidden="true" /><h2>Your monthly money check</h2></div>
        <p>Each month brings $500 in regular income, $400 in living expenses, and a surprise bill of $45 to $200. Business profits add to cash. One economic event can change the month's profits, cash, or investment values.</p>
        <div className="networth-formula"><span>Cash</span><b>+</b><span>Business value</span><b>+</b><span>Investments</span><b>+</b><span>Bank balances</span><b>−</b><span>Debt</span><strong>= Net worth</strong></div>
        <p>Your Cash tile shows money on hand. Liquid balance also includes withdrawable savings and investments. A run ends early if liquid balance is negative for two consecutive month-end reports or net worth falls to zero or below at month end.</p>
        <p>The Bank offers savings and CDs. Savings earn 3% annual interest, credited monthly, and can be withdrawn with an action. A three-month CD earns 6% annually and a six-month CD earns 8%. The Bank pays out a CD when it matures.</p>
        <p>The Payday Counter lends $100, $200, or $300. Interest compounds at 10% over a full five-minute game month. Repay early at the counter to reduce interest without using an action. At month end, the payoff comes out of your paycheck and appears in the report.</p>
      </div>
      <div className="info-panel controls-panel">
        <div className="panel-heading"><Compass size={20} aria-hidden="true" /><h2>Getting around</h2></div>
        <Controls />
        <h3>Find Market Square</h3>
        <p>Walk east from the Newsroom to Market Hall. At the Fresh Produce Stand, compare orders for apple bags, strawberry baskets, and herb bunches. Choose one to sell and see the sales, wholesale costs, and profit on your monthly receipt.</p>
        <p>Continue east to Market Square. The Farmers Market has a Plant Nursery and Corner Bakery. The Makers Market has a Bike Workshop and Print Studio.</p>
        <p>Compare the two delivery jobs at Market Hall. Pick one up at its market and pay for packing supplies. Deliver before month end to collect the payment. Pickup costs one action and drop-off is free.</p>
      </div>
    </section>
    <section className="guide-cta"><div><h2>Try your first month</h2><p>Visit the Banker and decide how much cash to set aside for a surprise bill.</p></div><PlayLink>Go to MONEYVERSE</PlayLink></section>
  </div>;
}
