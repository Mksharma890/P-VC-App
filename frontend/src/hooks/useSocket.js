/**
 * useSocket — singleton Socket.IO connection
 * Connects once; all components share the same socket instance.
 */
import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const BACKEND = process.env.REACT_APP_BACKEND_URL ?? 'http://localhost:4000';

let _socket = null;

function getSocket() {
  if (!_socket) {
    _socket = io(BACKEND, {
      transports: ['websocket'],
      autoConnect: true,
    });
  }
  return _socket;
}

export function useSocket() {
  const socketRef = useRef(getSocket());
  return socketRef.current;
}