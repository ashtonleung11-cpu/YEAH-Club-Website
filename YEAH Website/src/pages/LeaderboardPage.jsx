import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { PageIntro } from '../components/ui';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', trailingZeroDisplay: 'stripIfInteger' });

export default function LeaderboardPage() {
  const [scores, setScores] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/moneyverse/leaderboard', { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Leaderboard unavailable');
        const data = await response.json();
        setScores(data.scores);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    load();
    return () => controller.abort();
  }, []);

  return <div className="container leaderboard-page">
    <PageIntro label="MONEYVERSE" title="Leaderboard">Players are ranked by their best final net worth from a completed run.</PageIntro>
    <section className="leaderboard-panel" aria-label="MONEYVERSE scores">
      {error ? <p role="alert">The leaderboard is temporarily unavailable.</p> : scores === null
        ? <p role="status">Loading scores…</p> : scores.length === 0
        ? <p>No scores yet. Finish a run and be the first to post yours.</p>
        : <table className="leaderboard-table">
          <thead><tr><th scope="col">Rank</th><th scope="col">Player</th><th scope="col">Final net worth</th></tr></thead>
          <tbody>{scores.map(({ rank, name, netWorth }, index) =>
            <tr key={index}><td>{rank}</td><th scope="row">{name}</th><td>{currency.format(netWorth / 100)}</td></tr>)}</tbody>
        </table>}
    </section>
    <div className="leaderboard-entry">
      <p>Sign in before starting a new game. After month 12, choose <strong>Submit score</strong> and enter a public display name.</p>
      <Link className="button" to="/play">Play MONEYVERSE</Link>
    </div>
  </div>;
}
