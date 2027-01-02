import React, { useRef, useState } from 'react';
import { ArrowRight, Check, Landmark, Lock } from 'lucide-react';
import { DEMO_PASSWORD, USERS } from '../../data/demoUsers.js';
import { authenticateStaff } from '../../services/disputeService.js';
import { useNora } from '../../state/NoraContext.jsx';
import { useWebGLHero } from './useWebGLHero.js';
import noraHorizontalLight from '../../assets/brand/horizontal-light.svg';
import noraWordmarkLight from '../../assets/brand/wordmark-light.svg';
import { PartnerLogo } from '../shared/PartnerLogo.jsx';
import signInBg from '../../assets/sign-in-background.png';
import samAvatar from '../../assets/avatars/sam.jpg';
import priyaAvatar from '../../assets/avatars/priya.jpg';
import davidAvatar from '../../assets/avatars/david.jpg';
import claireAvatar from '../../assets/avatars/claire.jpg';
import { BackButton } from '../shared/BackButton.jsx';

const ROLE_AVATAR_MAP = {
  L1: samAvatar,
  L2: priyaAvatar,
  RULES: davidAvatar,
  BUYER: claireAvatar
};

const DEMO_RESET_CODE = '482916';
const RECOVERY_META = {
  email: ['Step 1 of 3 · Work email', 'Reset your password'],
  code: ['Step 2 of 3 · Verification', 'Enter your code'],
  password: ['Step 3 of 3 · New password', 'Choose a new password'],
  complete: ['', 'Reset preview complete']
};

export function LoginView() {
  const { loginAs, resetWorkspaceData } = useNora();
  const logoClicksRef = useRef({ count: 0, timer: null });
  const [dataResetMsg, setDataResetMsg] = useState(false);

  const handleLogoTripleClick = () => {
    const tracker = logoClicksRef.current;
    if (tracker.timer) clearTimeout(tracker.timer);
    tracker.count += 1;
    if (tracker.count >= 3) {
      tracker.count = 0;
      resetWorkspaceData();
      setDataResetMsg(true);
      setTimeout(() => setDataResetMsg(false), 3000);
      return;
    }
    tracker.timer = setTimeout(() => { tracker.count = 0; }, 1200);
  };
  const canvasRef = useRef(null);
  const dialogRef = useRef(null);
  const submitBtnRef = useRef(null);
  const emailInputRef = useRef(null);

  const [selectedRoleId, setSelectedRoleId] = useState(USERS[0].id);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginStatus, setLoginStatus] = useState('');
  const [ssoStatus, setSsoStatus] = useState('');
  const [authPhase, setAuthPhase] = useState('idle');
  const [leaving, setLeaving] = useState(false);

  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryStep, setRecoveryStep] = useState('email');
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetCodeStatus, setResetCodeStatus] = useState('');
  const [resetPass, setResetPass] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [resetPassStatus, setResetPassStatus] = useState('');

  useWebGLHero(canvasRef, true);

  async function handleSignIn(e) {
    e.preventDefault();
    if (authPhase !== 'idle') return;
    const user = authenticateStaff(email, password);
    if (!user) {
      setPassword('');
      setShowPassword(false);
      setLoginStatus('Invalid credentials. Use Staff quick fill to populate an account.');
      return;
    }
    setLoginStatus('');
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
    setAuthPhase('loading');
    await pause(1000);
    setAuthPhase('success');
    await pause(500);
    setLeaving(true);
    await pause(300);
    loginAs(user.role);
  }

  function handleFillDemo(e) {
    e.preventDefault();
    const user = USERS.find(u => u.id === selectedRoleId);
    if (!user) return;
    setEmail(user.email);
    setPassword(DEMO_PASSWORD);
    setLoginStatus('');
    dialogRef.current?.close();
    submitBtnRef.current?.focus();
  }

  function openPasswordReset() {
    setResetEmail(emailInputRef.current?.validity.valid ? email : '');
    setPassword('');
    setShowPassword(false);
    setRecoveryStep('email');
    setResetCode('');
    setResetCodeStatus('');
    setResetPass('');
    setResetConfirm('');
    setResetPassStatus('');
    setRecoveryOpen(true);
  }

  const [progressText, recoveryTitle] = RECOVERY_META[recoveryStep];

  return (
    <div id="loginView" data-demo-access>
      <main className={`login-shell${leaving ? ' is-leaving' : ''}`}>
        <div className="login-frame">
          <section className="login-panel" aria-label="Staff access">
            <header className="login-brand-row">
              <img
                className="login-brand-logo"
                src={noraHorizontalLight}
                alt="nora."
                onClick={handleLogoTripleClick}
                style={{ cursor: 'pointer' }}
              />
              <span className="login-brand-product" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <span aria-hidden="true" style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.22)' }} />
                <PartnerLogo height={28} variant="dark" />
              </span>
              {dataResetMsg && (
                <span
                  role="status"
                  style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 600, color: '#6EE7B7' }}
                >
                  Data reset
                </span>
              )}
            </header>

            <div className="login-content" data-view={recoveryOpen ? 'recovery' : 'sign-in'}>
              <div className="login-card" id="login-sign-in-card" inert={recoveryOpen ? '' : undefined}>
                <h1 id="login-heading">
                  Sign in to <img className="login-heading-wordmark" src={noraWordmarkLight} alt="nora." />
                </h1>
                <p className="login-intro" id="login-intro">
                  Access the Northbridge Bank workspace to review disputes, draft responses, and approve CRM handbacks.
                </p>

                <button
                  className="login-sso"
                  type="button"
                  onClick={() => setSsoStatus('Bank SSO will connect via your identity provider. Use email sign-in or Staff quick fill.')}
                >
                  <span className="login-sso-icon" aria-hidden="true">
                    <Landmark size={20} strokeWidth={1.7} />
                  </span>
                  <span className="login-sso-copy">
                    <strong>Continue with bank SSO</strong>
                    <span>Use your Northbridge Bank work account</span>
                  </span>
                  <span className="login-sso-arrow" aria-hidden="true">↗</span>
                </button>
                <p className="login-status" id="login-sso-status" role="status">{ssoStatus}</p>

                <div className="login-method-divider">or sign in with email</div>

                <form aria-describedby="login-intro" onSubmit={handleSignIn}>
                  <div className="field">
                    <label htmlFor="login-email">Work email</label>
                    <input
                      ref={emailInputRef}
                      id="login-email"
                      type="email"
                      required
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="name@northbridge.bank"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <div className="login-field-header">
                      <label htmlFor="login-pass">Password</label>
                      <button
                        className="login-link"
                        id="login-forgot-password"
                        type="button"
                        aria-controls="login-reset"
                        onClick={openPasswordReset}
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="login-password">
                      <input
                        id="login-pass"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                      />
                      <button
                        className="login-link login-password-toggle"
                        type="button"
                        aria-controls="login-pass"
                        onClick={() => setShowPassword(s => !s)}
                      >
                        {showPassword ? 'Hide' : 'Show'}
                        <span className="login-sr-only"> password</span>
                      </button>
                    </div>
                  </div>
                  <p className="login-status" id="login-status" role="status">{loginStatus}</p>
                  <button
                    ref={submitBtnRef}
                    type="submit"
                    id="login-submit-btn"
                    disabled={authPhase !== 'idle'}
                    className={`btn btn-primary login-submit${authPhase === 'loading' ? ' is-loading' : authPhase === 'success' ? ' is-success' : ''}`}
                  >
                    <span className="btn-dots" aria-hidden="true"><i /><i /><i /></span>
                    <svg className="btn-svg-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span className="btn-label" role="status">
                      {authPhase === 'loading' ? 'Signing in…' : authPhase === 'success' ? 'Workspace ready' : 'Sign in with email'}
                    </span>
                    <ArrowRight className="login-submit-arrow" size={18} strokeWidth={1.7} aria-hidden="true" />
                  </button>
                </form>

                <details className="login-support">
                  <summary>Need help signing in?</summary>
                  <p>
                    For a forgotten bank SSO password, follow the recovery steps on your bank sign-in page. For locked
                    accounts, workspace access, or role changes, contact the Northbridge Bank IT service desk.
                  </p>
                </details>
              </div>

              <section className="login-recovery" id="login-reset" aria-labelledby="login-reset-heading" hidden={!recoveryOpen} data-step={recoveryStep}>
                <button className="login-link login-recovery-back" type="button" onClick={() => setRecoveryOpen(false)}>
                  <span aria-hidden="true">←</span> Back to sign in
                </button>
                <div className="login-recovery-icon" aria-hidden="true">
                  <Lock size={20} strokeWidth={1.7} />
                </div>
                <p className="login-recovery-progress" id="login-reset-progress" hidden={!progressText}>{progressText}</p>
                <h2 id="login-reset-heading" tabIndex={-1}>{recoveryTitle}</h2>

                {recoveryStep === 'email' && (
                  <form onSubmit={e => { e.preventDefault(); setResetCode(''); setResetCodeStatus(''); setRecoveryStep('code'); }}>
                    <p className="login-recovery-copy">Enter your work email to request a six-digit verification code.</p>
                    <div className="field">
                      <label htmlFor="login-reset-email">Work email</label>
                      <input
                        id="login-reset-email"
                        type="email"
                        required
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        placeholder="name@northbridge.bank"
                        value={resetEmail}
                        onChange={e => setResetEmail(e.target.value)}
                      />
                    </div>
                    <button className="btn btn-primary login-submit" type="submit">Request verification code</button>
                  </form>
                )}

                {recoveryStep === 'code' && (
                  <form onSubmit={e => {
                    e.preventDefault();
                    if (resetCode !== DEMO_RESET_CODE) {
                      setResetCodeStatus('That code doesn’t match. Check the six digits and try again.');
                      return;
                    }
                    setResetCodeStatus('');
                    setRecoveryStep('password');
                  }}>
                    <p className="login-recovery-copy">Enter the six-digit code for <strong id="login-reset-address">{resetEmail}</strong>.</p>
                    <div className="login-recovery-note" id="login-demo-reset-note">
                      <span>Verification code <strong id="login-demo-reset-code">{DEMO_RESET_CODE}</strong></span>
                      <span>No email was sent.</span>
                    </div>
                    <div className="field">
                      <label htmlFor="login-reset-code">Verification code</label>
                      <input
                        className="login-code-input"
                        id="login-reset-code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        placeholder="······"
                        required
                        value={resetCode}
                        onChange={e => { setResetCode(e.target.value); setResetCodeStatus(''); }}
                      />
                    </div>
                    <p className="login-status" id="login-reset-code-status" role="status">{resetCodeStatus}</p>
                    <button className="btn btn-primary login-submit" type="submit">Verify code</button>
                    <div className="login-recovery-actions">
                      <button className="login-link" type="button" onClick={() => setRecoveryStep('email')}>Change email</button>
                      <button className="login-link" type="button" onClick={() => { setResetCode(''); setResetCodeStatus('Use the verification code shown above.'); }}>Request another code</button>
                    </div>
                  </form>
                )}

                {recoveryStep === 'password' && (
                  <form onSubmit={e => {
                    e.preventDefault();
                    if (resetPass !== resetConfirm) {
                      setResetPassStatus('The passwords don’t match.');
                      return;
                    }
                    setResetPassStatus('');
                    setRecoveryStep('complete');
                  }}>
                    <p className="login-recovery-copy">Enter a new password, then confirm it below.</p>
                    <div className="field">
                      <label htmlFor="login-reset-password">New password</label>
                      <input id="login-reset-password" type="password" required autoComplete="new-password" value={resetPass} onChange={e => { setResetPass(e.target.value); setResetPassStatus(''); }} />
                    </div>
                    <div className="field">
                      <label htmlFor="login-reset-confirm">Confirm new password</label>
                      <input id="login-reset-confirm" type="password" required autoComplete="new-password" value={resetConfirm} onChange={e => { setResetConfirm(e.target.value); setResetPassStatus(''); }} />
                    </div>
                    <p className="login-status" id="login-reset-password-status" role="status">{resetPassStatus}</p>
                    <button className="btn btn-primary login-submit" type="submit">Reset password</button>
                  </form>
                )}

                {recoveryStep === 'complete' && (
                  <div>
                    <p className="login-recovery-copy">You’ve completed the recovery preview. Your account password has not changed.</p>
                    <button className="btn btn-primary login-submit" type="button" onClick={() => setRecoveryOpen(false)}>Return to sign in</button>
                  </div>
                )}
              </section>
            </div>

            <footer className="login-footer">
              <span>Northbridge Bank</span>
              <button className="login-link login-demo-link" type="button" onClick={() => dialogRef.current?.showModal()}>
                Staff quick fill
              </button>
            </footer>
          </section>

          <section className="login-hero" aria-labelledby="login-hero-heading">
            <div className="login-hero-photo" aria-hidden="true">
              <img src={signInBg} alt="" className="login-hero-bg-img" />
              <canvas ref={canvasRef} id="nora-webgl-hero" className="login-webgl-canvas" />
            </div>
            <div className="login-hero-inner">
              <h2 id="login-hero-heading">From dispute intake to resolution</h2>
              <p>Every dispute stays traceable—from policy routing and AI review to CRM delivery.</p>
              <dl className="login-workflow">
                <div>
                  <dt>Policy routing</dt>
                  <dd>Trace the exact rule that matched and why the case entered your queue.</dd>
                </div>
                <div>
                  <dt>AI-assisted review</dt>
                  <dd>Verify Nora’s facts and sentiment, then refine the draft before sign-off.</dd>
                </div>
                <div>
                  <dt>CRM handback</dt>
                  <dd>Approve the final reply and track delivery by CRM reference.</dd>
                </div>
              </dl>
            </div>
          </section>
        </div>

        <dialog
          ref={dialogRef}
          className="login-dialog"
          id="login-demo"
          aria-labelledby="login-demo-heading"
          style={{
            padding: 0,
            width: 'min(440px, calc(100vw - 32px))',
            borderRadius: 16,
            border: '1px solid #CBD5E1',
            background: '#FFFFFF',
            boxShadow: '0 24px 60px -16px rgba(1, 20, 63, 0.28)',
            overflow: 'hidden',
            fontFamily: "var(--font-body, 'Inter', system-ui, -apple-system, sans-serif)"
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, padding: '18px 22px', borderBottom: '1px solid #E2E8F0' }}>
            <div>
              <h2 id="login-demo-heading" style={{ margin: 0, fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em', color: '#01143F' }}>
                Staff quick fill
              </h2>
              <p style={{ margin: '3px 0 0', fontSize: 13, color: '#475569' }}>
                Choose an internal staff account to populate sign-in credentials.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => dialogRef.current?.close()}
              style={{
                width: 30,
                height: 30,
                border: '1px solid #E2E8F0',
                borderRadius: 'var(--radius-control, 9px)',
                background: '#FFFFFF',
                color: '#475569',
                fontSize: 16,
                lineHeight: 1,
                cursor: 'pointer',
                flexShrink: 0
              }}
            >
              ×
            </button>
          </div>

          <form onSubmit={handleFillDemo} style={{ margin: 0 }}>
            <fieldset id="login-role-picker" style={{ border: 0, margin: 0, padding: '12px 16px' }}>
              <legend style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>
                Staff role
              </legend>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {USERS.map(user => {
                  const active = selectedRoleId === user.id;
                  const avatar = ROLE_AVATAR_MAP[user.role] || ROLE_AVATAR_MAP[user.id];
                  return (
                    <label
                      key={user.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: '11px 12px',
                        borderRadius: 'var(--radius-control, 9px)',
                        border: active ? '1.5px solid #01143F' : '1px solid #E2E8F0',
                        background: active ? '#F4F7FC' : '#FFFFFF',
                        cursor: 'pointer',
                        transition: 'border-color 140ms ease, background 140ms ease'
                      }}
                    >
                      <input
                        type="radio"
                        name="login-role"
                        value={user.id}
                        checked={active}
                        onChange={() => setSelectedRoleId(user.id)}
                        style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
                      />
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        {avatar ? (
                          <img
                            src={avatar}
                            alt={user.name}
                            style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '1px solid #CBD5E1' }}
                          />
                        ) : (
                          <span
                            style={{
                              width: 38,
                              height: 38,
                              borderRadius: '50%',
                              background: '#01143F',
                              color: '#FFFFFF',
                              fontSize: 13,
                              fontWeight: 700,
                              display: 'grid',
                              placeItems: 'center',
                              flexShrink: 0
                            }}
                          >
                            {user.name.split(' ').map(s => s[0]).join('').slice(0, 2)}
                          </span>
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <strong style={{ fontSize: 13.5, fontWeight: 600, color: '#01143F' }}>{user.name}</strong>
                            <span style={{ fontSize: 11.5, fontWeight: 600, color: '#475569' }}>· {user.shortRole}</span>
                          </div>
                          <div style={{ fontSize: 12, color: '#64748B', marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {user.email}
                          </div>
                        </div>
                      </div>

                      <span
                        aria-hidden="true"
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          border: active ? '0' : '1.5px solid #94A3B8',
                          background: active ? '#01143F' : '#FFFFFF',
                          color: '#FFFFFF',
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0
                        }}
                      >
                        {active && <Check size={12} strokeWidth={2.6} />}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '14px 20px',
                borderTop: '1px solid #E2E8F0',
                background: '#F8FAFC'
              }}
            >
              <BackButton label="Back to sign in" onClick={() => dialogRef.current?.close()} />
              <button
                type="submit"
                id="login-demo-submit"
                style={{
                  height: 36,
                  padding: '0 16px',
                  border: 0,
                  borderRadius: 'var(--radius-control, 9px)',
                  background: '#01143F',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                Use credentials
              </button>
            </div>
          </form>
        </dialog>
      </main>
    </div>
  );
}
