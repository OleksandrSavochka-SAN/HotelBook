import { Router } from 'express';
import { AdminController } from '../controllers/adminController';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

// Wszystkie endpointy wymagają admina
router.use(authenticate);
router.use(requireAdmin);

router.get('/stats', AdminController.getStats);
router.get('/reservations', AdminController.getAllReservations);
router.post('/hotels', AdminController.createHotel);
router.put('/hotels/:id', AdminController.updateHotel);
router.patch('/hotels/:id/status', AdminController.updateHotelStatus);
router.post('/hotels/:id/rooms', AdminController.createRoom);
router.put('/rooms/:id', AdminController.updateRoom);

export default router;