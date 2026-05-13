// Trasy autentykacji — rejestracja, logowanie i profil użytkownika (/api/auth).
import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { authenticate } from '../middleware/auth';

const router = Router();

// POST /api/auth/register — rejestracja
router.post('/register', AuthController.register);

// POST /api/auth/login — logowanie
router.post('/login', AuthController.login);

// GET /api/auth/profile — profil zalogowanego użytkownika
router.get('/profile', authenticate, AuthController.getProfile);

export default router;