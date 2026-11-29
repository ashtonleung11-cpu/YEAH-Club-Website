import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { PageIntro } from '../components/ui';
import { accounts } from '../content/accounts';

const endpoint = '/api/moneyverse/leaderboard';
const currency = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', signDisplay: 'exceptZero', trailingZeroDisplay: 'stripIfInteger',
});

export default function LeaderboardPage() {
  const { data: session } = accounts.useSession();
  const viewerId = session?.user?.id ?? null;
  const [board, setBoard] = useState(null);
  const [error, setError] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [notice, setNotice] = useState(null);
  const scores = board?.scores;
  const canRemove = board?.viewerId === viewerId && board.canRemove;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Leaderboard unavailable');
        const data = await response.json();
        if (controller.signal.aborted) return;
        setBoard({ ...data, viewerId });
        setError(false);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    load();
    return () => controller.abort();
  }, [viewerId]);

  async function removePlayer(playerId, name) {
    if (!canRemove || removing) return;
    setRemoving(true);
    setNotice(null);
    try {
      const response = await fetch(endpoint, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId }),
        signal: AbortSignal.timeout(10000),
      });
      if (response.status === 401 || response.status === 403) {
        setNotice({ error: true, text: 'Sign in with the developer account to remove scores.' });
        return;
      }
      if (!response.ok) throw new Error('Could not remove scores');
      const data = await response.json();
      setBoard({ ...data, viewerId });
      setSelectedPlayer(null);
      setNotice({ text: name + ' was removed from the leaderboard.' });
    } catch {
      setNotice({ error: true, text: 'Could not remove the player. Try again.' });
    } finally {
      setRemoving(false);
    }
  }

  return <div className="container leaderboard-page">
    <PageIntro label="MONEYVERSE" title="Leaderboard">Players are ranked by their best net worth gain from a completed run.</PageIntro>
    <section className="leaderboard-panel" aria-label="MONEYVERSE scores">
      {notice && <p className="leaderboard-notice" role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
      {error ? <p role="alert">The leaderboard is temporarily unavailable.</p> : !scores
        ? <p role="status">Loading scores…</p> : scores.length === 0
        ? <p>No scores yet. Finish a run and be the first to post yours.</p>
        : <table className="leaderboard-table">
          <thead><tr><th scope="col">Rank</th><th scope="col">Player</th><th scope="col">Net worth gain</th></tr></thead>
          <tbody>{scores.map(({ rank, name, netWorthGain, playerId }, index) => {
            const confirming = canRemove && playerId === selectedPlayer;
            return <Fragment key={playerId ?? index}>
              <tr>
                <td>{rank}</td>
                <th scope="row">
                  {name}
                  {canRemove && <button
                    type="button" className="button button-small button-ghost leaderboard-remove"
                    aria-label={'Remove ' + name} aria-expanded={confirming} disabled={removing}
                    onClick={() => {
                      setNotice(null);
                      setSelectedPlayer(confirming ? null : playerId);
                    }}
                  >Remove</button>}
                </th>
                <td>{currency.format(netWorthGain / 100)}</td>
              </tr>
              {confirming && <tr className="leaderboard-confirmation"><td colSpan={3}>
                <p>Remove all scores for <strong>{name}</strong>?</p>
                <div className="leaderboard-confirmation-actions">
                  <button type="button" className="button button-small" disabled={removing}
                    onClick={() => removePlayer(playerId, name)}>{removing ? 'Removing…' : 'Confirm removal'}</button>
                  <button type="button" className="button button-small button-ghost" disabled={removing}
                    onClick={() => setSelectedPlayer(null)}>Cancel</button>
                </div>
              </td></tr>}
            </Fragment>;
          })}</tbody>
        </table>}
    </section>
    <div className="leaderboard-entry">
      <p>Sign in before starting a new game. After month 12, choose <strong>Submit score</strong> to post under your YEAH account name.</p>
      <Link className="button" to="/play">Play MONEYVERSE</Link>
    </div>
  </div>;
}
