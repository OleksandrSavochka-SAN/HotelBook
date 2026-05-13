// Trasy udogodnień — pobieranie listy udogodnień hotelowych (/api/amenities).
import { Router } from 'express';
import prisma from '../utils/prisma';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const amenities = await prisma.amenity.findMany({ orderBy: { id: 'asc' } });
    res.json(amenities);
  } catch (error) {
    console.error('Błąd pobierania udogodnień:', error);
    res.status(500).json({ message: 'Błąd pobierania udogodnień' });
  }
});

export default router;
