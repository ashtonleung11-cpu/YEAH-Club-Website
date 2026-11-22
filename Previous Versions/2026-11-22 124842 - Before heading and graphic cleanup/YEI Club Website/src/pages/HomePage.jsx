import { ArrowRight, ArrowUpRight, BookOpen, Globe2, Lightbulb, MessagesSquare, Users } from 'lucide-react';
import { Link } from 'react-router';
import ClubIllustration from '../components/ClubIllustration';
import { Eyebrow } from '../components/ui';
import { club } from '../content/club';

const previews = [
  { to: '/about', icon: Globe2, title: 'Get to Know YEI', description: 'Our purpose, the economic idea we explore, and a place for every curious perspective.', action: 'About the club', tone: 'mint' },
  { to: '/activities', icon: MessagesSquare, title: 'Ideas come to life', description: 'Student-led presentations, interactive activities, Kahoot competitions, and real world discussions.', action: 'Explore activities', tone: 'blue' },
  { to: '/resources', icon: BookOpen, title: 'Club resources', description: 'Club learning materials and extra resources, including the MONEYVERSE game.', action: 'Browse resources', tone: 'gold' },
];

export default function HomePage() {
  return <>
    <section className="hero container club-hero">
      <div className="hero-copy">
        <Eyebrow>{club.name.toUpperCase()}</Eyebrow>
        <h1>{club.slogan.lead}<br /><span>{club.slogan.emphasis}</span></h1>
        <p className="club-hero-subtitle">{club.tagline}</p>
        <p className="hero-description">{club.description}</p>
        <div className="hero-actions"><Link to="/about" className="button">Meet the Club<ArrowUpRight size={19} /></Link><Link to="/activities" className="button button-ghost"><MessagesSquare size={17} />Explore Activities</Link></div>
        <Link to="/activities#next-meeting" className="text-link next-meeting-link">Next club meeting<ArrowRight size={17} aria-hidden="true" /></Link>
        <p className="coming-note"><span />Everyone is welcome. No experience needed.</p>
      </div>
      <ClubIllustration />
    </section>

    <div className="container"><div className="world-facts club-facts"><div><Users size={21} /><p><strong>Student-run</strong><span>OUR IDEAS. OUR INITIATIVE.</span></p></div><div><Globe2 size={21} /><p><strong>Real-world thinking</strong><span>ECONOMICS IN CONTEXT</span></p></div><div><Lightbulb size={21} /><p><strong>Open to everyone</strong><span>CURIOSITY IS ALL YOU NEED</span></p></div><Link to="/about" className="explore-link">Get to know YEI<ArrowRight size={17} /></Link></div></div>

    <section className="section container home-page-directory">
      <div className="section-heading"><div><Eyebrow>EXPLORE YEI</Eyebrow><h2>Where will curiosity take you?</h2></div><p>Discover the club, see what we do, or explore something new.</p></div>
      <div className="feature-grid">{previews.map(({ to, icon: Icon, title, description, action, tone }) => <Link key={to} to={to} className={`feature-card page-preview-card ${tone}`}><span className="feature-icon"><Icon size={25} strokeWidth={1.6} /></span><h2>{title}</h2><p>{description}</p><span className="page-preview-action">{action}<ArrowRight size={18} /></span></Link>)}</div>
    </section>
  </>;
}
