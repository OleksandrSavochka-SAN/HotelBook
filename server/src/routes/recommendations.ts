import { Router } from 'express';
import { getTopRecommendations } from '../controllers/recommendationController';
import { optionalAuth } from '../middleware/auth';

const router = Router();
router.get('/', optionalAuth, getTopRecommendations);
export default router;