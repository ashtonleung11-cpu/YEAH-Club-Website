import { Compass, Flag, Gamepad2, Keyboard, Landmark, Store, TrendingUp, Wallet, Zap } from 'lucide-react';
import Controls from '../components/Controls';
import { PageIntro, PlayLink } from '../components/ui';

const steps = [
  { icon: Compass, title: 'Explore the town', copy: 'Walk up to a person, building entrance, or sign and follow the prompt. Walking and talking use no financial actions. The clock pauses during conversations and menus.' },
  { icon: Wallet, title: 'Choose a financial action', copy: 'Buy or upgrade a business, put money in savings, trade at the Stock Exchange, take a loan, or pick up a delivery. Check your cash and how many actions you have left.' },
  { icon: Zap, title: 'Respond to an event', copy: 'A surprise bill can cut into your cash. An economic event can change your business profits, cash, or investment values. Decide how much money to keep available for setbacks.' },
  { icon: Flag, title: 'Review the results', copy: 'Close the month at the Town Center or let the timer run out. Check the report for income, bills, profits, and any loan payments. Use those numbers to plan your next month.' },
];

export default function HowToPlayPage() {
  return <div className="container guide-page">
    <PageIntro label="MONEYVERSE Game Guide" title="How to play MONEYVERSE">Learn where to go, what uses an action, and how to tell whether your plan is working.</PageIntro>
    <section className="info-panel guide-notice">
      <div className="panel-heading"><Gamepad2 size={20} aria-hidden="true" /><h2>Playable in your browser</h2></div>
      <p>Use either the keyboard or the touchscreen interface. Business, pricing, and transactions are all included in the simulation game.</p>
    </section>
    <section className="objective-banner">
      <div className="objective-icon"><Flag size={32} aria-hidden="true" /></div>
      <div><h2>Build your net worth</h2><p>Begin with $5,000 in cash with no business, savings, investments, or debt. You will be allotted 12 months within the game, five financial decisions per month and up to five minutes of gameplay time per month. Your score is your net worth at the end minus the $5,000 you began with.</p></div>
      <span className="objective-months"><strong>12</strong><span>IN-GAME MONTHS</span></span>
    </section>
    <section className="guide-loop section">
      <div className="section-heading"><h2>What happens each month</h2></div>
      <div className="guide-steps">{steps.map(({ icon: Icon, title, copy }) => <article className="guide-step" key={title}>
        <Icon size={26} strokeWidth={1.5} aria-hidden="true" /><div><h3>{title}</h3><p>{copy}</p></div>
      </article>)}</div>
    </section>
    <section className="guide-options">
      <div className="section-heading"><h2>Where will you start?</h2></div>
      <div className="strategy-grid">
        <article className="strategy-card">
          <span className="feature-icon mint"><Store size={24} aria-hidden="true" /></span>
          <h3>Build a business</h3>
          <p>A café costs $2,000 and earns a base profit of $250 per month starting the month after you buy it. You can own up to three businesses. A one-time $1,000 upgrade adds $150 to a business’s base monthly profit.</p>
          <div className="asset-row"><span>Café<small>Base monthly profit of $250</small></span><strong>$2,000</strong></div>
          <div className="asset-row"><span>Online Store<small>Base monthly profit of $400</small></span><strong>$3,000</strong></div>
          <div className="asset-row"><span>Tutoring Center<small>Base monthly profit of $125</small></span><strong>$1,100</strong></div>
        </article>
        <article className="strategy-card">
          <span className="feature-icon blue"><TrendingUp size={24} aria-hidden="true" /></span>
          <h3>Explore investing</h3>
          <p>Start with $100 or more. Compare a stock fund such as VTI, a bond fund such as BND, and an individual stock such as NVDA. Prices can rise or fall as you play. Check your average buy-in price to see how a trade would affect your return.</p>
          <div className="asset-row"><span>VTI<small>Stock ETF</small></span><span className="risk low">LOWER RISK</span></div>
          <div className="asset-row"><span>BND<small>Bond ETF</small></span><span className="risk low">LOWER RISK</span></div>
          <div className="asset-row"><span>NVDA<small>Individual stock</small></span><span className="risk medium">HIGH RISK</span></div>
        </article>
      </div>
    </section>
    <section className="guide-bottom section">
      <div className="info-panel">
        <div className="panel-heading"><Landmark size={20} aria-hidden="true" /><h2>Monthly money check</h2></div>
        <p>You earn a regular income of $500 and spend $400 on living expenses per month. There will be an unexpected expense of between $45 and $200.</p>
        <div className="networth-formula">Net worth will be calculated by adding cash, savings, CDs, investment, and business value, then subtracting total debts.</div>
        <p>Liquid balance consists of cash, withdrawable savings, and investments. The game ends early if your net worth is $0 or below at month end or if you have a negative liquid balance for two consecutive months.</p>
      </div>
      <div className="info-panel controls-panel">
        <div className="panel-heading"><Keyboard size={20} aria-hidden="true" /><h2>Keyboard controls</h2></div>
        <Controls />
      </div>
    </section>
    <section className="guide-cta"><div><h2>Try your first month</h2><p>Visit the Bank or Business District and decide what to do with your first five actions.</p></div><PlayLink>Play MONEYVERSE</PlayLink></section>
  </div>;
}
