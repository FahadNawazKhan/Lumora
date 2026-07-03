"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const http_1 = require("http");
const socket_io_1 = require("socket.io");
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const path_1 = __importDefault(require("path"));
const db_1 = require("./config/db");
const auth_1 = __importDefault(require("./routes/auth"));
const event_1 = __importDefault(require("./routes/event"));
const photo_1 = __importDefault(require("./routes/photo"));
const app = (0, express_1.default)();
const server = (0, http_1.createServer)(app);
// Initialize Socket.IO with CORS settings mirroring Express API
const io = new socket_io_1.Server(server, {
    cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        methods: ['GET', 'POST', 'PATCH', 'DELETE'],
        credentials: true
    }
});
// Store io instance on the app to make it accessible to controllers
app.set('io', io);
// Middleware configurations
app.use((0, cors_1.default)({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS']
}));
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, cookie_parser_1.default)());
// Security headers (nosniff and framejacking protection)
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; object-src 'none';");
    next();
});
// Serve local upload files statically if Cloudinary fallback is active
const publicPath = path_1.default.join(__dirname, '../public');
app.use('/uploads', express_1.default.static(path_1.default.join(publicPath, 'uploads')));
// Mount API routes
app.use('/api/auth', auth_1.default);
app.use('/api/events', event_1.default);
app.use('/api', photo_1.default);
// Root route for sanity checking
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Lumora API is fully functional.' });
});
// Socket.IO Room routing logic
io.on('connection', (socket) => {
    console.log(`Socket client connected: ${socket.id}`);
    // Guest or host joins a specific event channel
    socket.on('room:join', (eventId) => {
        if (eventId) {
            console.log(`Socket ${socket.id} joined event room: ${eventId}`);
            socket.join(eventId);
        }
    });
    socket.on('disconnect', () => {
        console.log(`Socket client disconnected: ${socket.id}`);
    });
});
// Express error handler
app.use((err, req, res, next) => {
    console.error('Unhandled Server Error:', err);
    res.status(500).json({ error: 'An unexpected database or application error occurred.' });
});
// Start listening strictly on localhost (127.0.0.1) as per security rules
const PORT = process.env.PORT || 5000;
const HOST = '127.0.0.1';
async function bootstrap() {
    // Connect database (handles fallback logic)
    await (0, db_1.connectDatabase)();
    server.listen(Number(PORT), HOST, () => {
        console.log(`Lumora server running on http://${HOST}:${PORT}`);
    });
}
bootstrap().catch((err) => {
    console.error('Failed to bootstrap Lumora backend:', err);
});
