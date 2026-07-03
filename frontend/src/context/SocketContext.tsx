import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

interface SocketContextType {
  socket: Socket | null;
  joinRoom: (eventId: string) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);

  // Initialize and connect socket client on mount
  useEffect(() => {
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
    
    // Connect to Socket.IO backend server
    const socketInstance = io(backendUrl, {
      withCredentials: true,
      autoConnect: true
    });

    setSocket(socketInstance);

    socketInstance.on('connect', () => {
      console.log('Socket.IO connected with ID:', socketInstance.id);
    });

    // Cleanup and disconnect socket on unmount
    return () => {
      socketInstance.disconnect();
    };
  }, []);

  // Helper method to join a specific event's live gallery room
  const joinRoom = (eventId: string) => {
    if (socket && eventId) {
      socket.emit('room:join', eventId);
    }
  };

  return (
    <SocketContext.Provider value={{ socket, joinRoom }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
