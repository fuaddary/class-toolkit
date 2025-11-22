import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

let socket = null;

export const useSocket = () => {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Initialize socket only once
    if (!socket) {
      socket = io({
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      socket.on('connect', () => {
        console.log('[SOCKET] Connected:', socket.id);
        setIsConnected(true);
      });

      socket.on('disconnect', () => {
        console.log('[SOCKET] Disconnected');
        setIsConnected(false);
      });

      socket.on('connect_error', (error) => {
        console.error('[SOCKET] Connection error:', error);
        setIsConnected(false);
      });
    }

    return () => {
      // Don't disconnect on unmount, keep connection alive for SPA
    };
  }, []);

  return { socket, isConnected };
};

export const getSocket = () => socket;
