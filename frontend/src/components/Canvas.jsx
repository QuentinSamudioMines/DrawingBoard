import React, { useRef, useEffect, useState, useCallback } from 'react';
import rough from 'roughjs';
import { useStore } from '../store/useStore';
import { useWebSocketContext } from '../contexts/WebSocketContext.jsx';
import { createElement, drawElement, isPointInElement } from '../utils/drawing';
import './Canvas.css';

export const Canvas = () => {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isResizing, setIsResizing] = useState(false);
  const [resizeHandle, setResizeHandle] = useState(null);
  const [textInput, setTextInput] = useState({ visible: false, x: 0, y: 0, value: '', elementId: null });
  const textInputRef = useRef(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState({ x: 0, y: 0 });
  const [selectionEnd, setSelectionEnd] = useState({ x: 0, y: 0 });

  const {
    elements,
    selectedElementIds,
    currentTool,
    isDrawing,
    currentElement,
    pan,
    zoomLevel,
    history,
    historyIndex,
    setSelectedElementIds,
    clearSelection,
    addElement,
    updateElement,
    deleteElement,
    setIsDrawing,
    setCurrentElement,
    setCurrentTool,
    setPan,
    setZoomLevel,
    resetView,
    saveToHistory,
    undo,
    redo
  } = useStore();

  const { sendElementAdd, sendElementUpdate, sendElementDelete, sendCursorMove } = useWebSocketContext();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const rc = rough.canvas(canvas);

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Save context state
    ctx.save();

    // Apply pan and zoom transformations
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoomLevel, zoomLevel);

    // Draw all elements
    elements.forEach(element => {
      drawElement(canvas, element, rc);
    });

    // Draw current element being drawn
    if (currentElement) {
      drawElement(canvas, currentElement, rc);
    }

    // Draw selection boxes
    selectedElementIds.forEach(id => {
      const element = elements.find(el => el.id === id);
      if (element) {
        drawSelectionBox(ctx, element);
      }
    });

    // Restore context state
    ctx.restore();
  }, [elements, currentElement, selectedElementIds, pan, zoomLevel]);

  // Draw selection rectangle
  useEffect(() => {
    if (!isSelecting) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // Apply transformations
    ctx.save();
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoomLevel, zoomLevel);
    
    // Draw selection rectangle
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
    
    const minX = Math.min(selectionStart.x, selectionEnd.x);
    const minY = Math.min(selectionStart.y, selectionEnd.y);
    const width = Math.abs(selectionEnd.x - selectionStart.x);
    const height = Math.abs(selectionEnd.y - selectionStart.y);
    
    ctx.fillRect(minX, minY, width, height);
    ctx.strokeRect(minX, minY, width, height);
    ctx.restore();
  }, [isSelecting, selectionStart, selectionEnd, pan, zoomLevel]);

  const drawSelectionBox = (ctx, element) => {
    const { x1, y1, x2, y2 } = element;
    const minX = Math.min(x1, x2);
    const minY = Math.min(y1, y2);
    const width = Math.abs(x2 - x1);
    const height = Math.abs(y2 - y1);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(minX - 5, minY - 5, width + 10, height + 10);
    ctx.setLineDash([]);

    // Draw resize handles
    const handles = getResizeHandles(minX - 5, minY - 5, width + 10, height + 10);
    ctx.fillStyle = '#ffffff';
    handles.forEach(handle => {
      ctx.fillRect(handle.x - 4, handle.y - 4, 8, 8);
    });
  };

  const getResizeHandles = (x, y, width, height) => {
    return [
      { x, y, cursor: 'nw-resize', position: 'tl' },
      { x: x + width / 2, y, cursor: 'n-resize', position: 'tm' },
      { x: x + width, y, cursor: 'ne-resize', position: 'tr' },
      { x: x + width, y: y + height / 2, cursor: 'e-resize', position: 'rm' },
      { x: x + width, y: y + height, cursor: 'se-resize', position: 'br' },
      { x: x + width / 2, y: y + height, cursor: 's-resize', position: 'bm' },
      { x, y: y + height, cursor: 'sw-resize', position: 'bl' },
      { x, y: y + height / 2, cursor: 'w-resize', position: 'lm' }
    ];
  };

  const getMousePos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left - pan.x) / zoomLevel,
      y: (e.clientY - rect.top - pan.y) / zoomLevel
    };
  };

  const findElementAtPosition = (x, y) => {
    // Search from top to bottom (reverse order)
    for (let i = elements.length - 1; i >= 0; i--) {
      if (isPointInElement(x, y, elements[i])) {
        return elements[i];
      }
    }
    return null;
  };

  const handleMouseDown = (e) => {
    const pos = getMousePos(e);

    if (e.button === 1 || (e.button === 0 && e.spaceKey) || e.button === 2) {
      // Middle mouse, right mouse, or space+click for panning
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: e.clientX, y: e.clientY });
      return;
    }

    if (currentTool === 'select') {
      if (e.shiftKey) {
        // Start selection rectangle with Shift
        setIsSelecting(true);
        setSelectionStart(pos);
        setSelectionEnd(pos);
      } else {
        const element = findElementAtPosition(pos.x, pos.y);
        
        if (element) {
          if (!e.ctrlKey && !e.metaKey && !selectedElementIds.has(element.id)) {
            // Single selection (not multi-select)
            setSelectedElementIds([element.id]);
            // Start dragging immediately
            setIsDrawing(true);
            setCurrentElement({ ...element, isDragging: true });
          } else if (e.ctrlKey || e.metaKey) {
            // Multi-select with Ctrl/Cmd
            setSelectedElementIds(prev => {
              const newSet = new Set(prev);
              if (newSet.has(element.id)) {
                newSet.delete(element.id);
              } else {
                newSet.add(element.id);
              }
              return newSet;
            });
          }
        } else {
          clearSelection();
        }
      }
    } else if (currentTool === 'text') {
      // Handle text tool
      const existingText = findElementAtPosition(pos.x, pos.y);
      
      if (existingText && existingText.type === 'text') {
        // Edit existing text
        setTextInput({
          visible: true,
          x: existingText.x1,
          y: existingText.y1,
          value: existingText.text || '',
          elementId: existingText.id
        });
      } else {
        // Create new text
        setTextInput({
          visible: true,
          x: pos.x,
          y: pos.y,
          value: '',
          elementId: null
        });
      }
    } else {
      // Start drawing new element
      const newElement = createElement(
        Date.now().toString(),
        pos.x,
        pos.y,
        pos.x,
        pos.y,
        currentTool
      );
      
      setIsDrawing(true);
      setCurrentElement(newElement);
    }
  };

  const handleMouseMove = (e) => {
    const pos = getMousePos(e);

    // Send cursor position for collaboration
    sendCursorMove(pos);

    if (isPanning) {
      // Handle panning
      const dx = e.clientX - panStart.x;
      const dy = e.clientY - panStart.y;
      setPan({ x: pan.x + dx, y: pan.y + dy });
      setPanStart({ x: e.clientX, y: e.clientY });
      return;
    }

    if (isSelecting) {
      // Update selection rectangle
      setSelectionEnd(pos);
      return;
    }

    if (!isDrawing || !currentElement) return;

    if (currentElement.isDragging) {
      // Handle dragging
      const dx = pos.x - currentElement.x1;
      const dy = pos.y - currentElement.y1;
      const updatedElement = {
        ...currentElement,
        x1: currentElement.x1 + dx,
        y1: currentElement.y1 + dy,
        x2: currentElement.x2 + dx,
        y2: currentElement.y2 + dy
      };
      setCurrentElement(updatedElement);
    } else if (currentTool === 'freehand') {
      // Handle freehand drawing
      const updatedElement = {
        ...currentElement,
        x2: pos.x,
        y2: pos.y,
        points: [...(currentElement.points || [[currentElement.x1, currentElement.y1]]), [pos.x, pos.y]]
      };
      setCurrentElement(updatedElement);
    } else {
      // Handle other drawing tools
      const updatedElement = {
        ...currentElement,
        x2: pos.x,
        y2: pos.y
      };
      setCurrentElement(updatedElement);
    }
  };

  const handleMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
      return;
    }

    if (isSelecting) {
      // Finish selection rectangle
      setIsSelecting(false);
      
      // Find all elements within selection rectangle
      const minX = Math.min(selectionStart.x, selectionEnd.x);
      const minY = Math.min(selectionStart.y, selectionEnd.y);
      const maxX = Math.max(selectionStart.x, selectionEnd.x);
      const maxY = Math.max(selectionStart.y, selectionEnd.y);
      
      const selectedIds = new Set();
      elements.forEach(element => {
        if (element.x1 >= minX && element.x1 <= maxX &&
            element.y1 >= minY && element.y1 <= maxY) {
          selectedIds.add(element.id);
        }
      });
      
      setSelectedElementIds(selectedIds);
      return;
    }

    if (!isDrawing || !currentElement) return;

    let newElements;

    if (currentElement.isDragging) {
      // Update existing element
      const { isDragging, ...elementToUpdate } = currentElement;
      newElements = elements.map(el => el.id === currentElement.id ? elementToUpdate : el);
      updateElement(currentElement.id, elementToUpdate);
      sendElementUpdate(elementToUpdate);
    } else {
      // Add new element
      newElements = [...elements, currentElement];
      addElement(currentElement);
      sendElementAdd(currentElement);
    }

    // Save to history
    saveToHistory(newElements);

    setIsDrawing(false);
    setCurrentElement(null);
  };

  const handleWheel = (e) => {
    e.preventDefault();
    
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.max(0.1, Math.min(5, zoomLevel * delta));
    
    // Zoom towards mouse position
    const rect = canvasRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    const zoomRatio = newZoom / zoomLevel;
    const newPanX = mouseX - (mouseX - pan.x) * zoomRatio;
    const newPanY = mouseY - (mouseY - pan.y) * zoomRatio;
    
    setZoomLevel(newZoom);
    setPan({ x: newPanX, y: newPanY });
  };

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (selectedElementIds.size > 0) {
        const newElements = elements.filter(el => !selectedElementIds.has(el.id));
        selectedElementIds.forEach(id => {
          deleteElement(id);
          sendElementDelete(id);
        });
        saveToHistory(newElements);
        clearSelection();
      }
    }

    if (e.key === 'Escape') {
      clearSelection();
      setCurrentTool('select');
    }

    if (e.key === ' ') {
      e.preventDefault();
      // Space for panning
    }
    
    // Undo/Redo shortcuts
    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      if ((e.key === 'y') || (e.key === 'z' && e.shiftKey)) {
        e.preventDefault();
        redo();
      }
      if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        setZoomLevel(Math.min(5, zoomLevel * 1.2));
      }
      if (e.key === '-') {
        e.preventDefault();
        setZoomLevel(Math.max(0.1, zoomLevel * 0.8));
      }
      if (e.key === '0') {
        e.preventDefault();
        resetView();
      }
    }
  }, [selectedElementIds, elements, zoomLevel, pan, undo, redo]);

  const handleTextSubmit = () => {
    if (textInput.value.trim()) {
      let newElements;
      
      if (textInput.elementId) {
        // Update existing text
        const element = elements.find(el => el.id === textInput.elementId);
        if (element) {
          const updatedElement = { ...element, text: textInput.value };
          newElements = elements.map(el => el.id === textInput.elementId ? updatedElement : el);
          updateElement(updatedElement);
          sendElementUpdate(updatedElement);
        }
      } else {
        // Create new text element
        const newTextElement = createElement(
          Date.now().toString(),
          textInput.x,
          textInput.y,
          textInput.x,
          textInput.y,
          'text'
        );
        newTextElement.text = textInput.value;
        newElements = [...elements, newTextElement];
        addElement(newTextElement);
        sendElementAdd(newTextElement);
      }
      
      // Save to history
      saveToHistory(newElements);
    }
    
    setTextInput({ visible: false, x: 0, y: 0, value: '', elementId: null });
  };

  const handleTextCancel = () => {
    setTextInput({ visible: false, x: 0, y: 0, value: '', elementId: null });
  };

  // Initialize history on mount
  useEffect(() => {
    saveToHistory([]);
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Handle canvas resize
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div ref={containerRef} className="canvas-container">
      <canvas
        ref={canvasRef}
        className={`drawing-canvas ${currentTool === 'select' ? 'select-mode' : ''} ${isPanning ? 'panning' : ''}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()} // Disable right-click context menu
      />
      
      {/* Text input overlay */}
      {textInput.visible && (
        <div
          className="text-input-overlay"
          style={{
            left: `${textInput.x * zoomLevel + pan.x}px`,
            top: `${textInput.y * zoomLevel + pan.y}px`,
            transform: `scale(${zoomLevel})`,
            transformOrigin: 'top left'
          }}
        >
          <input
            ref={textInputRef}
            type="text"
            value={textInput.value}
            onChange={(e) => setTextInput({ ...textInput, value: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleTextSubmit();
              } else if (e.key === 'Escape') {
                handleTextCancel();
              }
            }}
                        placeholder="Enter text..."
            className="text-input"
            autoFocus
          />
        </div>
      )}
    </div>
  );
};
