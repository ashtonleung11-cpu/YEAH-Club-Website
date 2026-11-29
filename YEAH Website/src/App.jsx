import { Route, Routes } from 'react-router';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import PlayPage from './pages/PlayPage';
import HowToPlayPage from './pages/HowToPlayPage';
import LeaderboardPage from './pages/LeaderboardPage';
import AboutPage from './pages/AboutPage';
import ActivitiesPage from './pages/ActivitiesPage';
import ResourcesPage from './pages/ResourcesPage';
import GameProjectPage from './pages/GameProjectPage';
import SlideshowPage from './pages/SlideshowPage';
import AccountAccessPage from './pages/AccountAccessPage';
import AccountPage from './pages/AccountPage';
import { PageIntro, TextLink } from './components/ui';

export default function App() {
  return <Routes><Route element={<Layout />}>
    <Route index element={<HomePage />} />
    <Route path="play" element={<PlayPage />} />
    <Route path="how-to-play" element={<HowToPlayPage />} />
    <Route path="leaderboard" element={<LeaderboardPage />} />
    <Route path="about" element={<AboutPage />} />
    <Route path="activities" element={<ActivitiesPage />} />
    <Route path="resources" element={<ResourcesPage />} />
    <Route path="resources/moneyverse" element={<GameProjectPage />} />
    <Route path="resources/slideshow" element={<SlideshowPage />} />
    <Route path="signup" element={<AccountAccessPage key="signup" signingUp />} />
    <Route path="login" element={<AccountAccessPage key="login" />} />
    <Route path="account" element={<AccountPage />} />
    <Route path="*" element={<div className="container not-found"><PageIntro label="404 Page not found" title="Find your way back to YEAH">This page doesn't exist. Head to the club homepage to keep exploring.</PageIntro><TextLink to="/">Back to home</TextLink></div>} />
  </Route></Routes>;
}
