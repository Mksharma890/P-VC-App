import React, { useState } from 'react';

export default function Lobby({ onJoin }) {
  const [username,  setUsername]  = useState('');
  const [sessionId, setSessionId] = useState('');
  const [mode,      setMode]      = useState('create'); // 'create' | 'join'
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');

  async function handleCreate() {
    if (!username.trim()) { setError('Enter your name first'); return; }
    setLoading(true);
    setError('');
    try {
      const res  = await fetch('/new-session');
      const data = await res.json();
      onJoin({ username: username.trim(), sessionId: data.sessionId });
    } catch {
      setError('Could not reach server. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }

  function handleJoin() {
    if (!username.trim())  { setError('Enter your name first');      return; }
    if (!sessionId.trim()) { setError('Enter a session ID to join'); return; }
    setError('');
    onJoin({ username: username.trim(), sessionId: sessionId.trim() });
  }

  return (
    <div className="lobby">
      <div className="lobby-card">
        {/* Wordmark */}
        <div className="lobby-brand">
          <div className="brand-icon">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <circle cx="14" cy="14" r="13" stroke="var(--accent)" strokeWidth="1.5" />
              <path d="M9 10.5C9 9.12 10.12 8 11.5 8h5C17.88 8 19 9.12 19 10.5v4C19 15.88 17.88 17 16.5 17H15l-3 3v-3h-0.5C10.12 17 9 15.88 9 14.5v-4z"
                    stroke="var(--accent)" strokeWidth="1.2" fill="none" strokeLinejoin="round"/>
              <circle cx="11.5" cy="12.5" r="0.8" fill="var(--accent)"/>
              <circle cx="14"   cy="12.5" r="0.8" fill="var(--accent)"/>
              <circle cx="16.5" cy="12.5" r="0.8" fill="var(--accent)"/>
            </svg>
          </div>
          <h1>PrivaCall</h1>
          <p className="lobby-tagline">End-to-end ephemeral communication</p>
        </div>

        {/* Privacy badge */}
        <div className="privacy-badge">
          <span className="dot green" />
          No storage · No logs · Messages vanish on disconnect
        </div>

        {/* Name input */}
        <div className="field-group">
          <label>Your display name</label>
          <input
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder="e.g. Alice"
            onKeyDown={e => e.key === 'Enter' && (mode === 'create' ? handleCreate() : handleJoin())}
          />
        </div>

        {/* Mode tabs */}
        <div className="mode-tabs">
          <button
            className={`tab ${mode === 'create' ? 'active' : ''}`}
            onClick={() => { setMode('create'); setError(''); }}
          >New session</button>
          <button
            className={`tab ${mode === 'join' ? 'active' : ''}`}
            onClick={() => { setMode('join'); setError(''); }}
          >Join session</button>
        </div>

        {/* Join input */}
        {mode === 'join' && (
          <div className="field-group">
            <label>Session ID</label>
            <input
              value={sessionId}
              onChange={e => setSessionId(e.target.value)}
              placeholder="Paste session ID here…"
              className="mono"
              onKeyDown={e => e.key === 'Enter' && handleJoin()}
            />
          </div>
        )}

        {error && <p className="error-msg">{error}</p>}

        <button
          className="btn-primary"
          onClick={mode === 'create' ? handleCreate : handleJoin}
          disabled={loading}
        >
          {loading ? 'Creating…' : mode === 'create' ? '→ Create private session' : '→ Join session'}
        </button>
      </div>

      <style>{`
        .lobby {
          height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-void);
          background-image:
            radial-gradient(ellipse 60% 50% at 50% 0%, rgba(88,166,255,0.06) 0%, transparent 70%),
            linear-gradient(180deg, var(--bg-void) 0%, var(--bg-panel) 100%);
        }
        .lobby-card {
          width: 400px;
          background: var(--bg-panel);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: 36px 32px;
          display: flex;
          flex-direction: column;
          gap: 20px;
          box-shadow: 0 0 40px rgba(0,0,0,0.6), 0 0 80px rgba(88,166,255,0.04);
        }
        .lobby-brand {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding-bottom: 4px;
        }
        .brand-icon {
          width: 52px; height: 52px;
          background: var(--accent-dim);
          border: 1px solid var(--border-glow);
          border-radius: 14px;
          display: flex; align-items: center; justify-content: center;
          margin-bottom: 4px;
        }
        .lobby-brand h1 {
          font-size: 22px;
          font-weight: 600;
          letter-spacing: -0.3px;
          color: var(--text-primary);
        }
        .lobby-tagline {
          font-size: 12px;
          color: var(--text-muted);
          letter-spacing: 0.4px;
          font-family: var(--font-mono);
        }
        .privacy-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 11px;
          color: var(--text-secondary);
          font-family: var(--font-mono);
          background: rgba(63,185,80,0.07);
          border: 1px solid rgba(63,185,80,0.2);
          border-radius: var(--radius);
          padding: 8px 12px;
        }
        .dot {
          width: 6px; height: 6px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .dot.green { background: var(--accent-green); box-shadow: 0 0 6px var(--accent-green); }
        .field-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .field-group label {
          font-size: 11px;
          font-weight: 500;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.6px;
        }
        .field-group input {
          background: var(--bg-surface);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          color: var(--text-primary);
          padding: 10px 12px;
          font-size: 14px;
          transition: border-color var(--transition);
        }
        .field-group input:focus {
          border-color: var(--accent);
          box-shadow: 0 0 0 3px var(--accent-dim);
        }
        .field-group input::placeholder { color: var(--text-muted); }
        .mode-tabs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: var(--bg-surface);
          border-radius: var(--radius);
          padding: 3px;
          gap: 3px;
        }
        .tab {
          background: transparent;
          color: var(--text-secondary);
          border-radius: 6px;
          padding: 8px;
          font-size: 13px;
          font-weight: 500;
          transition: all var(--transition);
        }
        .tab.active {
          background: var(--bg-raised);
          color: var(--text-primary);
        }
        .tab:hover:not(.active) { color: var(--text-primary); }
        .btn-primary {
          background: var(--accent);
          color: #000;
          font-size: 13px;
          font-weight: 600;
          border-radius: var(--radius);
          padding: 12px;
          transition: all var(--transition);
          letter-spacing: 0.2px;
        }
        .btn-primary:hover:not(:disabled) { opacity: 0.88; transform: translateY(-1px); }
        .btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }
        .error-msg {
          font-size: 12px;
          color: var(--accent-red);
          font-family: var(--font-mono);
        }
      `}</style>
    </div>
  );
}