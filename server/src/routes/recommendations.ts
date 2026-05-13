// Trasy rekomendacji — top-N hoteli z silnika scoringowego (/api/recommendations, opcjonalne JWT).
import { Router } from 'express';
import { getTopRecommendations } from '../controllers/recommendationController';
import { optionalAuth } from '../middleware/auth';

const router = Router();
router.get('/', optionalAuth, getTopRecommendations);
export default router;