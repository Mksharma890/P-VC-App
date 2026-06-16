import React, { useEffect, useRef, useState, useCallback } from 'react';

function Message({ msg, isMine }) {
  const time = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return (
    <div className={`msg-row ${isMine ? 'mine' : 'theirs'}`}>
      {!isMine && <div className="msg-sender">{msg.sender}</div>}
      <div className="msg-bubble">{msg.text}</div>
      <div className="msg-time">{time}</div>
    </div>
  );
}

export default function ChatPanel({ socket, sessionId, myId, messages, onMessages }) {
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = useCallback(() => {
    const text = input.trim();
    if (!text || !sessionId) return;
    socket.emit('send-message', { sessionId, text });
    setInput('');
  }, [input, sessionId, socket]);

  return (
    <div className="chat-panel">
      {/* Header */}
      <div className="chat-header">
        <span className="chat-title">Encrypted chat</span>
        <span className="chat-badge">{messages.length}</span>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-empty">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M4 4h12v10H4z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
              <path d="M7 8h6M7 11h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
            </svg>
            <span>Messages appear here during the session and are deleted when the call ends.</span>
          </div>
        )}
        {messages.map((m) => (
          <Message key={m.id} msg={m} isMine={m.senderId === myId} />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="chat-input-row">
        <input
          className="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
          placeholder="Type a message…"
          maxLength={1000}
        />
        <button className="chat-send" onClick={send} disabled={!input.trim()}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M13.5 8L2.5 3l2.2 5L2.5 13l11-5z" fill="currentColor"/>
          </svg>
        </button>
      </div>

      <style>{`
        .chat-panel {
          width: 300px;
          flex-shrink: 0;
          background: var(--bg-panel);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .chat-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 14px 16px;
          border-bottom: 1px solid var(--border);
        }
        .chat-title {
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.6px;
          color: var(--text-secondary);
          font-family: var(--font-mono);
        }
        .chat-badge {
          background: var(--bg-raised);
          border: 1px solid var(--border);
          border-radius: 20px;
          font-size: 10px;
          color: var(--text-muted);
          padding: 1px 7px;
          font-family: var(--font-mono);
        }
        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: 12px 14px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .chat-empty {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          color: var(--text-muted);
          font-size: 11px;
          font-family: var(--font-mono);
          text-align: center;
          padding: 24px;
          line-height: 1.6;
          margin: auto;
        }
        .msg-row {
          display: flex;
          flex-direction: column;
          gap: 2px;
          max-width: 86%;
          animation: msgIn 150ms ease;
        }
        @keyframes msgIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .msg-row.mine { align-self: flex-end; align-items: flex-end; }
        .msg-row.theirs { align-self: flex-start; align-items: flex-start; }
        .msg-sender {
          font-size: 10px;
          color: var(--text-muted);
          font-family: var(--font-mono);
          padding-left: 2px;
        }
        .msg-bubble {
          background: var(--bg-surface);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 8px 11px;
          font-size: 13px;
          line-height: 1.45;
          word-break: break-word;
        }
        .msg-row.mine .msg-bubble {
          background: var(--accent-dim);
          border-color: var(--border-glow);
          color: var(--text-primary);
        }
        .msg-time {
          font-size: 9px;
          color: var(--text-muted);
          font-family: var(--font-mono);
        }
        .chat-input-row {
          display: flex;
          gap: 8px;
          padding: 12px;
          border-top: 1px solid var(--border);
        }
        .chat-input {
          flex: 1;
          background: var(--bg-surface);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          color: var(--text-primary);
          padding: 9px 11px;
          font-size: 13px;
          transition: border-color var(--transition);
        }
        .chat-input:focus {
          border-color: var(--accent);
          box-shadow: 0 0 0 2px var(--accent-dim);
        }
        .chat-input::placeholder { color: var(--text-muted); }
        .chat-send {
          background: var(--accent);
          color: #000;
          border-radius: var(--radius);
          width: 36px; height: 36px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          transition: opacity var(--transition);
        }
        .chat-send:disabled { opacity: 0.3; cursor: not-allowed; }
        .chat-send:not(:disabled):hover { opacity: 0.85; }
      `}</style>
    </div>
  );
}