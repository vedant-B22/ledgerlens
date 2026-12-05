import express from 'express';
import cors from 'cors';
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

app.listen(env.port, () => {
  console.log(`Ledgerlens server running at http://localhost:${env.port}`);
  console.log(`Storage mode: ${dataService.getMode()} | Gemini configured: ${isGeminiConfigured()}`);
});
