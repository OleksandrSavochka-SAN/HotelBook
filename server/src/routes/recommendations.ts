import { Router } from 'express';
import { getTopRecommendations } from '../controllers/recommendationController';

const router = Router();
router.get('/', getTopRecommendations);
export default router;