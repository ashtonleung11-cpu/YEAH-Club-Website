import { ArrowUpRight } from 'lucide-react';
import townPreview from '../assets/images/moneyverse-town.webp';

const gameUrl = import.meta.env.BASE_URL + 'moneyverse/index.html';

export default function GameContainer() {
  return <section className="game-launch" aria-labelledby="game-launch-title">
    <div className="game-launch-copy">
      <h2 id="game-launch-title">Spend a year in town</h2>
      <p>Walk around, talk to your neighbors, and see how your money choices play out.</p>
      <a href={gameUrl} className="button button-accent" target="_blank" rel="noopener">
        Play MONEYVERSE<ArrowUpRight size={18} aria-hidden="true" />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <span className="launch-note" aria-hidden="true">Opens in a new tab</span>
    </div>
    <figure className="town-preview">
      <img src={townPreview} alt="Pixel-art streets, shops, and trees in the MONEYVERSE town" width="1080" height="538" />
      <figcaption>Downtown in MONEYVERSE</figcaption>
    </figure>
  </section>;
}
