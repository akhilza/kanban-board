import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ColumnService } from './column.service';

export class ColumnController {
  private columnService: ColumnService;

  constructor() {
    this.columnService = new ColumnService();
  }

  createColumn = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { project_id, title, color = '#94a3b8' } = req.body;
      
      if (!project_id || !title) {
        res.status(400).json({ message: 'project_id and title are required' });
        return;
      }

      const column = await this.columnService.createColumn(project_id, title, color);
      res.status(201).json(column);
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
  };

  deleteColumn = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      await this.columnService.deleteColumn(req.params.id);
      res.json({ message: 'Column deleted' });
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
  };
}