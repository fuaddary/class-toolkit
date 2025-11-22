# Randomizer Wheel

A real-time, multi-user randomizer wheel application built with React, Socket.io, and Express.

## Features

- **Real-time collaboration**: Multiple users can join a room and be added to the wheel
- **Two modes**:
  - Manual mode: Add custom items via text input
  - Multi-user mode: Generate a room code and QR code for users to join
- **Smooth animations**: Easing functions for realistic spinning
- **Winner selection**: Automatic winner determination with confetti effect
- **Room management**: Admin can toggle user acceptance on/off
- **Responsive design**: Works on desktop and mobile devices

## Project Structure

```
randomizer-wheel/
├── src/
│   ├── pages/
│   │   ├── AdminPage.jsx      # Main wheel interface for admin
│   │   └── JoinPage.jsx        # User join page
│   ├── hooks/
│   │   └── useSocket.js        # Custom Socket.io connection hook
│   ├── utils/
│   │   └── wheelUtils.js       # Wheel drawing and utility functions
│   ├── styles/
│   │   ├── AdminPage.css       # Admin page styles
│   │   ├── JoinPage.css        # Join page styles
│   │   └── App.css             # Global styles
│   ├── App.jsx                 # Main app with routing
│   └── main.jsx                # React entry point
├── server.js                   # Express + Socket.io server
├── vite.config.js              # Vite configuration
├── index-react.html            # HTML entry point
└── package.json                # Dependencies and scripts
```

## Installation

```bash
npm install
```

## Development

Run both the frontend dev server and backend server:

```bash
# Terminal 1 - Backend server (port 3000)
npm run server

# Terminal 2 - Frontend dev server (port 3001)
npm run dev
```

Access the application at:
- Frontend: http://localhost:3001/
- Backend: http://localhost:3000/

## Production Build

```bash
# Build the React app
npm run build

# Start the server (serves built files)
npm run server
```

Or use the combined command:
```bash
npm start
```

## Usage

### Admin (Host)

1. Open http://localhost:3001/
2. Choose between Manual or Multi-User mode
3. In Multi-User mode:
   - A room code is automatically generated
   - Share the QR code or room code with participants
   - Toggle "Accepting Users" to control when people can join
4. Click "SPIN" to select a random winner
5. Choose to keep or remove the winner from the wheel

### Participants (Join)

1. Scan the QR code or visit http://localhost:3001/join?room=ROOMCODE
2. Enter your name
3. Click "Join Now"
4. Wait for the admin to spin the wheel

## Key Technologies

- **React 19**: Modern UI framework
- **Socket.io**: Real-time bidirectional communication
- **Express**: Web server framework
- **Vite**: Fast build tool and dev server
- **QRCode**: QR code generation for easy room joining
- **Canvas API**: Wheel rendering and animation

## Socket.io Events

### Admin Events
- `host_room`: Create/join a room as admin
- `toggle_accepting`: Control user registration status
- `new_user`: Receive notification when user joins

### User Events
- `join_room`: Join a room with room code
- `submit_name`: Submit name to join the wheel
- `joined_room`: Receive room acceptance status
- `registration_success`: Confirmation of successful registration
- `registration_status_changed`: Notification of registration status changes
- `error_message`: Error notifications

## Utility Functions

### `wheelUtils.js`

- `COLORS`: Predefined color palette for wheel segments
- `easeOutCubic(t)`: Easing function for smooth animations
- `drawWheel(canvas, items, rotation, colors)`: Render the wheel on canvas
- `determineWinner(items, rotation)`: Calculate winning item based on rotation
- `generateRoomCode()`: Generate random 6-character room code

## Refactoring Changes

### Removed Files
- Legacy HTML/JS files (index.html, join.html, script.js, style.css)
- Backup files (index.html.bak)
- Documentation files (README-REACT.md)

### Code Organization
- Extracted wheel drawing logic into reusable utilities
- Simplified server.js by removing legacy code handling
- Consolidated duplicate code across components
- Improved error handling and validation
- Cleaner socket event handlers with early returns

### Improvements
- Reduced code duplication
- Better separation of concerns
- More maintainable codebase
- Consistent naming conventions
- Enhanced type safety with optional chaining

## License

MIT
