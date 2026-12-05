import { Router } from 'express';
import { demoLogin, login, logout, me, register } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const asyncHandler =
  (fn: (req: any, res: any, next: any) => Promise<void>) => (req: any, res: any, next: any) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

router.post('/register', asyncHandler(register));
router.post('/login', asyncHandler(login));
router.post('/demo', asyncHandler(demoLogin));
router.post('/logout', requireAuth, asyncHandler(logout));
router.get('/me', requireAuth, asyncHandler(me));

export default router;
