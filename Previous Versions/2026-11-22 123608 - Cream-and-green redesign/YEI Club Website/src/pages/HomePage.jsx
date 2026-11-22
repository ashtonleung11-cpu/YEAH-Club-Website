import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Eyebrow, TextLink } from '../components/ui';
import { club } from '../content/club';
import studyTable from '../assets/images/study-table.webp';

const sections = [
  { to: '/about', title: 'About the club', description: 'Who we are and the questions we explore, from inflation to AI.' },
  { to: '/activities', title: 'Club activities', description: 'Student-led talks, Kahoot competitions, and discussions about the world around us.' },
  { to: '/resources', title: 'Club resources', description: 'Presentation slides, discussion topics, and the MONEYVERSE game.' },
];

export default function HomePage() {
  return <>
    <section className="container home-hero">
      <div className="home-intro">
        <Eyebrow>{club.school}</Eyebrow>
        <h1>{club.slogan.lead}<br /><em>{club.slogan.emphasis}</em></h1>
        <p className="hero-description">{club.tagline}. We talk about how the economy shows up in everyday life, from rising prices to AI.</p>
        <div className="hero-actions">
          <Link to="/activities#next-meeting" className="button">Next club meeting<ArrowRight size={17} aria-hidden="true" /></Link>
          <TextLink to="/about">About YEI</TextLink>
        </div>
      </div>
      <figure className="study-photo">
        <img src={studyTable} alt="An open notebook, pen, and coffee cup on a wooden table" width="1440" height="960" fetchPriority="high" />
        <figcaption><a href="https://unsplash.com/photos/a-cup-of-coffee-and-a-pen-on-a-wooden-table-qFapey8qgtc">Photo by Kelly Sikkema</a></figcaption>
      </figure>
    </section>
    <section className="container home-directory" aria-labelledby="directory-title">
      <div className="home-directory-intro">
        <h2 id="directory-title">Around the club</h2>
        <p>Everyone is welcome. No experience needed.</p>
      </div>
      <ul className="directory-list">
        {sections.map(({ to, title, description }) => <li key={to}>
          <Link to={to}>
            <span><strong>{title}</strong><span className="directory-description">{description}</span></span>
            <ArrowRight size={20} aria-hidden="true" />
          </Link>
        </li>)}
      </ul>
    </section>
  </>;
}
