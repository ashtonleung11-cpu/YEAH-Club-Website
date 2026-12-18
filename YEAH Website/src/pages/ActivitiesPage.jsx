import { BookOpen, GraduationCap, MessagesSquare } from 'lucide-react';
import { PageIntro, TextLink } from '../components/ui';
import { NextMeeting } from '../components/ClubMeeting';
import { MoneyverseBanner } from '../components/GameContainer';
import { activities } from '../content/club';

const activityIcons = [BookOpen, GraduationCap, MessagesSquare];

export default function ActivitiesPage() {
  return <div className="container activities-page">
    <PageIntro label="What We Do at YEAH" title="Learn through questions and discussions">We are taught economics via student presentation, active learning, Kahoot competition, and discussion on current affairs.</PageIntro>
    <section aria-labelledby="activity-types">
      <div className="section-heading"><h2 id="activity-types">Types of club activities</h2></div>
      <div className="activity-page-grid">{activities.map(({ title, description }, index) => {
        const Icon = activityIcons[index];
        return <article key={title} className={`feature-card ${['mint', 'blue', 'gold'][index]}`}><div className="feature-card-top"><span className="feature-icon"><Icon size={25} strokeWidth={1.5} /></span></div><h3>{title}</h3><p>{description}</p></article>;
      })}</div>
    </section>
    <MoneyverseBanner />
    <section className="activity-conversation"><div><h2>Connect your ideas to the world around you</h2><p>The concepts of GDP and inflation are used to understand what is going on in the economy, including price changes and changes in labor.</p><TextLink to="/about">Explore our focus</TextLink></div><div className="activity-question"><MessagesSquare size={30} /><span className="badge">Example question</span><h3>How might AI change the way we work?</h3><p>Share one way you think a job might change, then compare your answer with someone who sees it differently.</p></div></section>
    <NextMeeting />
    <section className="club-resource-note"><BookOpen size={25} /><div><h2>Keep the conversation going</h2><p>Revisit a topic with club materials or practice making money decisions in MONEYVERSE.</p></div><TextLink to="/resources">Browse resources</TextLink></section>
  </div>;
}
