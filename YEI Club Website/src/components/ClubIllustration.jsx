import { Globe2, Lightbulb, MessagesSquare, TrendingUp, Users } from 'lucide-react';
import { club } from '../content/club';

// Original graphic for the club. It represents discussion topics, not economic data.
export default function ClubIllustration() {
  return <div className="club-illustration" role="img" aria-label={`${club.shortName} club graphic connecting economics, new ideas, and student discussion`}>
    <div className="club-orbit" />
    <div className="club-poster">
      <div className="poster-top"><span>MILLER MIDDLE SCHOOL</span><Globe2 size={19} /></div>
      <span className="poster-monogram">{club.shortName}<span>✦</span></span>
      <span className="poster-name">YOUTH ECONOMICS<br />ADVANCEMENT HUB</span>
      <div className="poster-chart"><span /><span /><span /><span /><span /><span /><TrendingUp size={35} /></div>
      <div className="poster-bottom"><span>BIG QUESTIONS<br />SHARED DISCOVERIES</span><Users size={27} strokeWidth={1.4} /></div>
    </div>
    <div className="club-callouts">
      <div className="club-float club-float-discuss"><MessagesSquare size={19} /><span>Your ideas belong here</span></div>
      <div className="club-float club-float-ideas"><Lightbulb size={18} /><span>A new perspective</span></div>
    </div>
    <span className="club-art-note">FOUNDED AND RUN BY STUDENTS</span>
  </div>;
}
