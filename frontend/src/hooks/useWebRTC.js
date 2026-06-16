/**
 * useWebRTC
 * ─────────
 * Manages a single RTCPeerConnection for 1-to-1 video/audio.
 * Uses Socket.IO as the signaling transport.
 *
 * Flow:
 *   Caller  → getUserMedia → createOffer → emit "webrtc-offer"
 *   Callee  ← "webrtc-offer" → setRemoteDesc → createAnswer → emit "webrtc-answer"
 *   Caller  ← "webrtc-answer" → setRemoteDesc
 *   Both    ← "webrtc-ice-candidate" → addIceCandidate
 */
import { useCallback, useEffect, useRef, useState } from 'react';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function useWebRTC({ socket, sessionId, isActive }) {
  const pcRef          = useRef(null);   // RTCPeerConnection
  const localStreamRef = useRef(null);

  const [localStream,  setLocalStream]  = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [callStatus,   setCallStatus]   = useState('idle'); // idle | connecting | connected | ended

  // ── Build / destroy RTCPeerConnection ───────────────────────────────────────
  const createPC = useCallback(() => {
    const pc = new RTCPeerConnection(ICE_SERVERS);

    // Stream remote tracks to state
    const rs = new MediaStream();
    setRemoteStream(rs);

    pc.ontrack = (e) => {
      e.streams[0]?.getTracks().forEach((t) => rs.addTrack(t));
      setRemoteStream(new MediaStream(rs.getTracks())); // trigger re-render
    };

    // Relay ICE candidates through the signaling server
    pc.onicecandidate = (e) => {
      if (e.candidate && sessionId) {
        socket.emit('webrtc-ice-candidate', { sessionId, candidate: e.candidate });
      }
    };

    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      if (s === 'connected')                        setCallStatus('connected');
      if (s === 'disconnected' || s === 'failed')   setCallStatus('ended');
    };

    pcRef.current = pc;
    return pc;
  }, [socket, sessionId]);

  // ── Get local camera/mic ────────────────────────────────────────────────────
  const startLocalMedia = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      setLocalStream(stream);
      return stream;
    } catch (err) {
      console.error('[WebRTC] getUserMedia failed:', err);
      // Fallback: audio only
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        localStreamRef.current = stream;
        setLocalStream(stream);
        return stream;
      } catch {
        return null;
      }
    }
  }, []);

  // ── Initiate a call (the peer who clicks "Start Call") ─────────────────────
  const startCall = useCallback(async () => {
    setCallStatus('connecting');
    const pc     = createPC();
    const stream = await startLocalMedia();
    if (!stream) return;

    stream.getTracks().forEach((t) => pc.addTrack(t, stream));

    const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
    await pc.setLocalDescription(offer);
    socket.emit('webrtc-offer', { sessionId, offer });
  }, [createPC, startLocalMedia, socket, sessionId]);

  // ── Handle incoming offer (the peer who receives it) ───────────────────────
  const handleOffer = useCallback(async (offer) => {
    setCallStatus('connecting');
    const pc     = createPC();
    const stream = await startLocalMedia();
    if (!stream) return;

    stream.getTracks().forEach((t) => pc.addTrack(t, stream));

    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socket.emit('webrtc-answer', { sessionId, answer });
  }, [createPC, startLocalMedia, socket, sessionId]);

  // ── Socket signaling listeners ──────────────────────────────────────────────
  useEffect(() => {
    if (!isActive) return;

    const onOffer = ({ offer }) => handleOffer(offer);

    const onAnswer = async ({ answer }) => {
      const pc = pcRef.current;
      if (!pc || pc.signalingState === 'stable') return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      } catch (e) { console.warn('[WebRTC] setRemoteDescription answer', e); }
    };

    const onICE = async ({ candidate }) => {
      const pc = pcRef.current;
      if (!pc || !candidate) return;
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) { console.warn('[WebRTC] addIceCandidate', e); }
    };

    socket.on('webrtc-offer',          onOffer);
    socket.on('webrtc-answer',         onAnswer);
    socket.on('webrtc-ice-candidate',  onICE);

    return () => {
      socket.off('webrtc-offer',         onOffer);
      socket.off('webrtc-answer',        onAnswer);
      socket.off('webrtc-ice-candidate', onICE);
    };
  }, [socket, isActive, handleOffer]);

  // ── Teardown ─────────────────────────────────────────────────────────────────
  const endCall = useCallback(() => {
    // Stop local tracks
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);

    // Close peer connection
    pcRef.current?.close();
    pcRef.current = null;

    setCallStatus('ended');
  }, []);

  return { localStream, remoteStream, callStatus, startCall, endCall };
}