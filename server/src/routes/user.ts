import { Router } from 'express';
import { UserController } from '../controllers/userController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.patch('/wallet', UserController.topUpWallet);
router.put('/profile', UserController.updateProfile);
router.patch('/password', UserController.changePassword);

export default router;