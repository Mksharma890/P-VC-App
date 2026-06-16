/**
 * App.js — PrivaCall Root
 * ────────────────────────
 * State machine:
 *   lobby → session (joined) → call active → session ended → lobby
 *
 * All socket subscriptions live here to keep child components pure.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Lobby      from './components/Lobby';
import VideoPanel from './components/VideoPanel';
import ChatPanel  from './components/ChatPanel';
import ControlBar from './components/ControlBar';
import { useSocket }  from './hooks/useSocket';
import { useWebRTC }  from './hooks/useWebRTC';

export default function App() {
  const socket = useSocket();

  // ── App state ──────────────────────────────────────────────────────────────
  const [screen,       setScreen]       = useState('lobby');   // 'lobby' | 'session'
  const [sessionId,    setSessionId]    = useState(null);
  const [myName,       setMyName]       = useState('');
  const [peerName,     setPeerName]     = useState(null);
  const [peerCount,    setPeerCount]    = useState(0);
  const [messages,     setMessages]     = useState([]);
  const [notification, setNotification] = useState(null);

  // Store socket.id for distinguishing "mine" vs "theirs" in chat
  const [mySocketId, setMySocketId] = useState('');

  // ── WebRTC ─────────────────────────────────────────────────────────────────
  const isSessionActive = screen === 'session';
  const { localStream, remoteStream, callStatus, startCall, endCall } = useWebRTC({
    socket,
    sessionId,
    isActive: isSessionActive,
  });

  // ── Notifications ─────────────────────────────────────────────────────────
  const notify = useCallback((text, type = 'info') => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 3500);
  }, []);

  // ── Join session (from Lobby) ─────────────────────────────────────────────
  function joinSession({ username, sessionId: sid }) {
    setMyName(username);
    setSessionId(sid);
    setMySocketId(socket.id);
    socket.emit('join-session', { sessionId: sid, username });
    setScreen('session');
  }

  // ── End call ──────────────────────────────────────────────────────────────
  const handleEndCall = useCallback(() => {
    endCall();                                          // stop streams / pc
    socket.emit('end-call', { sessionId });            // tell server → destroySession
  }, [endCall, socket, sessionId]);

  // ── Socket listeners ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!isSessionActive) return;

    // Server confirmed we joined
    const onJoined = ({ participantCount, messages: history }) => {
      setPeerCount(participantCount);
      setMessages(history ?? []);
    };

    // Second peer arrived
    const onPeerJoined = ({ username }) => {
      setPeerName(username);
      setPeerCount(2);
      notify(`${username} joined the session`, 'success');
    };

    // Peer left voluntarily or disconnected
    const onPeerLeft = ({ username }) => {
      setPeerName(null);
      setPeerCount((c) => Math.max(c - 1, 0));
      notify(`${username ?? 'Peer'} left the session`, 'warn');
    };

    // Incoming chat message
    const onMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
    };

    // Server wiped the session → clear everything
    const onClearChat = () => {
      setMessages([]);
    };

    // Call / session ended signal from the OTHER peer
    const onSessionEnded = () => {
      endCall();
      setMessages([]);
      notify('Session ended — all messages deleted', 'info');
      // Return to lobby after a beat
      setTimeout(() => {
        setScreen('lobby');
        setSessionId(null);
        setPeerName(null);
        setPeerCount(0);
      }, 2200);
    };

    // Session is full (3rd person trying to join)
    const onFull = () => {
      notify('Session already has 2 participants', 'error');
      setScreen('lobby');
    };

    socket.on('session-joined',        onJoined);
    socket.on('peer-joined',           onPeerJoined);
    socket.on('peer-left',             onPeerLeft);
    socket.on('receive-message',       onMessage);
    socket.on('clear-chat',            onClearChat);
    socket.on('session-ended',         onSessionEnded);
    socket.on('session-full',          onFull);

    return () => {
      socket.off('session-joined',     onJoined);
      socket.off('peer-joined',        onPeerJoined);
      socket.off('peer-left',          onPeerLeft);
      socket.off('receive-message',    onMessage);
      socket.off('clear-chat',         onClearChat);
      socket.off('session-ended',      onSessionEnded);
      socket.off('session-full',       onFull);
    };
  }, [socket, isSessionActive, endCall, notify]);

  // ── Render ─────────────────────────────────────────────────────────────────
  if (screen === 'lobby') {
    return <Lobby onJoin={joinSession} />;
  }

  return (
    <div className="app-shell">
      {/* Top bar */}
      <header className="app-header">
        <div className="header-brand">
          <svg width="16" height="16" viewBox="0 0 28 28" fill="none">
            <circle cx="14" cy="14" r="13" stroke="var(--accent)" strokeWidth="1.5"/>
            <path d="M9 10.5C9 9.12 10.12 8 11.5 8h5C17.88 8 19 9.12 19 10.5v4C19 15.88 17.88 17 16.5 17H15l-3 3v-3h-0.5C10.12 17 9 15.88 9 14.5v-4z"
                  stroke="var(--accent)" strokeWidth="1.2" fill="none" strokeLinejoin="round"/>
          </svg>
          <span>PrivaCall</span>
        </div>
        <div className="header-session">
          <span className="header-you">{myName}</span>
          {peerName && <><span className="header-sep">↔</span><span className="header-peer">{peerName}</span></>}
        </div>
        <div className="header-right" />
      </header>

      {/* Main layout */}
      <main className="app-main">
        <VideoPanel
          localStream={localStream}
          remoteStream={remoteStream}
          localName={myName}
          remoteName={peerName}
        />
        <ChatPanel
          socket={socket}
          sessionId={sessionId}
          myId={mySocketId}
          messages={messages}
          onMessages={setMessages}
        />
      </main>

      {/* Controls */}
      <ControlBar
        sessionId={sessionId}
        callStatus={callStatus}
        peerName={peerName}
        peerCount={peerCount}
        onStartCall={startCall}
        onEndCall={handleEndCall}
      />

      {/* Toast notification */}
      {notification && (
        <div className={`toast toast-${notification.type}`}>
          {notification.text}
        </div>
      )}

      <style>{`
        .app-shell {
          height: 100vh;
          display: flex;
          flex-direction: column;
          padding: 12px;
          gap: 10px;
          background: var(--bg-void);
          background-image: radial-gradient(ellipse 80% 40% at 50% 0%, rgba(88,166,255,0.04) 0%, transparent 70%);
        }
        .app-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 4px;
          height: 36px;
          flex-shrink: 0;
        }
        .header-brand {
          display: flex; align-items: center; gap: 8px;
          font-weight: 600;
          font-size: 14px;
          color: var(--text-primary);
          letter-spacing: -0.2px;
        }
        .header-session {
          display: flex; align-items: center; gap: 8px;
          font-family: var(--font-mono);
          font-size: 12px;
          color: var(--text-secondary);
        }
        .header-you   { color: var(--accent); }
        .header-peer  { color: var(--accent-green); }
        .header-sep   { color: var(--text-muted); }
        .header-right { flex: 0 0 100px; }
        .app-main {
          flex: 1;
          display: flex;
          gap: 10px;
          min-height: 0;
        }
        /* Toast */
        .toast {
          position: fixed;
          bottom: 90px; left: 50%;
          transform: translateX(-50%);
          background: var(--bg-raised);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 10px 18px;
          font-size: 12px;
          font-family: var(--font-mono);
          color: var(--text-primary);
          animation: toastIn 200ms ease;
          z-index: 100;
          box-shadow: 0 4px 20px rgba(0,0,0,0.5);
        }
        .toast-success { border-color: rgba(63,185,80,0.4); color: var(--accent-green); }
        .toast-warn    { border-color: rgba(210,153,34,0.4); color: var(--accent-amber); }
        .toast-error   { border-color: rgba(248,81,73,0.4);  color: var(--accent-red); }
        @keyframes toastIn {
          from { opacity: 0; transform: translateX(-50%) translateY(8px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
      `}</style>
    </div>
  );
}