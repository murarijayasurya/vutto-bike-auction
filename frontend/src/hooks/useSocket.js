import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

let _socket = null;

const getSocket = () => {
  if (!_socket) {
    _socket = io(import.meta.env.VITE_SOCKET_URL || '', {
      auth:       { token: localStorage.getItem('token') },
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  }
  return _socket;
};

/**
 * Returns a ref to the singleton socket instance.
 * Cleans up room subscriptions when auctionId is provided.
 */
export const useSocket = () => {
  const socketRef = useRef(null);

  useEffect(() => {
    socketRef.current = getSocket();
  }, []);

  return socketRef;
};
