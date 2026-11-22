import { Eyebrow, PageIntro, TextLink } from '../components/ui';
import { activities, topics } from '../content/club';

export default function ActivitiesPage() {
  return <div className="container page">
    <PageIntro title="Club activities">We meet to share ideas, try activities, and talk about how the economy affects our lives.</PageIntro>

    <section className="colored-panel meeting-panel" id="next-meeting" aria-labelledby="next-meeting-title" tabIndex={-1}>
      <div>
        <h2 id="next-meeting-title">Next club meeting</h2>
        <p>Everyone is welcome. No prior economics knowledge is needed.</p>
      </div>
      <div className="meeting-status">
        <strong>Meeting details are pending</strong>
        <p>The meeting time, room, and club contact will appear here once confirmed.</p>
      </div>
    </section>

    <section className="section two-column">
      <h2>What we do</h2>
      <ul className="reading-list">
        {activities.map(({ title, description }) => <li key={title}><h3>{title}</h3><p>{description}</p></li>)}
      </ul>
    </section>

    <section className="discussion-note">
      <Eyebrow>A question to discuss</Eyebrow>
      <h2>{topics[1].question}</h2>
      <p>We bring questions like this to our discussions, along with examples from the news and our own lives.</p>
      <TextLink to="/about">Explore our focus</TextLink>
    </section>

    <section className="section two-column">
      <h2>Economics competitions</h2>
      <div className="reading-copy">
        <p>YEI may also participate in middle-school and high-school-level economics competitions. We’ll share details once participation is confirmed.</p>
        <TextLink to="/resources">Browse club resources</TextLink>
      </div>
    </section>
  </div>;
}
