import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { CommentService } from './comment.service';

export class CommentController {
  private commentService: CommentService;

  constructor() {
    this.commentService = new CommentService();
  }

  getComments = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const comments = await this.commentService.getTaskComments(req.params.id);
      res.json(comments);
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
  };

  addComment = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { content } = req.body;
      
      if (!content) {
        res.status(400).json({ message: 'Content is required' });
        return;
      }

      const comment = await this.commentService.addComment(req.params.id, req.user!.id, content);
      res.status(201).json(comment);
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
  };
}