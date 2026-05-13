// Trasy miast — pobieranie listy dostępnych miast (/api/cities).
import { Router } from 'express';
import { getAllCities } from '../controllers/cityController';

const router = Router();

router.get('/', getAllCities);

export default router;