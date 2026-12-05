import { Router } from 'express';
import { calculateHealthScore } from '@biztwin/shared';
import { dataService } from '../data/dataService.js';
import { generateMorningBriefing } from '../services/briefing.js';

export const healthRoutes = Router();

healthRoutes.get('/health-score', async (req, res) => {
  try {
    const demoMode = req.query.demoMode === 'true';
    const withBriefing = req.query.briefing !== 'false';
    const snapshot = await dataService.getSnapshot();
    const health = calculateHealthScore(
      snapshot.products,
      snapshot.sales,
      snapshot.customers,
      snapshot.reviews
    );

    const briefing = withBriefing
      ? await generateMorningBriefing(snapshot, health, demoMode)
      : null;

    res.json({ health, briefing });
  } catch (err) {
    console.error('Error computing health score:', err);
    res.status(500).json({ error: 'Failed to compute health score' });
  }
});
