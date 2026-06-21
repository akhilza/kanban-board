import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { TaskController } from './task.controller';

const router = Router();
const taskController = new TaskController();

router.use(authenticate);

router.post('/', taskController.createTask);
router.put('/:id', taskController.updateTask);
router.patch('/:id/move', taskController.moveTask);
router.delete('/:id', taskController.deleteTask);

export default router;