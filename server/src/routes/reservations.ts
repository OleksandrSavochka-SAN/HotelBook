// Trasy rezerwacji — tworzenie, lista, szczegóły i anulowanie (/api/reservations, wymaga JWT).
import { Router } from 'express';
import { ReservationController } from '../controllers/reservationController';
import { authenticate } from '../middleware/auth';

const router = Router();

// Wszystkie endpointy wymagają zalogowania
router.use(authenticate);

router.post('/', ReservationController.create);
router.get('/', ReservationController.getAll);
router.get('/:id', ReservationController.getById);
router.patch('/:id/cancel', ReservationController.cancel);

export default router;