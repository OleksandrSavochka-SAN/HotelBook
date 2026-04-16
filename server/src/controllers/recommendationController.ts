import { Request, Response } from 'express';
import { getRecommendations } from '../services/recommendationService';

export async function getTopRecommendations(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.userId;  // opcjonalnie (middleware auth)
    const topN = Math.min(10, Number(req.query.limit) || 5);
    const recommendations = await getRecommendations(userId, topN);
    res.json({ recommendations });
  } catch (error: any) {
    console.error('[recommendations] Error:', error.message);
    res.status(503).json({
      message: 'Serwis rekomendacji jest chwilowo niedostępny',
      recommendations: [],
    });
  }
}