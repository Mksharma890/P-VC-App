/**
 * PrivaCall — Ephemeral 1-to-1 Communication Server
 * ─────────────────────────────────────────────────
 * • Express HTTP server + Socket.IO for real-time events
 * • WebRTC signaling (offer / answer / ICE candidates)
 * • In-memory session store — zero persistence, zero database
 * • All session data is destroyed the moment the call ends or
 *   either participant disconnects.
 */

const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const cors       = require('cors');
const { v4: uuidv4 } = require('uuid');

// ─── App bootstrap ──────────────────────────────────────────────────────────
const app    = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',          // tighten to your frontend origin in production
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

// ─── In-memory session store ─────────────────────────────────────────────────
/**
 * sessions: Map<sessionId, {
 *   id        : string,
 *   createdAt : Date,
 *   participants: Set<socketId>,
 *   messages  : Array<{ id, sender, text, timestamp }>,
 *   offer     : RTCSessionDescriptionInit | null,
 * }>
 */
const sessions = new Map();

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Create a fresh session */
function createSession(sessionId) {
  const session = {
    id: sessionId,
    createdAt: new Date(),
    participants: new Set(),
    messages: [],
    offer: null,
  };
  sessions.set(sessionId, session);
  console.log(`[session] Created  → ${sessionId}`);
  return session;
}

/** Destroy a session and broadcast "clear-chat" to its room */
function destroySession(sessionId) {
  if (!sessions.has(sessionId)) return;
  sessions.delete(sessionId);
  io.to(sessionId).emit('clear-chat');          // wipe frontend instantly
  io.to(sessionId).emit('session-ended');       // signal call terminated
  console.log(`[session] Destroyed → ${sessionId}`);
}

/** Lookup or lazily create a session */
function getOrCreate(sessionId) {
  return sessions.get(sessionId) ?? createSession(sessionId);
}

// ─── REST — generate a fresh session ID ──────────────────────────────────────
app.get('/new-session', (_req, res) => {
  const id = uuidv4();
  res.json({ sessionId: id });
});

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ ok: true, sessions: sessions.size }));

// ─── Socket.IO ───────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`[socket] Connected   → ${socket.id}`);

  let currentSession = null;   // track which session this socket belongs to

  // ── join-session ────────────────────────────────────────────────────────────
  /**
   * Payload: { sessionId: string, username: string }
   * Response events:
   *   "session-joined"   → emitted back to caller with session meta + history
   *   "peer-joined"      → emitted to the OTHER participant
   *   "session-full"     → emitted if >2 participants try to join
   */
  socket.on('join-session', ({ sessionId, username }) => {
    const session = getOrCreate(sessionId);

    if (session.participants.size >= 2) {
      socket.emit('session-full', { sessionId });
      return;
    }

    session.participants.add(socket.id);
    socket.join(sessionId);
    currentSession = sessionId;

    // Tag socket for lookup
    socket.data.username  = username ?? `User-${socket.id.slice(0, 4)}`;
    socket.data.sessionId = sessionId;

    console.log(`[session] ${socket.data.username} joined ${sessionId} (${session.participants.size}/2)`);

    // Send current message history to the new joiner (empty on fresh session)
    socket.emit('session-joined', {
      sessionId,
      username: socket.data.username,
      participantCount: session.participants.size,
      messages: session.messages,
    });

    // Tell the other participant someone arrived
    socket.to(sessionId).emit('peer-joined', {
      username: socket.data.username,
    });
  });

  // ── send-message ────────────────────────────────────────────────────────────
  /**
   * Payload: { sessionId, text }
   * Stores message in memory and broadcasts to both participants.
   */
  socket.on('send-message', ({ sessionId, text }) => {
    const session = sessions.get(sessionId);
    if (!session) return;

    const message = {
      id:        uuidv4(),
      sender:    socket.data.username,
      senderId:  socket.id,
      text:      text.trim(),
      timestamp: new Date().toISOString(),
    };

    session.messages.push(message);

    // Broadcast to BOTH participants (including sender, for consistent UX)
    io.to(sessionId).emit('receive-message', message);
  });

  // ── end-call ────────────────────────────────────────────────────────────────
  /**
   * Payload: { sessionId }
   * Destroys the session — all messages are gone.
   */
  socket.on('end-call', ({ sessionId }) => {
    console.log(`[session] end-call  → ${sessionId}`);
    destroySession(sessionId);
  });

  // ── WebRTC signaling ─────────────────────────────────────────────────────────
  // The server is a "dumb" relay for SDP and ICE — it never inspects content.

  socket.on('webrtc-offer', ({ sessionId, offer }) => {
    const session = sessions.get(sessionId);
    if (session) session.offer = offer;           // cache for late-joiners
    socket.to(sessionId).emit('webrtc-offer', { offer, from: socket.id });
  });

  socket.on('webrtc-answer', ({ sessionId, answer }) => {
    socket.to(sessionId).emit('webrtc-answer', { answer, from: socket.id });
  });

  socket.on('webrtc-ice-candidate', ({ sessionId, candidate }) => {
    socket.to(sessionId).emit('webrtc-ice-candidate', { candidate, from: socket.id });
  });

  // ── disconnect ───────────────────────────────────────────────────────────────
  socket.on('disconnect', () => {
    console.log(`[socket] Disconnected → ${socket.id}`);

    if (!currentSession) return;

    const session = sessions.get(currentSession);
    if (!session) return;

    session.participants.delete(socket.id);

    // Notify remaining peer
    socket.to(currentSession).emit('peer-left', {
      username: socket.data.username,
    });

    // If room is now empty → destroy everything
    if (session.participants.size === 0) {
      destroySession(currentSession);
    }
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT ?? 4000;
server.listen(PORT, () => {
  console.log(`\n🔒 PrivaCall server running on http://localhost:${PORT}\n`);
});