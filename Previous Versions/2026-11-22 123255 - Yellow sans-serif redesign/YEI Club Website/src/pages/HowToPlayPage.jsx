import Controls from '../components/Controls';
import { PageIntro, PlayLink } from '../components/ui';

const steps = [
  { title: 'Get to know the neighborhood', description: 'Walk up to the business owner, banker, or investment advisor to see what each one offers. Exploring and talking are free, and conversations pause the clock.' },
  { title: 'Choose your next move', description: 'You have up to two financial actions each month. Buy a business, make an investment, or sell an asset. You can finish the month with unused actions.' },
  { title: 'Review the month', description: 'A month lasts five minutes of active play and contains 30 trading days. Use the Town Center to advance to month-end or let the timer run out. Read the report to see your bills, profits, and the economic event.' },
  { title: 'Make 12 months count', description: 'Your score is your final net worth minus the $5,000 you started with. Compare strategies to see what changed your results.' },
];

export default function HowToPlayPage() {
  return <div className="container page">
    <PageIntro label="MONEYVERSE" title="Game guide">You start with $5,000 and have 12 game months to build your net worth.</PageIntro>

    <section className="section two-column">
      <h2>From month to month</h2>
      <ol className="reading-list guide-steps">
        {steps.map(({ title, description }) => <li key={title}><h3>{title}</h3><p>{description}</p></li>)}
      </ol>
    </section>

    <section className="section">
      <h2>Where to start</h2>
      <div className="strategy-grid">
        <article className="reading-copy">
          <h3>Build a business</h3>
          <p>Own up to two businesses. Each begins generating profit the month after you buy it.</p>
          <dl className="asset-list">
            <div><dt>Neighborhood café<small>Base monthly profit of $250</small></dt><dd>$2,000</dd></div>
            <div><dt>Online store<small>Base monthly profit of $400</small></dt><dd>$3,000</dd></div>
          </dl>
          <p>Economic events can change a month’s profit.</p>
        </article>
        <article className="reading-copy">
          <h3>Explore investing</h3>
          <p>Invest $100 or more. Prices update every five seconds of active play, and the exchange charts each trading day’s closing price.</p>
          <dl className="asset-list">
            <div><dt>VTI<small>Stock ETF</small></dt><dd>Lower risk</dd></div>
            <div><dt>NVDA<small>Individual stock</small></dt><dd>High risk</dd></div>
          </dl>
          <p>The game uses real ticker symbols and simulated prices.</p>
        </article>
      </div>
    </section>

    <section className="section two-column">
      <h2>Your monthly money check</h2>
      <div className="reading-copy">
        <p>Each month brings $500 in regular income, $400 in living expenses, and a surprise bill. Business profits add to cash.</p>
        <div className="networth-formula">Cash + business value + investments + bank balances − debt = <strong>net worth</strong></div>
        <p>Your liquid balance includes cash, withdrawable savings, and investments you can sell. The run ends if that balance is negative for two consecutive months or net worth falls to zero or below at month-end.</p>
        <p>The Payday Counter offers advances of $100, $200, or $300 at 10% compound interest per game month. Repay early at the counter to reduce the interest. Any remaining loan balance comes out of your paycheck at month-end.</p>
      </div>
    </section>

    <section className="section two-column">
      <h2>Getting around</h2>
      <Controls />
    </section>

    <section className="colored-panel guide-cta">
      <div><h2>Try your first month</h2><p>Visit the Banker and decide how much cash to set aside for a surprise bill.</p></div>
      <PlayLink>Go to MONEYVERSE</PlayLink>
    </section>
  </div>;
}
