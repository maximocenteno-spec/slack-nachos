import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import Icon from '../../common/Icon/Icon';
import { ROUTES } from '../../../routes';
import './loginPage.css';

const EMAIL_KEY = 'slack-nachos.last-sign-in-email';
const SIGNED_OUT_KEY = 'slack-control-panel-v2.profiles.v1.signed-out';
const rememberedEmail = () => {
  try { return localStorage.getItem(EMAIL_KEY) ?? ''; } catch { return ''; }
};

export default function LoginPage() {
  const navigate = useNavigate();
  const [savedEmail] = useState(rememberedEmail);
  const [email, setEmail] = useState(savedEmail);
  const [editingEmail, setEditingEmail] = useState(!savedEmail);
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const codeInput = useRef<HTMLInputElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = 'Sign in · Slack N.A.C.H.O.S.';
    return () => { document.title = 'Slack N.A.C.H.O.S.'; };
  }, []);
  useEffect(() => { if (step === 'code') codeInput.current?.focus(); }, [step]);

  const finishSignIn = (withEmail = false) => {
    try {
      sessionStorage.removeItem(SIGNED_OUT_KEY);
      if (withEmail) localStorage.setItem(EMAIL_KEY, email.trim().toLowerCase());
    } catch { /* The preview still works when browser storage is unavailable. */ }
    void navigate(ROUTES.run, { replace: true });
  };
  const requestCode = (event: FormEvent) => {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    if (!/^[^\s@]+@salesforce\.com$/i.test(address)) {
      setError('Use your @salesforce.com email address.');
      setEditingEmail(true);
      requestAnimationFrame(() => emailInput.current?.focus());
      return;
    }
    setEmail(address); setError(''); setNotice(''); setCode(''); setStep('code');
  };
  const changeEmail = () => {
    setStep('email'); setEditingEmail(true); setError(''); setNotice('');
    requestAnimationFrame(() => emailInput.current?.focus());
  };
  const verifyCode = (event: FormEvent) => {
    event.preventDefault();
    if (code !== '123456') { setError('For this preview, enter 123456.'); codeInput.current?.focus(); return; }
    finishSignIn(true);
  };

  return <main className="login-page slack-inspired" data-theme="ocean">
    <div className="login-background" aria-hidden="true" />
    <div className="login-content">
      <header className="login-brand"><img src="/logo/scp-logo-periwinkle.png" alt="" /><div><h1>Slack N.A.C.H.O.S.</h1><span>Build and present Slack demos.</span></div></header>
      <section className="login-card" aria-label={step === 'email' ? 'Sign in' : undefined} aria-labelledby={step === 'code' ? 'login-title' : undefined}>
        <header className="login-heading">{step === 'code' && <h2 id="login-title">Check your sign-in code</h2>}
          <p>{step === 'code' ? <>Continue with <strong>{email}</strong>.</> : <>Sign in with your <strong>@salesforce.com</strong> account.</>}</p>
        </header>
        {step === 'email' ? <>
          <button className="login-sso" type="button" onClick={() => finishSignIn()}><Icon name="lock" size="sm" /><span>Sign in with <strong>vibeware<span>auth</span></strong></span><Icon name="arrow-right" size="sm" /></button>
          <p className="login-network-note"><Icon name="info" size="sm" />Requires Salesforce VPN or corporate network</p>
          <div className="login-divider"><span>or use an email code</span></div>
          <form onSubmit={requestCode} className="login-form">
            {editingEmail ? <div className="login-field"><label htmlFor="login-email">Work email</label><input ref={emailInput} id="login-email" type="email" name="email" autoComplete="email" placeholder="you@salesforce.com" value={email} required aria-invalid={!!error} aria-describedby={error ? 'login-error' : undefined} onChange={event => { setEmail(event.target.value); setError(''); }} /></div>
              : <p className="login-returning">Continue as <strong>{savedEmail}</strong></p>}
            {error && <p id="login-error" role="alert" className="login-error">{error}</p>}
            <button className="login-primary" type="submit">Email me a sign-in code<Icon name="arrow-right" size="sm" /></button>
            {!editingEmail && <button type="button" className="login-text-action" onClick={changeEmail}>Use a different email</button>}
          </form>
        </> : <form className="login-form" onSubmit={verifyCode}>
          <div className="login-preview-code"><Icon name="info" size="sm" /><span>This is a prototype. No email is sent.<br />Use <strong>123456</strong> to try signing in.</span></div>
          <div className="login-field"><label htmlFor="login-code">6-digit sign-in code</label><input ref={codeInput} id="login-code" className="login-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required value={code} aria-invalid={!!error} aria-describedby={error ? 'login-error' : undefined} onChange={event => { setCode(event.target.value.replace(/\D/g, '')); setError(''); }} /></div>
          {error && <p id="login-error" role="alert" className="login-error">{error}</p>}
          <button type="submit" className="login-primary">Sign in<Icon name="arrow-right" size="sm" /></button>
          <div className="login-code-actions"><button type="button" className="login-text-action" onClick={changeEmail}>Use a different email</button><button type="button" className="login-text-action" onClick={() => { setCode(''); setError(''); setNotice('Preview code refreshed. Use 123456.'); codeInput.current?.focus(); }}>Resend code</button></div>
          {notice && <p className="login-notice" role="status">{notice}</p>}
        </form>}
        <footer className="login-footer"><details><summary>Manage your sign-in</summary><p>Authenticator apps and security keys are managed through vibewareauth. Account settings are simulated in this preview.</p></details></footer>
      </section>
    </div>
  </main>;
}
