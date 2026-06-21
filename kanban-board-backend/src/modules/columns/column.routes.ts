import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { ColumnController } from './column.controller';

const router = Router();
const columnController = new ColumnController();

router.use(authenticate);

router.post('/', columnController.createColumn);
router.delete('/:id', columnController.deleteColumn);

export default router;