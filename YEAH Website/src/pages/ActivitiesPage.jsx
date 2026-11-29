import { BookOpen, GraduationCap, MessagesSquare, Trophy } from 'lucide-react';
import { Eyebrow, PageIntro, TextLink } from '../components/ui';
import { NextMeeting } from '../components/ClubMeeting';
import { activities } from '../content/club';

const activityIcons = [BookOpen, GraduationCap, MessagesSquare];

export default function ActivitiesPage() {
  return <div className="container activities-page">
    <PageIntro label="WHAT WE DO AT YEAH" title="Learn through questions and discussion">Student-led presentations, interactive activities, Kahoot competitions, discussions, and real-world examples bring economics to life.</PageIntro>
    <section className="activity-page-grid" aria-label="Club activities">{activities.map(({ title, description }, index) => {
      const Icon = activityIcons[index];
      return <article key={title} className={`feature-card ${['mint', 'blue', 'gold'][index]}`}><div className="feature-card-top"><span className="feature-icon"><Icon size={25} strokeWidth={1.5} /></span></div><h2>{title}</h2><p>{description}</p></article>;
    })}</section>
    <section className="activity-conversation"><div><Eyebrow>REAL QUESTIONS AND DIFFERENT PERSPECTIVES</Eyebrow><h2>Connect the ideas<br />to the world around you</h2><p>From GDP and inflation to the ways AI may change industries and employment, our discussions connect economic concepts with real life.</p><TextLink to="/about">Explore our focus</TextLink></div><div className="activity-question"><MessagesSquare size={30} /><span className="badge">A QUESTION TO EXPLORE</span><h3>How might AI change the way we work</h3><p>Bring your perspective. Listen to another. See where the conversation goes.</p></div></section>
    <div className="competition-note"><Trophy size={26} /><div><Eyebrow gold>LOOKING AHEAD</Eyebrow><h3>Ideas worth taking further</h3><p>YEAH may also participate in middle-school and high-school-level economics competitions. Participation and details will be shared when confirmed.</p></div></div>
    <NextMeeting />
    <section className="club-resource-note"><BookOpen size={25} /><div><h2>Keep the conversation going</h2><p>Explore learning materials and optional projects on our resources page.</p></div><TextLink to="/resources">Browse resources</TextLink></section>
  </div>;
}
