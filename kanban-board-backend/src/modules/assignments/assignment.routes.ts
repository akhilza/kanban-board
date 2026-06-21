import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { AssignmentController } from './assignment.controller';

const router = Router();
const assignmentController = new AssignmentController();

router.use(authenticate);

router.post('/:id/assign', assignmentController.assignUser);
router.delete('/:id/assign/:userId', assignmentController.unassignUser);

export default router;