import { Router } from 'express';
import {
  listDevices,
  registerOrHeartbeatDevice,
  revokeSession,
} from '../controllers/deviceController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const asyncHandler =
  (fn: (req: any, res: any, next: any) => Promise<void>) => (req: any, res: any, next: any) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

router.use(requireAuth);

router.get('/', asyncHandler(listDevices));
router.post('/register', asyncHandler(registerOrHeartbeatDevice));
router.delete('/sessions/:sessionId', asyncHandler(revokeSession));

export default router;
