import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { AssignmentService } from './assignment.service';

export class AssignmentController {
  private assignmentService: AssignmentService;

  constructor() {
    this.assignmentService = new AssignmentService();
  }

  assignUser = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { userId } = req.body;
      const assignees = await this.assignmentService.assignUser(req.params.id, userId, req.user!.id);
      res.json({ assignees });
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
  };

  unassignUser = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;
      await this.assignmentService.unassignUser(req.params.id, userId);
      res.json({ message: 'Unassigned' });
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
  };
}