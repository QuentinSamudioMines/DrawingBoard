import React from 'react';
import { useStore } from '../store/useStore';
import {
  MousePointer2,
  Square,
  Circle,
  Minus,
  ArrowRight,
  PenTool,
  Type,
  Download,
  Trash2,
  Undo,
  Redo
} from 'lucide-react';
import { exportAsPNG } from '../utils/drawing';
import './Toolbar.css';

export const Toolbar = () => {
  const {
    currentTool,
    setCurrentTool,
    selectedElementIds,
    deleteElement,
    elements,
    historyIndex,
    history,
    undo,
    redo
  } = useStore();

  const tools = [
    { id: 'select', icon: MousePointer2, label: 'Select (V)' },
    { id: 'rectangle', icon: Square, label: 'Rectangle (R)' },
    { id: 'ellipse', icon: Circle, label: 'Ellipse (E)' },
    { id: 'line', icon: Minus, label: 'Line (L)' },
    { id: 'arrow', icon: ArrowRight, label: 'Arrow (A)' },
    { id: 'freehand', icon: PenTool, label: 'Freehand (P)' },
    { id: 'text', icon: Type, label: 'Text (T)' }
  ];

  const handleExport = () => {
    const canvas = document.querySelector('.drawing-canvas');
    if (canvas) {
      const dataURL = exportAsPNG(canvas);
      const link = document.createElement('a');
      link.download = 'excalidraw-export.png';
      link.href = dataURL;
      link.click();
    }
  };

  const handleDelete = () => {
    selectedElementIds.forEach(id => {
      deleteElement(id);
    });
  };

  const handleKeyDown = (e) => {
    switch (e.key.toLowerCase()) {
      case 'v':
        setCurrentTool('select');
        break;
      case 'r':
        setCurrentTool('rectangle');
        break;
      case 'e':
        setCurrentTool('ellipse');
        break;
      case 'l':
        setCurrentTool('line');
        break;
      case 'a':
        setCurrentTool('arrow');
        break;
      case 'p':
        setCurrentTool('freehand');
        break;
      case 't':
        setCurrentTool('text');
        break;
      case 'delete':
      case 'backspace':
        handleDelete();
        break;
    }
  };

  React.useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedElementIds]);

  return (
    <div className="toolbar">
      <div className="toolbar-section">
        <div className="toolbar-title">Tools</div>
        <div className="tool-grid">
          {tools.map(tool => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                className={`tool-button ${currentTool === tool.id ? 'active' : ''}`}
                onClick={() => setCurrentTool(tool.id)}
                title={tool.label}
              >
                <Icon size={20} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="toolbar-section">
        <div className="toolbar-title">Actions</div>
        <div className="tool-grid">
          <button
            className="tool-button"
            onClick={() => undo()}
            title="Undo (Ctrl+Z)"
            disabled={historyIndex <= 0}
          >
            <Undo size={20} />
          </button>
          <button
            className="tool-button"
            onClick={() => redo()}
            title="Redo (Ctrl+Y)"
            disabled={historyIndex >= history.length - 1}
          >
            <Redo size={20} />
          </button>
          <button
            className="tool-button"
            onClick={handleExport}
            title="Export as PNG"
            disabled={elements.length === 0}
          >
            <Download size={20} />
          </button>
          <button
            className="tool-button"
            onClick={handleDelete}
            title="Delete selected (Del)"
            disabled={selectedElementIds.size === 0}
          >
            <Trash2 size={20} />
          </button>
        </div>
      </div>

      <div className="toolbar-section">
        <div className="toolbar-title">Info</div>
        <div className="info-text">
          Elements: {elements.length}
          {selectedElementIds.size > 0 && (
            <span> | Selected: {selectedElementIds.size}</span>
          )}
        </div>
      </div>
    </div>
  );
};
