import { Link } from 'react-router';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

export function Eyebrow({ children, gold = false }) {
  return <p className={`eyebrow ${gold ? 'eyebrow-gold' : ''}`}><span aria-hidden="true" />{children}</p>;
}

export function PlayLink({ children = 'Play Game', className = '' }) {
  return <Link to="/play" className={`button ${className}`}>{children}<ArrowUpRight size={19} /></Link>;
}

export function TextLink({ to, children }) {
  return <Link to={to} className="text-link">{children}<ArrowRight size={17} /></Link>;
}

export function PageIntro({ label, title, children }) {
  return <div className="page-intro"><Eyebrow>{label}</Eyebrow><h1>{title}</h1><p>{children}</p></div>;
}
