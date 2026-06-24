const jwt    = require('jsonwebtoken');
const logger = require('../config/logger');

const initSocket = (io) => {
  // Optional JWT auth for socket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.userId = decoded.userId;
      } catch (_) { /* unauthenticated viewer — allowed */ }
    }
    next();
  });

  io.on('connection', (socket) => {
    logger.info({ socketId: socket.id, userId: socket.userId || 'anon' }, 'Socket connected');

    socket.on('auction:join', (auctionId) => {
      if (typeof auctionId !== 'string') return;
      socket.join(`auction:${auctionId}`);
      logger.debug({ socketId: socket.id, auctionId }, 'Joined room');
    });

    socket.on('auction:leave', (auctionId) => {
      socket.leave(`auction:${auctionId}`);
    });

    socket.on('disconnect', (reason) => {
      logger.debug({ socketId: socket.id, reason }, 'Socket disconnected');
    });

    socket.on('error', (err) => {
      logger.error({ err, socketId: socket.id }, 'Socket error');
    });
  });
};

module.exports = { initSocket };
