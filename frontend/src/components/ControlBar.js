import React, { useState } from 'react';

export default function ControlBar({
  sessionId,
  callStatus,
  peerName,
  peerCount,
  onStartCall,
  onEndCall,
}) {
  const [copied, setCopied] = useState(false);

  function copySession() {
    navigator.clipboard.writeText(sessionId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const canCall    = callStatus === 'idle' && peerCount === 2;
  const isInCall   = callStatus === 'connecting' || callStatus === 'connected';

  return (
    <div className="control-bar">
      {/* Left — session info */}
      <div className="control-left">
        <div className="session-info">
          <span className="label">Session</span>
          <span className="session-id mono">{sessionId.slice(0, 8)}…</span>
          <button className="copy-btn" onClick={copySession} title="Copy full session ID">
            {copied ? (
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                <path d="M2 6.5l3 3 6-6" stroke="var(--accent-green)" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            ) : (
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                <rect x="4.5" y="1.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
                <path d="M1.5 5.5v5a1.5 1.5 0 001.5 1.5h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              </svg>
            )}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>

        {/* Peer status */}
        <div className={`peer-status ${peerCount === 2 ? 'connected' : 'waiting'}`}>
          <span className="dot" />
          {peerCount === 2
            ? `${peerName ?? 'Peer'} is in the room`
            : 'Waiting for peer to join…'}
        </div>
      </div>

      {/* Center — call controls */}
      <div className="control-center">
        {!isInCall ? (
          <button
            className="btn-call start"
            onClick={onStartCall}
            disabled={!canCall}
            title={peerCount < 2 ? 'Wait for peer to join first' : 'Start video call'}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M3 4.5A1.5 1.5 0 014.5 3h1.379c.35 0 .662.19.825.496l1.21 2.29a.938.938 0 01-.19 1.1L6.67 7.938a9.61 9.61 0 004.394 4.394l1.052-1.053a.938.938 0 011.1-.19l2.29 1.21c.306.163.496.475.496.825V14.5A1.5 1.5 0 0114.5 16C8.149 16 3 10.851 3 4.5z"
                    fill="currentColor"/>
            </svg>
            {callStatus === 'idle' ? 'Start Call' : 'Connecting…'}
          </button>
        ) : (
          <button className="btn-call end" onClick={onEndCall}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M14.955 11.485a14.13 14.13 0 01-3.955-.557 1.053 1.053 0 00-1.062.26l-1.444 1.445a10.967 10.967 0 01-4.124-4.125l1.444-1.443a1.052 1.052 0 00.26-1.062A14.13 14.13 0 015.517 2H3.042A1.04 1.04 0 002 3.042C2 10.76 8.24 17 15.958 17A1.04 1.04 0 0017 15.958v-2.474a1.04 1.04 0 00-2.045-.999z"
                    fill="currentColor"/>
              <path d="M13 2l3 3m0-3l-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            End Call
          </button>
        )}

        {callStatus === 'connected' && (
          <div className="call-status-badge">
            <span className="dot green" />
            Connected
          </div>
        )}
        {callStatus === 'connecting' && (
          <div className="call-status-badge">
            <span className="dot amber pulse" />
            Connecting…
          </div>
        )}
      </div>

      {/* Right — placeholder for future mute/cam toggles */}
      <div className="control-right">
        <div className="e2e-note">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <rect x="2" y="5" width="8" height="6" rx="1" stroke="currentColor" strokeWidth="1.1"/>
            <path d="M4 5V3.5a2 2 0 014 0V5" stroke="currentColor" strokeWidth="1.1"/>
          </svg>
          Session-encrypted · no storage
        </div>
      </div>

      <style>{`
        .control-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: var(--bg-panel);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: 14px 20px;
          gap: 16px;
          flex-shrink: 0;
        }
        .control-left, .control-right {
          flex: 1;
        }
        .control-right { display: flex; justify-content: flex-end; }
        .control-center {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
        }
        .session-info {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 6px;
        }
        .label {
          font-size: 10px;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.6px;
          font-family: var(--font-mono);
        }
        .session-id {
          font-size: 12px;
          color: var(--text-secondary);
        }
        .copy-btn {
          display: flex; align-items: center; gap: 4px;
          background: var(--bg-surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          font-size: 11px;
          padding: 3px 8px;
          transition: all var(--transition);
        }
        .copy-btn:hover { border-color: var(--accent); color: var(--accent); }
        .peer-status {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          color: var(--text-muted);
          font-family: var(--font-mono);
        }
        .peer-status .dot {
          width: 6px; height: 6px; border-radius: 50%;
          background: var(--text-muted);
        }
        .peer-status.connected { color: var(--accent-green); }
        .peer-status.connected .dot { background: var(--accent-green); }
        /* Call buttons */
        .btn-call {
          display: flex; align-items: center; gap: 8px;
          border-radius: var(--radius);
          padding: 10px 20px;
          font-size: 13px;
          font-weight: 600;
          transition: all var(--transition);
        }
        .btn-call.start {
          background: var(--accent-green);
          color: #000;
        }
        .btn-call.start:disabled {
          opacity: 0.3; cursor: not-allowed;
        }
        .btn-call.start:not(:disabled):hover { opacity: 0.85; }
        .btn-call.end {
          background: var(--accent-red);
          color: #fff;
        }
        .btn-call.end:hover { opacity: 0.85; }
        .call-status-badge {
          display: flex; align-items: center; gap: 6px;
          font-size: 11px;
          color: var(--text-secondary);
          font-family: var(--font-mono);
        }
        .dot.green  { background: var(--accent-green); box-shadow: 0 0 6px var(--accent-green); }
        .dot.amber  { background: var(--accent-amber); }
        .dot.pulse  { animation: pulse 1.2s infinite; }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.3; }
        }
        .e2e-note {
          display: flex; align-items: center; gap: 5px;
          font-size: 10px;
          color: var(--text-muted);
          font-family: var(--font-mono);
          text-align: right;
        }
      `}</style>
    </div>
  );
}