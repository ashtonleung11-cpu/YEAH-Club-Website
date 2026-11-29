import { ArrowUpRight, BookOpen, FileText, Gamepad2, Presentation } from 'lucide-react';
import { Link } from 'react-router';
import TownIllustration from '../components/TownIllustration';
import { PageIntro, TextLink } from '../components/ui';
import { topics } from '../content/club';
import { resourceLinks } from '../content/resources';

const resourceIcons = [Gamepad2, Presentation];

export default function ResourcesPage() {
  return <div className="container resources-page">
    <PageIntro label="YEAH Club Resources" title="A little more to explore">Revisit a topic from a club meeting, find a question to talk about, or try your hand at managing money in MONEYVERSE.</PageIntro>
    <nav className="resource-picker" aria-label="Choose a club resource">{resourceLinks.map(({ label, to }, index) => {
      const Icon = resourceIcons[index];
      return <Link key={to} to={to} className="button button-ghost"><Icon size={26} aria-hidden="true" /><span>{label}</span><ArrowUpRight size={20} aria-hidden="true" /></Link>;
    })}</nav>
    <section className="resource-topics"><div className="section-heading"><h2>Questions we explore at YEAH</h2></div><div className="resource-question-grid">{topics.map(({ number, label, question, prompt }) => <article key={number}><span className="badge">{label}</span><h3>{question}</h3><p className="question-prompt">{prompt}</p><TextLink to="/about">Explore our focus</TextLink></article>)}</div></section>
    <section className="resource-materials"><div className="material-heading"><BookOpen size={25} /><div><h2>Club learning materials</h2><p>Find slides, activity notes, and discussion resources here as we make them available.</p></div></div></section>
    <section className="resource-game-section"><div className="section-heading"><h2>Meet MONEYVERSE</h2></div><article className="game-spotlight"><div className="spotlight-preview"><span className="preview-label">MONEYVERSE TOWN</span><TownIllustration showLabels={false} /><div className="preview-bottom"><span>ORIGINAL MONEYVERSE TOWN ART</span><Gamepad2 size={18} /></div></div><div className="spotlight-copy"><h3>MONEYVERSE</h3><p>Run a business, save, or trade simulated investments. See how your choices shape a year in town.</p><div className="resource-actions"><Link to="/play" className="button">Play MONEYVERSE<ArrowUpRight size={18} /></Link><TextLink to="/how-to-play">Game guide</TextLink></div></div></article><div className="resource-project-link"><FileText size={17} /><TextLink to="/resources/moneyverse">About the MONEYVERSE project and credits</TextLink></div></section>
  </div>;
}
