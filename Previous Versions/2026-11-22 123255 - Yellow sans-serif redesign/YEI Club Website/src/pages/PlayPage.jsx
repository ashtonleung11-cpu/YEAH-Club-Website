import GameContainer from '../components/GameContainer';
import Controls from '../components/Controls';
import { PageIntro, TextLink } from '../components/ui';

export default function PlayPage() {
  return <div className="container page">
    <PageIntro label="Optional club game" title="MONEYVERSE">A browser game about running a business, investing, and making your money last.</PageIntro>

    <GameContainer />

    <section className="section play-details">
      <div className="reading-copy">
        <h2>How it works</h2>
        <p>Start with $5,000 and make up to two financial decisions each month. Build a business, trade simulated investments, and adapt when an unexpected bill comes up.</p>
        <p>Over 12 in-game months, your score is the change in your net worth from the starting $5,000.</p>
        <TextLink to="/how-to-play">Read the game guide</TextLink>
      </div>
      <div>
        <h2>Getting around</h2>
        <Controls />
      </div>
    </section>

    <div className="section">
      <TextLink to="/resources/moneyverse">About the MONEYVERSE project &amp; credits</TextLink>
    </div>
  </div>;
}
