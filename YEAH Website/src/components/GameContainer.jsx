import { ArrowUpRight, Gamepad2, Monitor } from 'lucide-react';
import TownIllustration from './TownIllustration';

const gameUrl = import.meta.env.BASE_URL + 'moneyverse/index.html';

export function LaunchGameLink({ children = 'Play MONEYVERSE' }) {
  return <a href={gameUrl} className="button" target="_blank" rel="noopener">
    {children}<ArrowUpRight size={19} aria-hidden="true" />
    <span className="sr-only"> (opens in a new tab)</span>
  </a>;
}

export function MoneyverseBanner({ className = '' }) {
  return <section id="moneyverse" className={`${className} final-cta home-moneyverse`.trim()} aria-labelledby="moneyverse-heading" tabIndex={-1}>
    <div className="home-moneyverse-copy">
      <h2 id="moneyverse-heading">Want to learn how to build your own wealth?</h2>
      <LaunchGameLink>Try MONEYVERSE!</LaunchGameLink>
    </div>
    <div className="home-moneyverse-art" aria-hidden="true"><TownIllustration showLabels={false} /></div>
  </section>;
}

export default function GameContainer() {
  return <section className="game-container" aria-label="Play MONEYVERSE">
    <div className="game-stage">
      <div className="game-art" aria-hidden="true"><TownIllustration showLabels={false} /></div>
      <div className="game-placeholder">
        <span className="placeholder-icon"><Gamepad2 size={28} aria-hidden="true" /></span>
        <h2>Manage a year in MONEYVERSE</h2>
        <p>Explore the town and see how your money choices play out.</p>
        <LaunchGameLink />
      </div>
    </div>
    <div className="game-toolbar"><span><Monitor size={15} aria-hidden="true" /> Keyboard and touch controls</span></div>
  </section>;
}
