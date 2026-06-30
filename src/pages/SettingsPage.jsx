import { Topbar } from '../components/Topbar';
import { hasGroqKey, GROQ_MODEL } from '../lib/groq';

export default function SettingsPage() {
  const configured = hasGroqKey();

  return (
    <div>
      <Topbar title="Settings" tag="Session config" />
      <div className="page">
        <div className="panel">
          <h3>Groq API key</h3>
          <div className="desc">
            The API key now lives in a <code>.env</code> file at the project root instead of being typed into the
            app, so it's never held in page memory or visible in this UI.
          </div>

          <div className="field">
            <label>Status</label>
            <div style={{ fontSize: 14, fontWeight: 600, color: configured ? 'var(--pass)' : 'var(--fail)' }}>
              {configured ? '✓ Key detected' : '✕ No key detected'}
            </div>
          </div>

          <div className="field">
            <label>Model</label>
            <div style={{ fontSize: 14 }}>{GROQ_MODEL}</div>
          </div>

          {!configured && (
            <div className="api-warn" style={{ marginTop: 6 }}>
              ⚠ Copy <code>.env.example</code> to <code>.env</code>, set <code>VITE_GROQ_API_KEY</code> (and optionally{' '}
              <code>VITE_GROQ_MODEL</code>), then restart the dev server.
            </div>
          )}

          <div style={{ marginTop: 18, fontSize: 13, color: 'var(--slate)', lineHeight: 1.6 }}>
            Get a key from{' '}
            <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" style={{ color: 'var(--pass)', textDecoration: 'underline' }}>
              Groq Console
            </a>
            . Vite only exposes variables prefixed with <code>VITE_</code> to the browser bundle — that means the key
            ships inside your built app, so treat this the same as the old in-memory approach: fine for local/personal
            use, not for handing the built site to other people without a backend proxy in front of Groq.
          </div>
        </div>
      </div>
    </div>
  );
}
