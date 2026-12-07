import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { connectDB, getDbStatus } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import stockRoutes from './routes/stock.routes.js';
import reportRoutes from './routes/report.routes.js';
import chatRoutes from './routes/chat.routes.js';
import compareRoutes from './routes/compare.routes.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const allowedOrigins = env.clientUrl
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(helmet({ crossOriginResourcePolicy: false, contentSecurityPolicy: false }));
app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      const normalized = origin.replace(/\/$/, '');
      if (allowedOrigins.includes('*') || allowedOrigins.includes(normalized)) {
        return cb(null, true);
      }
      return cb(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'ArthaAI Indian Financial Analyst API',
    database: getDbStatus(),
    groqConfigured: Boolean(env.groqApiKey && env.groqApiKey !== 'your_groq_api_key_here'),
    models: {
      primary: env.groqPrimaryModel,
      fast: env.groqFastModel,
    },
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/stocks', stockRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/compare', compareRoutes);

app.use('/api', notFoundHandler);

// Serve built React frontend if present (supports single-service Render/Railway deploy)
const clientDistDir = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(path.join(clientDistDir, 'index.html'))) {
  app.use(express.static(clientDistDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
} else {
  app.use(notFoundHandler);
}

app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
  } catch {
    console.warn('[Startup] Running without active MongoDB connection. Check MONGO_URI in .env.');
  }

  app.listen(env.port, () => {
    console.log(`[Server] ArthaAI API listening on http://localhost:${env.port}`);
  });
}

startServer();
