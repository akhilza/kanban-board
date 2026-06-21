import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { ProjectController } from './project.controller';

const router = Router();
const projectController = new ProjectController();

router.use(authenticate);

router.get('/', projectController.getAllProjects);
router.post('/', projectController.createProject);
router.get('/:id', projectController.getProject);
router.put('/:id', projectController.updateProject);
router.delete('/:id', projectController.deleteProject);
router.post('/:id/members', projectController.addMember);
router.delete('/:id/members/:userId', projectController.removeMember);

export default router;