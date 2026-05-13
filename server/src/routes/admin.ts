// Trasy administratora — CRUD hoteli, pokoi, zdjęć i rezerwacji (/api/admin, wymaga roli ADMIN).
import { Router } from 'express';
import { AdminController, uploadPhoto } from '../controllers/adminController';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.use(requireAdmin);

router.get('/stats', AdminController.getStats);
router.get('/reservations', AdminController.getAllReservations);
router.patch('/reservations/:id/cancel', AdminController.cancelReservation);
router.get('/hotels', AdminController.getAllHotels);
router.get('/amenities', AdminController.getAllAmenities);
router.get('/hotels/:id', AdminController.getHotelById);
router.post('/hotels', AdminController.createHotel);
router.put('/hotels/:id', AdminController.updateHotel);
router.patch('/hotels/:id/status', AdminController.updateHotelStatus);
router.delete('/hotels/:id', AdminController.deleteHotel);
router.post('/hotels/:id/rooms', AdminController.createRoom);
router.put('/rooms/:id', AdminController.updateRoom);
router.delete('/rooms/:id', AdminController.deleteRoom);
// Zdjęcia hoteli
router.post('/hotels/:id/photos', uploadPhoto.single('photo'), AdminController.addPhoto);
router.delete('/photos/:photoId', AdminController.deletePhoto);
router.patch('/photos/:photoId', AdminController.updatePhoto);

export default router;