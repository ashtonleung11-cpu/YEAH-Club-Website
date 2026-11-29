import { useState } from 'react';
import { Link, Navigate, useNavigate, useOutletContext } from 'react-router';
import { accounts, accountError } from '../content/accounts';
import { PageIntro } from '../components/ui';

export default function AccountPage() {
  const navigate = useNavigate();
  const { data: session, isPending, error } = accounts.useSession();
  const { schedule } = useOutletContext();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function logout() {
    setBusy(true);
    setNotice('');
    try {
      const { error: logoutError } = await accounts.signOut();
      if (logoutError) setNotice(accountError(logoutError, 'Could not log out. Try again.'));
      else navigate('/login', { replace: true });
    } catch {
      setNotice('Could not log out. Try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!isPending && !error && !session?.user) return <Navigate to="/login" replace />;

  return <div className="container account-page">
    <PageIntro label="YEAH Club account" title="Your account">Your YEAH login and email status.</PageIntro>
    <section className="account-panel" aria-label="Account details">
      {isPending ? <p role="status">Loading your account</p> : error ? (
        <p className="account-notice account-error" role="alert">{accountError(error, 'Could not load your account.')}</p>
      ) : <>
        <dl className="account-details">
          <div><dt>Display name</dt><dd>{session.user.name}</dd></div>
          <div><dt>Email address</dt><dd>{session.user.email}</dd></div>
          <div><dt>Email status</dt><dd>{session.user.emailVerified ? 'Verified' : 'Awaiting verification'}</dd></div>
          {schedule.canEdit && <div><dt>Role</dt><dd>Developer</dd></div>}
        </dl>
        {notice && <p className="account-notice account-error" role="alert">{notice}</p>}
        <div className="account-actions">
          {schedule.canEdit && <Link className="button" to="/activities#next-meeting">Manage next meeting</Link>}
          <button type="button" className="button button-ghost" onClick={logout} disabled={busy}>Log out</button>
        </div>
      </>}
    </section>
  </div>;
}
