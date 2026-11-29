import { ArrowRight, Flag, Keyboard } from 'lucide-react';
import { Link } from 'react-router';
import GameContainer from '../components/GameContainer';
import Controls from '../components/Controls';
import { Eyebrow, TextLink } from '../components/ui';

export default function PlayPage() {
  return <div className="container play-page">
    <div className="play-heading">
      <div>
        <Eyebrow>YEAH Game Resource</Eyebrow>
        <h1>MONEYVERSE</h1>
        <p>You have $5,000 and a year in town. What will you do first?</p>
      </div>
      <span className="status-badge">Playable now</span>
    </div>
    <GameContainer />
    <div className="play-info-grid">
      <section className="info-panel">
        <div className="panel-heading"><Flag size={19} aria-hidden="true" /><h2>Game mission</h2></div>
        <p>Aim to build your wealth for 12 months in-game. Engage in business activities, saving, or trading of virtual investments.</p>
        <p>You are given five financial moves each month and five minutes of game time. End the month early from the Town Center or play until the timer ends.</p>
        <div className="play-links"><TextLink to="/how-to-play">Read the game guide</TextLink><TextLink to="/leaderboard">Leaderboard</TextLink></div>
      </section>
      <section className="info-panel controls-panel">
        <div className="panel-heading"><Keyboard size={20} aria-hidden="true" /><h2>Keyboard controls</h2></div>
        <Controls />
      </section>
    </div>
    <div className="development-note"><p>Learn how a student project turned into a town you can explore.</p><Link to="/resources/moneyverse">About MONEYVERSE<ArrowRight size={17} aria-hidden="true" /></Link></div>
  </div>;
}
