import { BrainCircuit, Globe2, Lightbulb, Users } from 'lucide-react';
import ClubIllustration from '../components/ClubIllustration';
import { Eyebrow, PageIntro, TextLink } from '../components/ui';
import { club, topics } from '../content/club';

const topicIcons = [Globe2, BrainCircuit, Lightbulb];

export default function AboutPage() {
  return <div className="container about-page">
    <PageIntro label="About YEAH" title="Led by Students">{club.name} ({club.shortName}) is a student founded and student led club at {club.school}. We aim to make economics concepts relevant, accessible, and interesting for everyone.</PageIntro>
    <section className="about-story club-story"><div className="club-about-art"><ClubIllustration /></div><div><h2>Our purpose</h2><p>What causes price increase? What causes economic growth? These issues are explored through class presentations, discussions, and practical illustrations of our daily lives. The areas we cover include Macroeconomics ideas.</p></div></section>
    <section className="section"><div className="section-heading"><h2>Our focus</h2></div><div className="purpose-grid">{topics.map(({ title, description }, index) => {
      const Icon = topicIcons[index];
      return <article key={title}><Icon size={27} /><h3>{title}</h3><p>{description}</p></article>;
    })}</div></section>
    <section className="open-welcome-panel"><Users size={36} strokeWidth={1.5} /><div><Eyebrow>Bring Your Curiosity</Eyebrow><h2>Your Perspective Belongs Here</h2><p>You don’t need to know economics to join us. Ask a question, share an idea, or start by listening.</p><TextLink to="/activities">Explore club activities</TextLink></div></section>
  </div>;
}
