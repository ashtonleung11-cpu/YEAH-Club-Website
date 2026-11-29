import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { ArrowLeft, House, Menu, Users, X } from 'lucide-react';
import { club } from '../content/club';
import { accounts } from '../content/accounts';
import { useClubMeeting } from '../content/meeting';
import BackToTop from './BackToTop';
import { MeetingAnnouncement } from './ClubMeeting';

export function Brand({ showMark = true }) {
  return <Link to="/" className="brand" aria-label={`${club.shortName} Club home`}>{showMark && <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>}<span className="club-brand-text"><strong>{club.shortName}<span className="brand-accent"> CLUB</span></strong><small>{club.name.toUpperCase()}</small></span></Link>;
}

const navigation = [['/', 'Home'], ['/about', 'About'], ['/activities', 'Activities'], ['/resources', 'Resources']];
const pages = {
  '/': { title: club.name, description: club.description },
  '/about': { title: 'About the Club', description: 'Meet YEAH: a student-led economics club open to everyone, with no prior economics knowledge needed.' },
  '/activities': { title: 'Activities', description: 'Explore YEAH student-led presentations, interactive activities, Kahoot competitions, and discussions.' },
  '/resources': { title: 'Club Resources', description: 'Explore YEAH learning topics, club presentations, and the MONEYVERSE financial RPG.' },
  '/resources/slideshow': { title: 'Club Slide Show', description: 'Find student presentations from YEAH meetings here. Use the slides to revisit a topic or start a discussion of your own.' },
  '/play': { title: 'Play MONEYVERSE', description: 'Play MONEYVERSE, a browser-based financial RPG and extra learning resource for YEAH.' },
  '/leaderboard': { title: 'MONEYVERSE Leaderboard', description: 'See the highest net worth gains achieved in MONEYVERSE.' },
  '/signup': { title: 'Sign up', description: 'Create a YEAH Club account.' },
  '/login': { title: 'Log in', description: 'Log in to your YEAH Club account.' },
  '/account': { title: 'Your account', description: 'View your YEAH Club account.' },
  '/how-to-play': { title: 'MONEYVERSE Game Guide', description: 'Learn the rules and controls for the MONEYVERSE financial RPG.' },
  '/resources/moneyverse': { title: 'About MONEYVERSE', description: 'Learn about the MONEYVERSE student game project and its connection to YEAH club activities.' },
};

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const firstRender = useRef(true);
  const main = useRef(null);
  const menuButton = useRef(null);
  const isHome = location.pathname === '/';
  const { data: session } = accounts.useSession();
  const schedule = useClubMeeting(session?.user?.id ?? null);
  const accountLinks = session?.user ? [['/account', 'Account']] : [['/login', 'Log in'], ['/signup', 'Sign up']];

  function goBack() {
    // A direct visit has no earlier page in this site's router history.
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/');
  }

  function isCurrent(to) {
    return location.pathname === to
      || (to === '/resources' && (location.pathname.startsWith('/resources/') || ['/play', '/how-to-play', '/leaderboard'].includes(location.pathname)));
  }

  useEffect(() => {
    setMenuOpen(false);
    const page = pages[location.pathname];
    document.title = `${page?.title || 'Page Not Found'} | ${club.shortName} Club`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', page?.description || club.description);
    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      target.focus({ preventScroll: true });
      target.scrollIntoView({ behavior: 'instant' });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (!firstRender.current) main.current?.focus({ preventScroll: true });
    }
    firstRender.current = false;
  }, [location.pathname, location.hash, location.key]);

  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <MeetingAnnouncement schedule={schedule} />
    <header className="site-header">
      <div className="container header-inner">
        <Brand showMark={false} />
        <button ref={menuButton} className="menu-toggle" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
        <nav id="main-navigation" className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation" onKeyDown={event => { if (event.key === 'Escape') { setMenuOpen(false); menuButton.current?.focus(); } }}>
          {[...navigation, ...accountLinks].map(([to, text]) => <Link key={to} to={to} className={isCurrent(to) ? 'active' : undefined} aria-current={isCurrent(to) ? 'location' : undefined}>{text}</Link>)}
        </nav>
        <span className="header-welcome"><Users size={16} />Open to everyone</span>
      </div>
    </header>
    <main id="main-content" ref={main} tabIndex={-1}>
      {!isHome && <div className="container page-wayfinding" aria-label="Page navigation">
        <div className="page-navigation-actions" role="group" aria-label="Page controls">
          <Link to="/" className="icon-navigation-button home-return" aria-label="Back to Home" title="Back to Home"><House size={20} aria-hidden="true" /></Link>
          <button type="button" className="icon-navigation-button previous-page" onClick={goBack} aria-label="Back to previous page" title="Back to previous page"><ArrowLeft size={20} aria-hidden="true" /></button>
        </div>
        <span>{pages[location.pathname]?.title || 'Page not found'}</span>
      </div>}
      <Outlet context={{ schedule }} />
    </main>
    <footer className="site-footer">
      <div className="container footer-main"><div><Brand showMark={false} /><p>{club.slogan.lead}. {club.slogan.emphasis}</p></div><nav aria-label="Footer navigation">{navigation.map(([to, text]) => <Link key={to} to={to}>{text}</Link>)}</nav></div>
      <div className="container footer-bottom"><span>© {new Date().getFullYear()} {club.name}</span><span>{club.school}</span></div>
    </footer>
    <BackToTop />
  </>;
}
