import { ArrowUpRight, Check, Code2, Coins, Gamepad2, Lightbulb, PenLine, Users } from 'lucide-react';
import TownIllustration from '../components/TownIllustration';
import { PageIntro, TextLink } from '../components/ui';

export default function GameProjectPage() {
  return <div className="container about-page">
    <PageIntro label="About MONEYVERSE" title="How MONEYVERSE came to life">
      MONEYVERSE is a browser game and an optional resource for anyone who wants to explore personal finance through YEAH.
    </PageIntro>
    <section className="about-story">
      <div className="about-art"><TownIllustration showLabels={false} /><span className="art-caption">A SMALL WORLD FOR BIG IDEAS</span></div>
      <div>
        <h2>Try out a year of money decisions</h2>
        <p>MONEYVERSE began as a 2D game for a Nueva School Creative Project. It gives middle school students a town where they can start a business, save, invest, and see what a surprise bill does to their plans. You can replay the year with a different strategy and compare what happens.</p>
        <TextLink to="/how-to-play">Read the game guide</TextLink>
      </div>
    </section>
    <section className="section">
      <div className="section-heading"><h2>What you can learn in MONEYVERSE</h2></div>
      <div className="purpose-grid">
        <article><Coins size={27} /><h3>See where the money goes</h3><p>Use the monthly report to see how paychecks, bills, and business profits change your cash and net worth.</p></article>
        <article><Lightbulb size={27} /><h3>Test a strategy</h3><p>Start a business early in one run and keep more cash on hand in another. Compare how each plan holds up when a bill arrives.</p></article>
        <article><Users size={27} /><h3>Start a conversation</h3><p>Compare results with another player. Which choice helped most, and what would you try differently next time?</p></article>
      </div>
    </section>
    <section className="project-progress">
      <div>
        <h2>From a website to a playable town</h2>
        <p>The project connects the club website with a game students can play in their browser.</p>
        <TextLink to="/play">Play MONEYVERSE</TextLink>
      </div>
      <div className="progress-list">
        <div className="progress-item current"><span><Check size={18} /></span><div><strong>Website foundation</strong><p>YEAHub brings together club activities, learning resources, and a home for the game.</p></div></div>
        <div className="progress-item"><span><Gamepad2 size={18} /></span><div><strong>Playable game</strong><p>Explore the town and manage your money across 12 in-game months. End-of-month reports show what you earned, what you spent, and how your net worth changed.</p></div></div>
        <div className="author-placeholder"><PenLine size={17} /><div><strong>Development journal</strong><p>The town now includes delivery jobs at Market Square and more detailed stock charts at the Stock Exchange. These give players more ways to earn money and more information when deciding whether to trade.</p></div></div>
      </div>
    </section>
    <section className="section credits-section">
      <div><h2>Credits and acknowledgments</h2></div>
      <div className="credits-placeholder">
        <PenLine size={23} aria-hidden="true" />
        <p>MONEYVERSE is a student project shared through the Youth Economics Advancement Hub at Miller Middle School. Thanks to everyone who tries the game and shares what they learned. AI assistance was used to draft portions of the website copy.</p>
      </div>
    </section>
    <div className="asset-credit">
      <Code2 size={17} aria-hidden="true" />
      <div>
        <p>The MONEYVERSE town illustration is original artwork. The website uses Lucide icons and the DM Sans and Space Grotesk fonts.</p>
        <p>
          <a href="https://lucide.dev/license" target="_blank" rel="noreferrer">Lucide (ISC License)<ArrowUpRight size={12} /></a>
          {' · '}
          <a href="/fonts/DM-Sans-OFL.txt" target="_blank" rel="noreferrer">DM Sans (SIL Open Font License)<ArrowUpRight size={12} /></a>
          {' · '}
          <a href="/fonts/Space-Grotesk-OFL.txt" target="_blank" rel="noreferrer">Space Grotesk (SIL Open Font License)<ArrowUpRight size={12} /></a>
        </p>
      </div>
    </div>
  </div>;
}
