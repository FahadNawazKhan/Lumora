import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';

import { connectDatabase } from './config/db';
import authRoutes from './routes/auth';
import eventRoutes from './routes/event';
import photoRoutes from './routes/photo';

const app = express();
const server = createServer(app);

// Initialize Socket.IO with CORS settings mirroring Express API
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true
  }
});

// Store io instance on the app to make it accessible to controllers
app.set('io', io);

// Middleware configurations
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Security headers (nosniff and framejacking protection)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; object-src 'none';");
  next();
});

// Serve local upload files statically if Cloudinary fallback is active
const publicPath = path.join(__dirname, '../public');
app.use('/uploads', express.static(path.join(publicPath, 'uploads')));

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api', photoRoutes);

// Root route for sanity checking
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Lumora API is fully functional.' });
});

// Socket.IO Room routing logic
io.on('connection', (socket) => {
  console.log(`Socket client connected: ${socket.id}`);

  // Guest or host joins a specific event channel
  socket.on('room:join', (eventId: string) => {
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
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'An unexpected database or application error occurred.' });
});

// Start listening strictly on localhost (127.0.0.1) as per security rules
const PORT = process.env.PORT || 5000;
const HOST = '127.0.0.1';

async function bootstrap() {
  // Connect database (handles fallback logic)
  await connectDatabase();

  server.listen(Number(PORT), HOST, () => {
    console.log(`Lumora server running on http://${HOST}:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to bootstrap Lumora backend:', err);
});
