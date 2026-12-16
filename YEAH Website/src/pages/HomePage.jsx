import { ArrowRight, ArrowUpRight, BookOpen, Globe2, Lightbulb, MessagesSquare, Users } from 'lucide-react';
import { Link } from 'react-router';
import ClubIllustration from '../components/ClubIllustration';
import { LaunchGameLink } from '../components/GameContainer';
import TownIllustration from '../components/TownIllustration';
import { Eyebrow } from '../components/ui';
import { club } from '../content/club';

const previews = [
  { to: '/about', icon: Globe2, title: 'Get to Know YEAH', description: 'See why we started the club and the economic questions we explore together.', action: 'About the club', tone: 'mint' },
  { to: '/activities', icon: MessagesSquare, title: 'Ideas come to life', description: 'See how we learn through student presentations, hands-on activities, Kahoot competitions, and group discussions.', action: 'Explore activities', tone: 'blue' },
  { to: '/resources', icon: BookOpen, title: 'Club resources', description: 'Revisit a club topic, explore learning materials, or try the MONEYVERSE game.', action: 'Browse resources', tone: 'gold' },
];

export default function HomePage() {
  return <>
    <section className="hero container club-hero">
      <div className="hero-copy">
        <Eyebrow>{club.name.toUpperCase()}</Eyebrow>
        <h1>{club.slogan.lead}<br /><span>{club.slogan.emphasis}</span></h1>
        <p className="club-hero-subtitle">{club.tagline}</p>
        <p className="hero-description">{club.description}</p>
        <div className="hero-actions"><Link to="/about" className="button">About the club<ArrowUpRight size={19} /></Link><Link to="/activities" className="button button-ghost"><MessagesSquare size={17} />Explore activities</Link></div>
        <Link to="/activities#next-meeting" className="text-link next-meeting-link">Next club meeting<ArrowRight size={17} aria-hidden="true" /></Link>
        <p className="coming-note">Everyone is welcome. No experience needed.</p>
      </div>
      <ClubIllustration />
    </section>

    <div className="container"><div className="world-facts club-facts"><div><Users size={21} /><p><strong>Student-run</strong><span>Students lead presentations and discussions.</span></p></div><div><Globe2 size={21} /><p><strong>Real-world thinking</strong><span>Connect what we learn to the news and everyday decisions.</span></p></div><div><Lightbulb size={21} /><p><strong>Open to everyone</strong><span>Come with a question or listen to the discussion.</span></p></div><Link to="/about" className="explore-link">Get to know YEAH<ArrowRight size={17} /></Link></div></div>

    <section id="moneyverse" className="container final-cta home-moneyverse" aria-labelledby="moneyverse-heading" tabIndex={-1}>
      <div className="home-moneyverse-copy">
        <h2 id="moneyverse-heading">Want to learn how to build your own wealth?</h2>
        <LaunchGameLink>Try MONEYVERSE!</LaunchGameLink>
      </div>
      <div className="home-moneyverse-art" aria-hidden="true"><TownIllustration showLabels={false} /></div>
    </section>

    <section className="section container home-page-directory">
      <div className="section-heading"><h2>Explore YEAH</h2></div>
      <div className="feature-grid">{previews.map(({ to, icon: Icon, title, description, action, tone }) => <Link key={to} to={to} className={`feature-card page-preview-card ${tone}`}><span className="feature-icon"><Icon size={25} strokeWidth={1.6} /></span><h2>{title}</h2><p>{description}</p><span className="page-preview-action">{action}<ArrowRight size={18} /></span></Link>)}</div>
    </section>
  </>;
}
