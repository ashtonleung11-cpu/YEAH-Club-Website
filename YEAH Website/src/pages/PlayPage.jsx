import { ArrowRight, Flag, Keyboard } from 'lucide-react';
import { Link } from 'react-router';
import GameContainer from '../components/GameContainer';
import Controls from '../components/Controls';
import { Eyebrow, TextLink } from '../components/ui';

export default function PlayPage() {
  return <div className="container play-page">
    <div className="play-heading">
      <div>
        <Eyebrow>OPTIONAL YEAH GAME RESOURCE</Eyebrow>
        <h1>MONEYVERSE</h1>
        <p>A financial RPG and extra learning resource for the YEAH club.</p>
      </div>
    </div>
    <GameContainer />
    <div className="play-info-grid">
      <section className="info-panel">
        <div className="panel-heading"><Flag size={19} aria-hidden="true" /><h2>The mission</h2></div>
        <p>Start with $5,000. Explore the town, build businesses, and trade simulated investments. You get five actions and up to five minutes of active play each month.</p>
        <p>Play 12 in-game months. Close a month early at the Town Center or let its timer run out. Your score is the change in your net worth from the starting $5,000.</p>
        <div className="play-links"><TextLink to="/how-to-play">Read the game guide</TextLink><TextLink to="/leaderboard">Leaderboard</TextLink></div>
      </section>
      <section className="info-panel controls-panel">
        <div className="panel-heading"><Keyboard size={20} aria-hidden="true" /><h2>Getting around</h2></div>
        <Controls />
      </section>
    </div>
    <div className="development-note"><p>Learn how MONEYVERSE grew out of a student project.</p><Link to="/resources/moneyverse">About MONEYVERSE<ArrowRight size={17} aria-hidden="true" /></Link></div>
  </div>;
}
