import TownIllustration from '../components/TownIllustration';
import { PageIntro, TextLink } from '../components/ui';
import { club } from '../content/club';

const goals = [
  { title: 'Make money make sense', description: 'Connect ideas like cash, profit, risk, and net worth to choices players can understand.' },
  { title: 'Learn by trying things', description: 'Try a strategy, see its tradeoffs, and discover why a different approach might work.' },
  { title: 'Start a conversation', description: 'Give students something to play, compare, and discuss together.' },
];

export default function GameProjectPage() {
  return <div className="container page">
    <PageIntro title="About MONEYVERSE">A student game project and an optional resource for the {club.name}.</PageIntro>

    <section className="section project-story">
      <div className="reading-copy">
        <h2>How the game started</h2>
        <p>MONEYVERSE began as a 2D financial RPG for a Nueva School Creative Project and an extra learning resource for YEI.</p>
        <p>Created for middle school students, especially grades 6–8, it brings personal finance and entrepreneurship into an explorable world. Players try strategies, face tradeoffs, and learn from what happens next.</p>
        <TextLink to="/play">Find the game</TextLink>
      </div>
      <figure className="project-art">
        <TownIllustration showLabels={false} />
        <figcaption>Original MONEYVERSE town artwork</figcaption>
      </figure>
    </section>

    <section className="section two-column">
      <h2>What players can learn</h2>
      <ul className="reading-list">
        {goals.map(({ title, description }) => <li key={title}><h3>{title}</h3><p>{description}</p></li>)}
      </ul>
    </section>

    <section className="section two-column">
      <h2>Project milestones</h2>
      <ul className="reading-list">
        <li><h3>Website foundation</h3><p>Club pages, learning resources, and a home for the game.</p></li>
        <li><h3>Playable town</h3><p>Town exploration, financial decisions, and 12 in-game months.</p></li>
        <li><h3>Development journal</h3><p>Author placeholder for updates, milestones, and reflections.</p></li>
      </ul>
    </section>

    <section className="section two-column">
      <h2>Credits &amp; acknowledgments</h2>
      <div className="reading-copy">
        <p>Author placeholder for project reflections, mentor acknowledgments, resource credits, and any required development or AI-use disclosures.</p>
        <p>The Nueva Creative Project’s required written explanation should be prepared separately by the student, in accordance with school submission rules.</p>
        <p className="asset-credit">Icons by <a href="https://lucide.dev/license">Lucide (ISC)</a>. Site fonts include <a href="/fonts/Source-Sans-3-OFL.txt">Source Sans 3</a> and <a href="/fonts/Source-Serif-4-OFL.txt">Source Serif 4</a>.</p>
      </div>
    </section>
  </div>;
}
