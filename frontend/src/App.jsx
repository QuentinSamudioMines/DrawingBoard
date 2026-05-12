import React from 'react';
import { Canvas } from './components/Canvas';
import { Toolbar } from './components/Toolbar';
import { CollabIndicator } from './components/CollabIndicator';
import { UserNameModal } from './components/UserNameModal';
import { WebSocketProvider, useWebSocketContext } from './contexts/WebSocketContext.jsx';
import './App.css';

function AppContent() {
  const { isConnected } = useWebSocketContext();

  return (
    <div className="app">
      <div className="connection-status">
        <div className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`} />
        <span>{isConnected ? 'Connected' : 'Reconnecting...'}</span>
      </div>
      
      <Canvas />
      <Toolbar />
      <CollabIndicator />
      <UserNameModal />
    </div>
  );
}

function App() {
  return (
    <WebSocketProvider>
      <AppContent />
    </WebSocketProvider>
  );
}

export default App;
