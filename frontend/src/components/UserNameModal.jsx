import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { useWebSocketContext } from '../contexts/WebSocketContext.jsx';
import './UserNameModal.css';

export const UserNameModal = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [userName, setUserName] = useState('');
  const [tempName, setTempName] = useState('');
  const { currentUser, setCurrentUser } = useStore();
  const { isConnected } = useWebSocketContext();

  useEffect(() => {
    // Check if user has a name stored
    const storedName = localStorage.getItem('excalidraw-username');
    const storedUser = JSON.parse(localStorage.getItem('excalidraw-currentuser') || '{}');
    
    console.log('UserNameModal: storedName =', storedName, 'storedUser =', storedUser);
    
    if (!storedName) {
      // No name stored, open modal
      console.log('UserNameModal: No stored name, opening modal');
      setIsOpen(true);
    } else {
      // Name exists, set it and close modal
      console.log('UserNameModal: Found stored name:', storedName);
      setUserName(storedName);
      setCurrentUser({ name: storedName });
      setIsOpen(false);
      
      // Send the stored name to server after a short delay to ensure WebSocket is ready
      setTimeout(() => {
        sendUserName(storedName);
      }, 500);
    }
  }, []); // Empty dependency array - run only once

  const { sendUserName } = useWebSocketContext();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (tempName.trim()) {
      const finalName = tempName.trim();
      console.log('UserNameModal: Submitting name:', finalName);
      setUserName(finalName);
      setCurrentUser({ name: finalName });
      localStorage.setItem('excalidraw-username', finalName);
      localStorage.setItem('excalidraw-currentuser', JSON.stringify({ name: finalName }));
      
      // Send name update to server
      sendUserName(finalName);
      
      setIsOpen(false);
    }
  };

  const handleSkip = () => {
    const defaultName = `User ${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
    console.log('UserNameModal: Skipping with default name:', defaultName);
    setUserName(defaultName);
    setCurrentUser({ name: defaultName });
    localStorage.setItem('excalidraw-username', defaultName);
    localStorage.setItem('excalidraw-currentuser', JSON.stringify({ name: defaultName }));
    
    // Send name update to server
    sendUserName(defaultName);
    
    setIsOpen(false);
  };

  const handleOpenSettings = () => {
    setTempName(userName);
    setIsOpen(true);
  };

  // If modal is closed and we have a user name, show the settings button
  if (!isOpen && userName) {
    return (
      <div className="user-settings-trigger">
        <button 
          onClick={handleOpenSettings}
          className="user-settings-btn"
          title="Change your name"
        >
          👤 {userName}
        </button>
      </div>
    );
  }

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>👋 Welcome to DrawingBoard!</h2>
          <p>Choose your name to appear in collaboration</p>
        </div>
        
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="input-group">
            <label htmlFor="username">Your Name:</label>
            <input
              id="username"
              type="text"
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              placeholder="Enter your name..."
              maxLength={20}
              autoFocus
            />
            <small>Max 20 characters • This will be visible to other collaborators</small>
          </div>
          
          <div className="modal-actions">
            <button type="button" onClick={handleSkip} className="btn btn-secondary">
              Skip for now
            </button>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={!tempName.trim()}
            >
              Start Drawing
            </button>
          </div>
        </form>
        
        <div className="modal-footer">
          <p>💡 You can change this later by clicking your name in the top-right</p>
        </div>
      </div>
    </div>
  );
};
