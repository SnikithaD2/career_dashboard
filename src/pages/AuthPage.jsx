import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { error, login, signup, setError } = useAuth();
  const [view, setView] = useState('login');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');

  function switchView(v) {
    setView(v);
    setError('');
  }

  return (
    <div id="auth-screen">
      <div className="auth-brand">
        <div className="brand-mark"><span className="dot"></span> SCANLINE / ATS INTELLIGENCE</div>
        <div className="brand-hero">
          <div className="eyebrow">Resume Scoring Engine</div>
          <h1>See your resume the way a tracking system does.</h1>
          <p>Upload once. Scanline extracts every section, then scores formatting, keywords, and relevance the way an applicant tracking system would — with concrete rewrites, not vague advice.</p>
          <div className="scan-doc">
            <div className="scanline"></div>
            <div className="bar med"></div><div className="bar short"></div><div className="bar"></div>
            <div className="bar short"></div><div className="bar med"></div><div className="bar"></div>
          </div>
        </div>
        <div className="brand-foot">PARSE → SCORE → REWRITE</div>
      </div>

      <div className="auth-form-pane">
        <div className="auth-card">
          {error && <div className="auth-error">{error}</div>}

          {view === 'login' ? (
            <div>
              <h2>Welcome back</h2>
              <div className="sub">Log in to run your resume through the scanner.</div>
              <div className="field"><label>Email</label><input type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="you@email.com" /></div>
              <div className="field"><label>Password</label><input type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="••••••••" /></div>
              <button className="btn-primary" onClick={() => login({ email: loginEmail, password: loginPassword })}>Log in</button>
              <div className="auth-switch">No account yet? <button onClick={() => switchView('signup')}>Sign up</button></div>
            </div>
          ) : (
            <div>
              <h2>Create your account</h2>
              <div className="sub">Takes about ten seconds. No card required.</div>
              <div className="field"><label>Name</label><input type="text" value={signupName} onChange={(e) => setSignupName(e.target.value)} placeholder="Jordan Lee" /></div>
              <div className="field"><label>Email</label><input type="email" value={signupEmail} onChange={(e) => setSignupEmail(e.target.value)} placeholder="you@email.com" /></div>
              <div className="field"><label>Password</label><input type="password" value={signupPassword} onChange={(e) => setSignupPassword(e.target.value)} placeholder="At least 6 characters" /></div>
              <button className="btn-primary" onClick={() => signup({ name: signupName, email: signupEmail, password: signupPassword })}>Create account</button>
              <div className="auth-switch">Already have an account? <button onClick={() => switchView('login')}>Log in</button></div>
            </div>
          )}

          <div className="auth-note">Accounts are stored in memory for this session only and reset on refresh. The Groq API key now lives in your project's .env file rather than being entered here.</div>
        </div>
      </div>
    </div>
  );
}
