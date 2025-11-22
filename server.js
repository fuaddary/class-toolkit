const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve React build from dist/
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

// SPA fallback - serve index.html for all routes
app.get('*', (req, res, next) => {
    // Don't intercept socket.io requests
    if (req.path.startsWith('/socket.io')) {
        return next();
    }
    res.sendFile(path.join(distPath, 'index.html'));
});

// State management for rooms
const rooms = {};

// Socket.io event handlers
io.on('connection', (socket) => {
    console.log(`[${socket.id}] User connected`);

    // Admin hosts a room
    socket.on('host_room', (roomCode) => {
        socket.join(roomCode);

        if (!rooms[roomCode]) {
            rooms[roomCode] = {
                acceptingUsers: true,
                adminSocketId: socket.id
            };
            console.log(`[${socket.id}] Room created: ${roomCode}`);
        } else {
            rooms[roomCode].adminSocketId = socket.id;
            console.log(`[${socket.id}] Reconnected to room: ${roomCode}`);
        }

        socket.emit('room_created', roomCode);
    });

    // User joins a room
    socket.on('join_room', (roomCode) => {
        if (!rooms[roomCode]) {
            console.log(`[${socket.id}] Room not found: ${roomCode}`);
            socket.emit('error_message', 'Room not found');
            return;
        }

        socket.join(roomCode);
        console.log(`[${socket.id}] Joined room: ${roomCode}`);
        socket.emit('joined_room', rooms[roomCode].acceptingUsers);
    });

    // User submits their name
    socket.on('submit_name', ({ name, roomCode }) => {
        const room = rooms[roomCode];

        if (!room) {
            socket.emit('error_message', 'Room not found');
            return;
        }

        if (!room.acceptingUsers) {
            socket.emit('error_message', 'Registration is closed for this room.');
            return;
        }

        const cleanName = name?.trim();
        if (!cleanName) {
            socket.emit('error_message', 'Please enter a valid name');
            return;
        }

        console.log(`[${socket.id}] User registered: ${cleanName} in room ${roomCode}`);
        io.to(roomCode).emit('new_user', cleanName);
        socket.emit('registration_success', cleanName);
    });

    // Admin toggles user acceptance
    socket.on('toggle_accepting', ({ roomCode, status }) => {
        const room = rooms[roomCode];

        if (!room) {
            console.log(`[${socket.id}] Room not found: ${roomCode}`);
            return;
        }

        room.acceptingUsers = status;
        console.log(`[${socket.id}] Room ${roomCode} accepting users: ${status}`);

        // Notify all users in the room except the admin
        socket.to(roomCode).emit('registration_status_changed', status);
    });

    // User disconnects
    socket.on('disconnect', () => {
        console.log(`[${socket.id}] User disconnected`);
    });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
