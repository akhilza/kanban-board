import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { CommentController } from './comment.controller';

const router = Router();
const commentController = new CommentController();

router.use(authenticate);

router.get('/:id/comments', commentController.getComments);
router.post('/:id/comments', commentController.addComment);

export default router;