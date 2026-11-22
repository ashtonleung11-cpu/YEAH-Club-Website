import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Eyebrow, TextLink } from '../components/ui';
import { club, topics } from '../content/club';
import studyTable from '../assets/images/study-table.webp';

const sections = [
  { to: '/about', title: 'About the club', description: 'Who we are and the questions we explore, from inflation to AI.' },
  { to: '/activities', title: 'Club activities', description: 'Student-led talks, Kahoot competitions, and discussions about the world around us.' },
  { to: '/resources', title: 'Club resources', description: 'Presentation slides, discussion topics, and the MONEYVERSE game.' },
];

export default function HomePage() {
  const [selectedTopic, setSelectedTopic] = useState(0);
  const topic = topics[selectedTopic];

  return <>
    <section className="container home-hero">
      <div className="home-intro">
        <Eyebrow>{club.school}</Eyebrow>
        <h1>{club.slogan.lead}<br /><span>{club.slogan.emphasis}</span></h1>
        <p className="hero-description">{club.tagline}. Let’s talk about jobs, AI, and why prices change.</p>
        <div className="hero-actions">
          <Link to="/activities#next-meeting" className="button button-accent">Next club meeting<ArrowRight size={17} aria-hidden="true" /></Link>
          <TextLink to="/about">About YEI</TextLink>
        </div>
      </div>
      <figure className="study-photo">
        <img src={studyTable} alt="An open notebook, pen, and coffee cup on a wooden table" width="1440" height="960" fetchPriority="high" />
        <figcaption><a href="https://unsplash.com/photos/a-cup-of-coffee-and-a-pen-on-a-wooden-table-qFapey8qgtc">Photo by Kelly Sikkema</a></figcaption>
      </figure>
    </section>
    <section className="container question-section" aria-labelledby="question-title">
      <div>
        <h2 id="question-title">Pick a question</h2>
        <fieldset className="question-topics">
          <legend className="sr-only">Choose a discussion topic</legend>
          {topics.map(({ label, shortLabel }, index) => <label className="question-option" key={label}>
            <input
              type="radio"
              className="sr-only"
              name="club-question"
              checked={selectedTopic === index}
              onChange={() => setSelectedTopic(index)}
            />
            <span>{shortLabel}</span>
          </label>)}
        </fieldset>
      </div>
      <div className="question-result" aria-live="polite" aria-atomic="true">
        <h3>{topic.question}</h3>
        <p>{topic.example}</p>
      </div>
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
