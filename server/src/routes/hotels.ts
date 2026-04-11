import { Router } from 'express';
import { HotelController } from '../controllers/hotelController';

const router = Router();

// GET /api/hotels — lista hoteli z filtrami
router.get('/', HotelController.getAll);

// GET /api/hotels/:id — szczegóły hotelu
router.get('/:id', HotelController.getById);

// GET /api/hotels/:id/rooms — pokoje z dostępnością
router.get('/:id/rooms', HotelController.getRooms);

export default router;