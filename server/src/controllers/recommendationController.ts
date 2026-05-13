// Kontroler rekomendacji — zwraca top-N hoteli z silnika scoringowego Clojure.
import { Request, Response } from 'express';
import { getRecommendations } from '../services/recommendationService';

// GET /api/recommendations — pobiera spersonalizowane rekomendacje hoteli.
export async function getTopRecommendations(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.userId;
    const topN = Math.min(10, Number(req.query.limit) || 5);
    const result = await getRecommendations(userId, topN);
    res.json({
      recommendations: result.hotels,
      personalized: result.personalized,
      hasHistory: result.hasHistory,
    });
  } catch (error: any) {
    console.error('[recommendations] Error:', error.message);
    res.status(503).json({
      message: 'Serwis rekomendacji jest chwilowo niedostępny',
      recommendations: [],
      personalized: false,
    });
  }
}