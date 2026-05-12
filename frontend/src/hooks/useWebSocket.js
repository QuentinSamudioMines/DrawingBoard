import { useEffect, useRef, useState, useCallback } from 'react';
import { useStore } from '../store/useStore';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8080';

// Global WebSocket singleton
let globalWs = null;
let globalReconnectTimeout = null;
let subscribers = new Set();

export const useWebSocket = () => {
  const [isConnected, setIsConnected] = useState(false);
  const {
    setElements,
    addElement,
    updateElement,
    deleteElement,
    addUser,
    removeUser,
    updateUserCursor,
    roomId
  } = useStore();

  const connect = useCallback(() => {
    // Prevent multiple connections
    if (globalWs && globalWs.readyState === WebSocket.OPEN) {
      setIsConnected(true);
      return;
    }
    
    try {
      globalWs = new WebSocket(WS_URL);
      
      globalWs.onopen = () => {
        console.log('Connected to WebSocket server');
        setIsConnected(true);
        
        // Wait a bit for the connection to be fully established
        setTimeout(() => {
          if (globalWs.readyState === WebSocket.OPEN) {
            // Get current user data from store
            const currentUser = JSON.parse(localStorage.getItem('excalidraw-currentuser') || '{}');
            
            // Join global room with user info
            globalWs.send(JSON.stringify({
              type: 'JOIN',
              roomId: 'global-room',
              user: currentUser
            }));
          }
        }, 100);
        
        // Notify all subscribers
        subscribers.forEach(callback => callback({ type: 'connected' }));
      };

      globalWs.onmessage = (event) => {
        const message = JSON.parse(event.data);
        
        switch (message.type) {
          case 'FULL_SYNC':
            setElements(message.elements);
            message.users.forEach(user => addUser(user));
            break;
            
          case 'ELEMENT_ADD':
            addElement(message.element);
            break;
            
          case 'ELEMENT_UPDATE':
            updateElement(message.element.id, message.element);
            break;
            
          case 'ELEMENT_DELETE':
            deleteElement(message.elementId);
            break;
            
          case 'USER_JOINED':
            addUser({ 
              id: message.userId, 
              cursor: { x: 0, y: 0 },
              name: message.userName || `User ${message.userId.slice(-4)}`
            });
            break;
            
          case 'USER_LEFT':
            removeUser(message.userId);
            break;
            
          case 'CURSOR_MOVE':
            updateUserCursor(message.userId, message.cursor);
            break;
            
          case 'USERNAME_UPDATED':
            addUser({ 
              id: message.userId, 
              cursor: { x: 0, y: 0 },
              name: message.userName
            });
            break;
        }
        
        // Notify all subscribers
        subscribers.forEach(callback => callback(message));
      };

      globalWs.onclose = () => {
        console.log('WebSocket disconnected');
        setIsConnected(false);
        // Attempt to reconnect after 3 seconds
        globalReconnectTimeout = setTimeout(connect, 3000);
        
        // Notify all subscribers
        subscribers.forEach(callback => callback({ type: 'disconnected' }));
      };

      globalWs.onerror = (error) => {
        console.error('WebSocket error:', error);
        setIsConnected(false);
      };
    } catch (error) {
      console.error('Failed to connect to WebSocket:', error);
      // Retry connection after 3 seconds
      globalReconnectTimeout = setTimeout(connect, 3000);
    }
  }, [setElements, addElement, updateElement, deleteElement, addUser, removeUser, updateUserCursor]);

  const sendMessage = (message) => {
    if (globalWs && globalWs.readyState === WebSocket.OPEN) {
      globalWs.send(JSON.stringify({ ...message, roomId: 'global-room' }));
    }
  };

  const sendUserName = (name) => {
    if (globalWs && globalWs.readyState === WebSocket.OPEN) {
      globalWs.send(JSON.stringify({
        type: 'UPDATE_USERNAME',
        roomId: 'global-room',
        userName: name
      }));
    }
  };

  const sendElementAdd = (element) => {
    sendMessage({ type: 'ELEMENT_ADD', element });
  };

  const sendElementUpdate = (element) => {
    sendMessage({ type: 'ELEMENT_UPDATE', element });
  };

  const sendElementDelete = (elementId) => {
    sendMessage({ type: 'ELEMENT_DELETE', elementId });
  };

  const sendCursorMove = (cursor) => {
    sendMessage({ type: 'CURSOR_MOVE', cursor });
  };

  useEffect(() => {
    // Add this component as a subscriber
    const subscriberId = Symbol();
    subscribers.add(() => {});
    
    // Connect if not already connected
    if (!globalWs || globalWs.readyState !== WebSocket.OPEN) {
      connect();
    } else {
      setIsConnected(true);
    }

    return () => {
      // Remove this component from subscribers
      subscribers.delete(subscriberId);
      
      // Only disconnect if no more subscribers
      if (subscribers.size === 0) {
        if (globalReconnectTimeout) {
          clearTimeout(globalReconnectTimeout);
        }
        if (globalWs) {
          globalWs.close();
          globalWs = null;
        }
      }
    };
  }, [connect]);

  return {
    sendElementAdd,
    sendElementUpdate,
    sendElementDelete,
    sendCursorMove,
    sendUserName,
    isConnected
  };
};
