import { PageIntro, TextLink } from '../components/ui';
import { club, topics } from '../content/club';

export default function AboutPage() {
  return <div className="container page">
    <PageIntro label={club.school} title="About the club">{club.name} is a student-founded and student-run club at {club.school}. We make economics accessible to anyone who’s interested.</PageIntro>

    <section className="section two-column">
      <h2>Why we started</h2>
      <div className="reading-copy">
        <p>Economics helps us ask better questions about the world around us. YEI gives us a place to explore those questions through student-led learning, discussion, and real-world examples.</p>
        <p>Our primary focus is macroeconomics. Along the way, we aim to develop critical thinking, financial awareness, leadership, and decision-making skills.</p>
      </div>
    </section>

    <section className="section two-column">
      <h2>What we explore</h2>
      <ul className="reading-list">
        {topics.map(({ label, description }) => <li key={label}><h3>{label}</h3><p>{description}</p></li>)}
      </ul>
    </section>

    <section className="colored-panel">
      <h2>Everyone is welcome</h2>
      <p>Ask a question, share an idea, or listen in on a topic that interests you. No prior economics knowledge is needed.</p>
      <TextLink to="/activities#next-meeting">Find the next club meeting</TextLink>
    </section>
  </div>;
}
