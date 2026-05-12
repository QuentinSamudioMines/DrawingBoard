import { create } from 'zustand';

export const useStore = create((set, get) => ({
  // Drawing state
  elements: [],
  selectedElementIds: new Set(),
  currentTool: 'rectangle',
  isDrawing: false,
  currentElement: null,
  
  // Canvas state
  canvasOffset: { x: 0, y: 0 },
  zoom: 1,
  
  // Pan and zoom state
  pan: { x: 0, y: 0 },
  zoomLevel: 1,
  
  // Undo/Redo state
  history: [],
  historyIndex: -1,
  
  // Collaboration state
  users: new Map(),
  roomId: 'global-room',
  currentUser: null,
  
  // UI state
  showToolbar: true,
  
  // Actions
  setElements: (elements) => set({ elements }),
  
  addElement: (element) => set((state) => ({
    elements: [...state.elements, element]
  })),
  
  updateElement: (id, updates) => set((state) => ({
    elements: state.elements.map(el => 
      el.id === id ? { ...el, ...updates } : el
    )
  })),
  
  deleteElement: (id) => set((state) => ({
    elements: state.elements.filter(el => el.id !== id),
    selectedElementIds: new Set([...state.selectedElementIds].filter(selectedId => selectedId !== id))
  })),
  
  setSelectedElementIds: (ids) => set({ selectedElementIds: new Set(ids) }),
  
  setCurrentTool: (tool) => set({ currentTool: tool }),
  
  setIsDrawing: (isDrawing) => set({ isDrawing }),
  
  setCurrentElement: (element) => set({ currentElement: element }),
  
  setUsers: (users) => set({ users }),
  
  updateUserCursor: (userId, cursor) => set((state) => {
    const newUsers = new Map(state.users);
    const user = newUsers.get(userId) || { id: userId, cursor: { x: 0, y: 0 } };
    newUsers.set(userId, { ...user, cursor });
    return { users: newUsers };
  }),
  
  addUser: (user) => set((state) => {
    const newUsers = new Map(state.users);
    const existingUser = newUsers.get(user.id);
    
    if (existingUser) {
      // Update existing user, preserving cursor position but updating name
      newUsers.set(user.id, { ...existingUser, ...user });
    } else {
      // Add new user
      newUsers.set(user.id, user);
    }
    
    return { users: newUsers };
  }),
  
  removeUser: (userId) => set((state) => {
    const newUsers = new Map(state.users);
    newUsers.delete(userId);
    return { users: newUsers };
  }),
  
  setCurrentUser: (userData) => set({ currentUser: userData }),
  
  setPan: (pan) => set({ pan }),
  setZoomLevel: (zoomLevel) => set({ zoomLevel }),
  resetView: () => set({ pan: { x: 0, y: 0 }, zoomLevel: 1 }),
  
  // Undo/Redo actions
  saveToHistory: (elements) => set((state) => {
    const newHistory = state.history.slice(0, state.historyIndex + 1);
    newHistory.push([...elements]);
    return {
      history: newHistory,
      historyIndex: newHistory.length - 1
    };
  }),
  
  undo: () => set((state) => {
    if (state.historyIndex > 0) {
      return {
        historyIndex: state.historyIndex - 1,
        elements: state.history[state.historyIndex - 1]
      };
    }
    return state;
  }),
  
  redo: () => set((state) => {
    if (state.historyIndex < state.history.length - 1) {
      return {
        historyIndex: state.historyIndex + 1,
        elements: state.history[state.historyIndex + 1]
      };
    }
    return state;
  }),
  
  clearSelection: () => set({ selectedElementIds: new Set() }),
  
  // Utility functions
  getSelectedElements: () => {
    const { elements, selectedElementIds } = get();
    return elements.filter(el => selectedElementIds.has(el.id));
  },
  
  getElementById: (id) => {
    const { elements } = get();
    return elements.find(el => el.id === id);
  }
}));
