import { BrainCircuit, Globe2, Lightbulb, Users } from 'lucide-react';
import ClubIllustration from '../components/ClubIllustration';
import { Eyebrow, PageIntro, TextLink } from '../components/ui';
import { club, topics } from '../content/club';

const topicIcons = [Globe2, BrainCircuit, Lightbulb];

export default function AboutPage() {
  return <div className="container about-page">
    <PageIntro label="ABOUT MILLER YEI" title={<>Student-led. Curiosity-driven<span className="mint-text">.</span></>}>{club.name} is a student-founded and student-run club at {club.school}, dedicated to making economics accessible, engaging, and relevant.</PageIntro>
    <section className="about-story club-story"><div className="club-about-art"><ClubIllustration /></div><div><Eyebrow>OUR PURPOSE</Eyebrow><h2>Understand the world.<br />Find your own perspective.</h2><p>Economics helps us ask better questions about the world around us. YEI gives us a place to explore those questions through student-led learning, discussion, and real-world examples.</p><p>Our primary focus is macroeconomics. Along the way, we aim to develop critical thinking, financial awareness, leadership, and decision-making skills.</p><TextLink to="/activities">See what we do</TextLink></div></section>
    <section className="section"><div className="section-heading"><div><Eyebrow>OUR FOCUS</Eyebrow><h2>Big ideas, connected.</h2></div><p>From the global economy to the technologies shaping its future.</p></div><div className="purpose-grid">{topics.map(({ title, description }, index) => {
      const Icon = topicIcons[index];
      return <article key={title}><Icon size={27} /><h3>{title}</h3><p>{description}</p></article>;
    })}</div></section>
    <section className="open-welcome-panel"><Users size={36} strokeWidth={1.5} /><div><Eyebrow>EVERYONE IS WELCOME</Eyebrow><h2>Bring your curiosity.<br />Your perspective belongs here.</h2><p>YEI is open to everyone, regardless of prior economics knowledge. Ask a question, share an idea, or simply explore a topic that interests you.</p><TextLink to="/activities">Explore club activities</TextLink></div></section>
  </div>;
}
