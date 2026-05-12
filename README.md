# DrawingBoard

A collaborative drawing web application, built with React and Node.js.

## Features

### Core Drawing Tools
- **Select Tool** (V) - Select, move, and resize elements
- **Rectangle** (R) - Draw rectangles with rough sketchy style
- **Ellipse** (E) - Draw ellipses and circles
- **Line** (L) - Draw straight lines
- **Arrow** (A) - Draw arrows with arrowheads
- **Freehand** (P) - Draw freehand sketches
- **Text** (T) - Add text elements

### Collaboration
- **Real-time Sync** - Multiple users can draw simultaneously
- **Live Cursors** - See other users' cursor positions
- **User Indicators** - Shows active collaborators
- **WebSocket Communication** - Low-latency updates

### Export & Actions
- **PNG Export** - Download your drawings as PNG images
- **Delete** - Remove selected elements with Delete/Backspace
- **Keyboard Shortcuts** - Quick tool switching

## Tech Stack

### Frontend
- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **Rough.js** - Sketchy hand-drawn aesthetic
- **Zustand** - Lightweight state management
- **Tailwind CSS** - Utility-first styling
- **Lucide React** - Beautiful icons

### Backend
- **Node.js** - Server runtime
- **WebSocket (ws)** - Real-time communication
- **UUID** - Unique identifier generation

### Deployment
- **Docker** - Containerized deployment
- **Docker Compose** - Multi-container orchestration

## Quick Start

### Using Docker (Recommended)

1. Clone the repository
2. Run the application:
   ```bash
   docker-compose up
   ```
3. Open your browser and navigate to `http://localhost:3000`

### Manual Setup

#### Backend
```bash
cd backend
npm install
npm start
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Usage

### Drawing
1. Select a tool from the toolbar
2. Click and drag on the canvas to draw
3. Use keyboard shortcuts for quick tool switching

### Collaboration
1. Open the app in multiple browser tabs
2. Draw in one tab - changes appear in real-time in others
3. See other users' cursors and user indicators

### Export
1. Click the download icon in the toolbar
2. Your drawing will be saved as a PNG file

## Keyboard Shortcuts

- `V` - Select tool
- `R` - Rectangle tool
- `E` - Ellipse tool
- `L` - Line tool
- `A` - Arrow tool
- `P` - Freehand tool
- `T` - Text tool
- `Delete/Backspace` - Delete selected elements
- `Escape` - Clear selection and switch to select tool

## Architecture

### State Management
- **Zustand Store** - Centralized state for elements, tools, and UI
- **WebSocket Integration** - Real-time sync with backend
- **Canvas Rendering** - HTML5 Canvas with Rough.js for sketchy style

### Real-time Sync
- **Room-based** - Users join rooms to collaborate
- **Element Updates** - Add, update, delete operations broadcasted
- **Cursor Tracking** - Live cursor position sharing

### Drawing Engine
- **Hit Detection** - Accurate element selection
- **Rough Rendering** - Hand-drawn aesthetic
- **Responsive Canvas** - Full-screen drawing experience

## Development

### Project Structure
```
excalidraw-clone/
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   └── server.js
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── store/
        │   └── useStore.js
        ├── hooks/
        │   └── useWebSocket.js
        ├── utils/
        │   └── drawing.js
        └── components/
            ├── Canvas.jsx
            ├── Toolbar.jsx
            └── CollabIndicator.jsx
```

### Adding New Tools
1. Add tool to `Toolbar.jsx` tools array
2. Update `drawing.js` with new element type logic
3. Add hit detection in `isPointInElement` function
4. Update canvas rendering in `drawElement`

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose installed
- Git (optional, for cloning)

### Installation & Launch

1. **Clone the repository** (if you have it):
   ```bash
   git clone <repository-url>
   cd excalidraw-clone
   ```

2. **Launch with Docker Compose** (recommended):
   ```bash
   docker-compose up --build
   ```

3. **Access the application**:
   - **Local**: http://localhost:3000
   - **Network**: http://YOUR_IP:3000 (e.g., http://10.201.32.47:3000)
   - **WebSocket**: ws://YOUR_IP:8080

### Alternative: Manual Launch

1. **Start the backend**:
   ```bash
   cd backend
   npm install
   npm start
   ```

2. **Start the frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. **Configure WebSocket URL** (if needed):
   - Set `VITE_WS_URL` environment variable
   - Example: `VITE_WS_URL=ws://localhost:8080`

### Network Access

For others to connect:
1. **Same network**: Use the local IP (e.g., 10.201.32.47:3000)
2. **Different networks**: Use tunneling tools:
   ```bash
   # ngrok (requires account)
   ngrok http 3000
   
   # Or deploy to cloud services
   ```

### Features Available
- ✅ **Drawing tools**: Rectangle, Ellipse, Arrow, Line, Pen, Text
- ✅ **Real-time collaboration** with custom usernames
- ✅ **Pan & Zoom** (mouse wheel + drag)
- ✅ **Dark theme** with white grid
- ✅ **Export to PNG**
- ✅ **Multi-user sync** on same room

### Customization
- **Colors & Themes** - Modify Tailwind config and CSS variables
- **Drawing Style** - Adjust Rough.js parameters in `drawing.js`
- **UI Layout** - Update component positioning in CSS files

## License

MIT License - feel free to use this project for your own purposes!
