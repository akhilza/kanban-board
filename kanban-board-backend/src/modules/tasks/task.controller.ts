import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { TaskService } from './task.service';

export class TaskController {
  private taskService: TaskService;

  constructor() {
    this.taskService = new TaskService();
  }

  createTask = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { column_id, project_id, title, description, priority = 'medium', due_date } = req.body;
      
      if (!column_id || !project_id || !title) {
        res.status(400).json({ message: 'column_id, project_id and title are required' });
        return;
      }

      // Check membership
      const isMember = await this.taskService.checkProjectMembership(project_id, req.user!.id);
      if (!isMember) {
        res.status(403).json({ message: 'Access denied' });
        return;
      }

      const task = await this.taskService.createTask(
        column_id,
        project_id,
        title,
        description || null,
        priority,
        due_date || null,
        req.user!.id
      );

      res.status(201).json(task);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  updateTask = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { title, description, priority, due_date, column_id, position } = req.body;
      const task = await this.taskService.updateTask(
        req.params.id,
        title,
        description,
        priority,
        due_date,
        column_id,
        position
      );
      res.json(task);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  moveTask = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { column_id, position } = req.body;
      await this.taskService.moveTask(req.params.id, column_id, position);
      res.json({ message: 'Task moved' });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  deleteTask = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      await this.taskService.deleteTask(req.params.id);
      res.json({ message: 'Deleted' });
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
  };
}