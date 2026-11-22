import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';

export function Eyebrow({ children }) {
  return <p className="eyebrow">{children}</p>;
}

export function PlayLink({ children }) {
  return <Link to="/play" className="button">{children}<ArrowRight size={17} aria-hidden="true" /></Link>;
}

export function TextLink({ to, children }) {
  return <Link to={to} className="text-link">{children}<ArrowRight size={17} aria-hidden="true" /></Link>;
}

export function PageIntro({ label, title, children }) {
  return <header className="page-intro">
    {label && <Eyebrow>{label}</Eyebrow>}
    <h1>{title}</h1>
    <p className="intro-description">{children}</p>
  </header>;
}
