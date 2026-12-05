import { Router } from 'express';
import {
  createManualSnapshot,
  createWorkspace,
  deleteWorkspace,
  getStateHistory,
  getWorkspace,
  listConflicts,
  listWorkspaces,
  resolveConflict,
  restoreSnapshot,
  submitMutation,
  updateWorkspaceMeta,
} from '../controllers/workspaceController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const asyncHandler =
  (fn: (req: any, res: any, next: any) => Promise<void>) => (req: any, res: any, next: any) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

router.use(requireAuth);

router.get('/', asyncHandler(listWorkspaces));
router.post('/', asyncHandler(createWorkspace));
router.get('/:id', asyncHandler(getWorkspace));
router.patch('/:id', asyncHandler(updateWorkspaceMeta));
router.delete('/:id', asyncHandler(deleteWorkspace));

router.post('/:id/mutations', asyncHandler(submitMutation));
router.get('/:id/history', asyncHandler(getStateHistory));
router.post('/:id/snapshots', asyncHandler(createManualSnapshot));
router.post('/:id/restore/:snapshotId', asyncHandler(restoreSnapshot));

router.get('/:id/conflicts', asyncHandler(listConflicts));
router.post('/:id/conflicts/:conflictId/resolve', asyncHandler(resolveConflict));

export default router;
