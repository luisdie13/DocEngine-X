const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const http = require('http');
const socketIO = require('socket.io');
const pino = require('pino');

// Load environment variables
dotenv.config();

// Initialize logger
const logger = pino({
  level: process.env.LOG_LEVEL || 'debug',
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true
    }
  }
});

// Import routes and database
const documentRoutes = require('./routes/documents');
const { initializeDatabase } = require('./database/connection');
const { initializeQueue } = require('./queue/queueManager');

// Initialize Express app
const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Attach logger to request
app.use((req, res, next) => {
  req.logger = logger;
  req.io = io;
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/documents', documentRoutes);

// Socket.io connection handling
io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}`);

  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });

  // Listen for document status updates
  socket.on('subscribe-document', (documentId) => {
    socket.join(`document-${documentId}`);
    logger.debug(`Client ${socket.id} subscribed to document ${documentId}`);
  });

  socket.on('unsubscribe-document', (documentId) => {
    socket.leave(`document-${documentId}`);
    logger.debug(`Client ${socket.id} unsubscribed from document ${documentId}`);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error(err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path
  });
});

// Initialize and start server
async function start() {
  try {
    // Initialize database
    await initializeDatabase();
    logger.info('Database connected');

    // Initialize queue
    try {
      await initializeQueue();
      logger.info('Queue initialized');
    } catch (queueError) {
      logger.error('Queue initialization error:', queueError.message);
      logger.error('Queue error stack:', queueError.stack);
      throw queueError;
    }

    // Start server
    const port = process.env.SERVER_PORT || 3001;
    server.listen(port, () => {
      logger.info(`Server running on port ${port}`);
      console.log(`
╔════════════════════════════════╗
║     DocEngine-X API Started    ║
║        Port: ${port}           ║
╚════════════════════════════════╝
      `);
    });
  } catch (error) {
    logger.error('Failed to start server:', error.message);
    logger.error('Error stack:', error.stack);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

start();

module.exports = { app, io };
