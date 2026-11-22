import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { PageIntro, TextLink } from '../components/ui';
import { topics } from '../content/club';
import { resourceLinks } from '../content/resources';

export default function ResourcesPage() {
  return <div className="container page">
    <PageIntro title="Club resources">Revisit a presentation, find a question to discuss, or try our financial game.</PageIntro>

    <nav aria-label="Choose a club resource">
      <ul className="directory-list resources-list">
        {resourceLinks.map(({ label, to, description }) => <li key={to}>
          <Link to={to}>
            <span><strong>{label}</strong><span className="directory-description">{description}</span></span>
            <ArrowRight size={20} aria-hidden="true" />
          </Link>
        </li>)}
      </ul>
    </nav>

    <section className="section two-column">
      <h2>Questions we explore</h2>
      <div>
        <ul className="reading-list">
          {topics.map(({ label, question }) => <li key={label}><h3>{question}</h3><p className="topic-label">{label}</p></li>)}
        </ul>
        <TextLink to="/about">Read about our focus</TextLink>
      </div>
    </section>

    <section className="section two-column">
      <h2>Learning materials</h2>
      <div className="reading-copy">
        <p>Presentation slides, activity notes, and other club-approved resources will be added as they become available.</p>
        <TextLink to="/resources/slideshow">Club slide show</TextLink>
      </div>
    </section>
  </div>;
}
