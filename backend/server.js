const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');
const cors = require('cors');
const http = require('http');

const server = http.createServer();
const wss = new WebSocket.Server({ server });

// Store rooms and their elements
const rooms = new Map();
const clients = new Map();

// WebSocket message types
const MESSAGE_TYPES = {
  JOIN: 'JOIN',
  ELEMENT_ADD: 'ELEMENT_ADD',
  ELEMENT_UPDATE: 'ELEMENT_UPDATE',
  ELEMENT_DELETE: 'ELEMENT_DELETE',
  CURSOR_MOVE: 'CURSOR_MOVE',
  FULL_SYNC: 'FULL_SYNC',
  USER_JOINED: 'USER_JOINED',
  USER_LEFT: 'USER_LEFT',
  UPDATE_USERNAME: 'UPDATE_USERNAME'
};

wss.on('connection', (ws) => {
  const clientId = uuidv4();
  clients.set(clientId, { ws, roomId: null, cursor: { x: 0, y: 0 } });

  console.log(`Client ${clientId} connected`);

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      const client = clients.get(clientId);

      switch (data.type) {
        case 'JOIN':
          handleJoin(clientId, data.roomId, data.user);
          break;
        case MESSAGE_TYPES.ELEMENT_ADD:
          handleElementAdd(clientId, data.element, data.roomId);
          break;
        case MESSAGE_TYPES.ELEMENT_UPDATE:
          handleElementUpdate(clientId, data.element, data.roomId);
          break;
        case MESSAGE_TYPES.ELEMENT_DELETE:
          handleElementDelete(clientId, data.elementId, data.roomId);
          break;
        case MESSAGE_TYPES.CURSOR_MOVE:
          handleCursorMove(clientId, data.cursor, data.roomId);
          break;
        case MESSAGE_TYPES.UPDATE_USERNAME:
          handleUpdateUsername(clientId, data.userName, data.roomId);
          break;
      }
    } catch (error) {
      console.error('Error processing message:', error);
    }
  });

  ws.on('close', () => {
    handleDisconnect(clientId);
  });
});

function handleJoin(clientId, roomId, user = {}) {
  const client = clients.get(clientId);
  if (!client) return;
  
  // Store user info
  client.user = user;

  // Leave previous room if any
  if (client.roomId) {
    leaveRoom(clientId, client.roomId);
  }

  // Join new room
  client.roomId = roomId;
  
  if (!rooms.has(roomId)) {
    rooms.set(roomId, {
      elements: [],
      users: new Set()
    });
  }

  const room = rooms.get(roomId);
  
  // Clean up disconnected users from room
  const connectedUsers = Array.from(room.users).filter(userId => {
    const userClient = clients.get(userId);
    return userClient && userClient.ws.readyState === WebSocket.OPEN;
  });
  
  room.users.clear();
  connectedUsers.forEach(userId => room.users.add(userId));
  
  // Add current user
  room.users.add(clientId);

  // Send full sync to new client
  const fullSync = {
    type: MESSAGE_TYPES.FULL_SYNC,
    elements: room.elements,
    users: Array.from(room.users).map(id => ({
      id,
      cursor: clients.get(id)?.cursor || { x: 0, y: 0 }
    }))
  };

  client.ws.send(JSON.stringify(fullSync));

  // Notify others
  broadcastToRoom(roomId, {
    type: MESSAGE_TYPES.USER_JOINED,
    userId: clientId,
    userName: user.name || `User ${clientId.slice(-4)}`
  }, clientId);

  console.log(`Client ${clientId} joined room ${roomId}`);
}

function handleElementAdd(clientId, element, roomId) {
  const room = rooms.get(roomId);
  if (!room) return;

  // Add unique ID if not present
  if (!element.id) {
    element.id = uuidv4();
  }

  room.elements.push(element);

  broadcastToRoom(roomId, {
    type: MESSAGE_TYPES.ELEMENT_ADD,
    element
  }, clientId);
}

function handleElementUpdate(clientId, element, roomId) {
  const room = rooms.get(roomId);
  if (!room) return;

  const index = room.elements.findIndex(el => el.id === element.id);
  if (index !== -1) {
    room.elements[index] = element;
    broadcastToRoom(roomId, {
      type: MESSAGE_TYPES.ELEMENT_UPDATE,
      element
    }, clientId);
  }
}

function handleElementDelete(clientId, elementId, roomId) {
  const room = rooms.get(roomId);
  if (!room) return;

  room.elements = room.elements.filter(el => el.id !== elementId);
  
  broadcastToRoom(roomId, {
    type: MESSAGE_TYPES.ELEMENT_DELETE,
    elementId
  }, clientId);
}

function handleCursorMove(clientId, cursor, roomId) {
  const client = clients.get(clientId);
  if (!client) return;

  client.cursor = cursor;

  broadcastToRoom(roomId, {
    type: MESSAGE_TYPES.CURSOR_MOVE,
    userId: clientId,
    cursor
  }, clientId);
}

function handleUpdateUsername(clientId, userName, roomId) {
  const client = clients.get(clientId);
  if (!client) return;

  // Update user name
  if (!client.user) {
    client.user = {};
  }
  client.user.name = userName;

  // Broadcast the username update to all users in the room
  broadcastToRoom(roomId, {
    type: 'USERNAME_UPDATED',
    userId: clientId,
    userName: userName
  });
}

function leaveRoom(clientId, roomId) {
  const room = rooms.get(roomId);
  if (!room) return;

  room.users.delete(clientId);

  // Clean up empty rooms
  if (room.users.size === 0) {
    rooms.delete(roomId);
  } else {
    broadcastToRoom(roomId, {
      type: MESSAGE_TYPES.USER_LEFT,
      userId: clientId
    }, clientId);
  }
}

function handleDisconnect(clientId) {
  const client = clients.get(clientId);
  if (!client) return;

  if (client.roomId) {
    leaveRoom(clientId, client.roomId);
  }

  clients.delete(clientId);
  console.log(`Client ${clientId} disconnected`);
}

function broadcastToRoom(roomId, message, excludeClientId = null) {
  const room = rooms.get(roomId);
  if (!room) return;

  room.users.forEach(clientId => {
    if (clientId !== excludeClientId) {
      const client = clients.get(clientId);
      if (client && client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(JSON.stringify(message));
      }
    }
  });
}

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`WebSocket server running on port ${PORT}`);
});
