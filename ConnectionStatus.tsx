import React from 'react';
import { useFirebase } from '../../services/firebaseService';

const ConnectionStatus: React.FC = () => {
  const { isConnected, firebaseInitError, connectionErrorMessage } = useFirebase(); // New: connectionErrorMessage

  return React.createElement(
    'div',
    {
      className: `fixed bottom-4 right-4 px-4 py-2 rounded-lg shadow-md text-white font-medium text-sm transition-colors duration-300
        ${isConnected ? 'bg-green-500' : 'bg-red-500'} no-print`,
    },
    firebaseInitError // First priority: Firebase initialization error
      ? `Firebase Init Failed: ${firebaseInitError}`
      : connectionErrorMessage // Second priority: Runtime connection error
        ? `Connection Error: ${connectionErrorMessage}`
        : (isConnected ? 'Connected to Firebase' : 'Connecting...') // Default status
  );
};

export default ConnectionStatus;