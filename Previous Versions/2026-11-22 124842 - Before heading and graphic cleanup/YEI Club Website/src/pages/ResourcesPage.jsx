import { ArrowUpRight, BookOpen, FileText, Gamepad2, PenLine, Presentation } from 'lucide-react';
import { Link } from 'react-router';
import TownIllustration from '../components/TownIllustration';
import { Eyebrow, PageIntro, TextLink } from '../components/ui';
import { topics } from '../content/club';
import { resourceLinks } from '../content/resources';

const resourceIcons = [Gamepad2, Presentation];

export default function ResourcesPage() {
  return <div className="container resources-page">
    <PageIntro label="YEI CLUB RESOURCES" title={<>A little more to explore<span className="mint-text">.</span></>}>A home for materials and projects that support our club conversations. Start with a question, revisit a topic, or discover an extra way to learn.</PageIntro>
    <nav className="resource-picker" aria-label="Choose a club resource">{resourceLinks.map(({ label, to }, index) => {
      const Icon = resourceIcons[index];
      return <Link key={to} to={to} className="button button-ghost"><Icon size={26} aria-hidden="true" /><span>{label}</span><ArrowUpRight size={20} aria-hidden="true" /></Link>;
    })}</nav>
    <section className="resource-topics"><div className="section-heading"><div><Eyebrow>FOLLOW YOUR CURIOSITY</Eyebrow><h2>Questions we explore at YEI.</h2></div></div><div className="resource-question-grid">{topics.map(({ number, label, question }) => <article key={number}><span className="badge">{label}</span><h3>{question}</h3><TextLink to="/about">Explore our focus</TextLink></article>)}</div></section>
    <section className="resource-materials"><div className="material-heading"><BookOpen size={25} /><div><h2>Club learning materials</h2><p>A place for student-led presentations, activity notes, and discussion resources.</p></div></div><div className="author-placeholder"><PenLine size={19} /><div><strong>Materials coming soon</strong><p>Presentation slides, activity links, and other club-approved resources will be added here as they become available.</p></div></div></section>
    <section className="resource-game-section"><div className="section-heading"><div><Eyebrow>AN OPTIONAL EXTRA</Eyebrow><h2>Meet MONEYVERSE.</h2></div><p>A game resource alongside YEI's macroeconomics focus and student-led activities.</p></div><article className="game-spotlight"><div className="spotlight-preview"><span className="preview-label"><span />MONEYVERSE TOWN</span><TownIllustration showLabels={false} /><div className="preview-bottom"><span>MONEYVERSE / ORIGINAL TOWN ART</span><Gamepad2 size={18} /></div></div><div className="spotlight-copy"><span className="badge">FINANCIAL RPG</span><h3>Explore a town.<br />Try a new strategy.</h3><p>MONEYVERSE is a browser game where students explore business ownership, simulated investing, and financial decisions.</p><div className="resource-actions"><Link to="/play" className="button">Play MONEYVERSE<ArrowUpRight size={18} /></Link><TextLink to="/how-to-play">Game guide</TextLink></div></div></article><div className="resource-project-link"><FileText size={17} /><TextLink to="/resources/moneyverse">About the MONEYVERSE project & credits</TextLink></div></section>
  </div>;
}
