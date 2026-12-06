import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { env, isGeminiConfigured } from './config/env.js';
import { MODELS } from './config/models.config.js';
import { dataRoutes } from './routes/dataRoutes.js';
import { healthRoutes } from './routes/healthRoutes.js';
import { aiRoutes } from './routes/aiRoutes.js';
import { dataService } from './data/dataService.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '12mb' }));

app.get('/api/status', (_req, res) => {
  res.json({
    ok: true,
    storageMode: dataService.getMode(),
    geminiConfigured: isGeminiConfigured(),
    models: MODELS,
  });
});

app.use('/api/data', dataRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api', healthRoutes);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(env.port, () => {
  console.log(`Ledgerlens server running at http://localhost:${env.port}`);
  console.log(`Storage mode: ${dataService.getMode()} | Gemini configured: ${isGeminiConfigured()}`);
});
