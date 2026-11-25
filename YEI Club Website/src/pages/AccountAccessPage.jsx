import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { accounts, accountError } from '../content/accounts';
import { PageIntro } from '../components/ui';

const verificationReturn = '/login?verified=1';

export default function AccountAccessPage({ signingUp = false }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { data: session } = accounts.useSession();
  const emailField = useRef(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const linkStatus = params.get('error')
    ? { error: true, text: 'This verification link is invalid or expired. Enter your email below to request another one.' }
    : params.get('verified') === '1' ? { text: 'Email verified. You can log in now.' } : null;
  const feedback = notice || linkStatus;

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = fields.get('email').trim();
    const password = fields.get('password');
    setBusy(true);
    setNotice(null);
    try {
      const { error } = signingUp
        ? await accounts.signUp.email({ name: fields.get('name').trim(), email, password, callbackURL: verificationReturn })
        : await accounts.signIn.email({ email, password });
      if (error) {
        setNotice({ error: true, text: accountError(error, signingUp
          ? 'We could not create the account. Check your details and try again.'
          : 'Check your email and password and try again.') });
      } else if (signingUp) {
        form.elements.password.value = '';
        setNotice({ text: 'Check your inbox for a verification link, then come back to log in.' });
      } else {
        navigate('/account', { replace: true });
      }
    } catch {
      setNotice({ error: true, text: 'The account service is temporarily unavailable.' });
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    const field = emailField.current;
    if (!field.reportValidity()) return;
    setBusy(true);
    setNotice(null);
    try {
      const { error } = await accounts.sendVerificationEmail({ email: field.value.trim(), callbackURL: verificationReturn });
      setNotice(error
        ? { error: true, text: accountError(error, 'We could not send a link. Try again shortly.') }
        : { text: 'Check your inbox. If the account is waiting for verification, a fresh link will arrive shortly.' });
    } catch {
      setNotice({ error: true, text: 'The account service is temporarily unavailable.' });
    } finally {
      setBusy(false);
    }
  }

  if (session?.user) return <Navigate to="/account" replace />;

  return <div className="container account-page">
    <PageIntro label="YEAH Club account" title={signingUp ? 'Create your YEAH account' : 'Log in to YEAH'}>
      {signingUp ? 'We will email you a link to verify your address before you log in.' : 'Use the email and password you signed up with.'}
    </PageIntro>
    <form className="account-panel account-form" onSubmit={submit}>
      {signingUp && <label>
        Display name
        <input name="name" type="text" autoComplete="nickname" maxLength={60} required />
      </label>}
      <label>
        Email address
        <input ref={emailField} name="email" type="email" autoComplete="email" maxLength={254} required />
      </label>
      <div className="account-field">
        <label htmlFor="account-password">Password</label>
        <input id="account-password" name="password" type="password" autoComplete={signingUp ? 'new-password' : 'current-password'}
          minLength={signingUp ? 15 : undefined} maxLength={128} aria-describedby={signingUp ? 'password-help' : undefined} required />
        {signingUp && <small id="password-help">Use at least 15 characters.</small>}
      </div>
      {feedback && <p className={feedback.error ? 'account-notice account-error' : 'account-notice'} role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
      <div className="account-actions">
        <button type="submit" className="button" disabled={busy}>{signingUp ? 'Sign up' : 'Log in'}</button>
        <button type="button" className="account-resend" onClick={resend} disabled={busy}>Resend verification email</button>
      </div>
      <p className="account-alternate">
        {signingUp ? 'Already have an account? ' : 'New to YEAH? '}
        <Link to={signingUp ? '/login' : '/signup'}>{signingUp ? 'Log in' : 'Sign up'}</Link>
      </p>
    </form>
  </div>;
}
