require('dotenv').config();
const express   = require('express');
const http      = require('http');
const { Server } = require('socket.io');
const cors      = require('cors');
const helmet    = require('helmet');
const pinoHttp  = require('pino-http');

const logger    = require('./config/logger');
const { generalLimiter } = require('./middleware/rateLimiter');
const { errorHandler }   = require('./middleware/errorHandler');
const { initSocket }     = require('./realtime/socket');
const { startScheduler } = require('./scheduler/auctionScheduler');

const authRoutes    = require('./modules/auth/auth.routes');
const auctionRoutes = require('./modules/auctions/auction.routes');
const bidRoutes     = require('./modules/bids/bid.routes');
const adminRoutes   = require('./modules/admin/admin.routes');

/* ── App & HTTP server ── */
const app    = express();
const server = http.createServer(app);

/* ── Socket.io ── */
const io = new Server(server, {
  cors: { origin: process.env.CORS_ORIGIN || '*', credentials: true },
  transports: ['websocket', 'polling'],
  pingTimeout: 20000,
});
app.set('io', io);

/* ── Middleware ── */
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === '/health' } }));
app.use(generalLimiter);

/* ── Routes ── */
app.get('/health', (_, res) =>
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() })
);

app.use('/api/auth',             authRoutes);
app.use('/api/auctions',         auctionRoutes);
app.use('/api/auctions/:id/bids', bidRoutes);
app.use('/api/admin',            adminRoutes);

/* ── 404 ── */
app.use((req, res) => res.status(404).json({ error: `Route ${req.method} ${req.url} not found` }));

/* ── Error handler ── */
app.use(errorHandler);

/* ── Socket + Scheduler ── */
initSocket(io);

/* ── Start ── */
if (require.main === module) {
  const PORT = process.env.PORT || 4000;
  server.listen(PORT, () => {
    logger.info({ port: PORT, env: process.env.NODE_ENV }, 'Server started');
    startScheduler(io);
  });
}

module.exports = { app, server };
