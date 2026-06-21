import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ProjectService } from './project.service';

export class ProjectController {
  private projectService: ProjectService;

  constructor() {
    this.projectService = new ProjectService();
  }

  getAllProjects = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const projects = await this.projectService.getAllUserProjects(req.user!.id);
      res.json(projects);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  createProject = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { name, description, color = '#6366f1' } = req.body;
      
      if (!name) {
        res.status(400).json({ message: 'Project name is required' });
        return;
      }

      const project = await this.projectService.createProject(name, description, color, req.user!.id);
      res.status(201).json(project);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  getProject = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const project = await this.projectService.getProjectById(req.params.id, req.user!.id);
      res.json(project);
    } catch (error: any) {
      console.error(error);
      if (error.message === 'Access denied') {
        res.status(403).json({ message: error.message });
      } else if (error.message === 'Project not found') {
        res.status(404).json({ message: error.message });
      } else {
        res.status(500).json({ message: 'Server error' });
      }
    }
  };

  updateProject = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { name, description, color } = req.body;
      await this.projectService.updateProject(req.params.id, name, description, color, req.user!.id);
      res.json({ message: 'Updated' });
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
  };

  deleteProject = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      await this.projectService.deleteProject(req.params.id, req.user!.id);
      res.json({ message: 'Deleted' });
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
  };

  addMember = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { userId, role = 'member' } = req.body;
      await this.projectService.addMember(req.params.id, userId, role, req.user!.id);
      res.json({ message: 'Member added' });
    } catch (error: any) {
      if (error.message === 'Only project owner or admin can add members') {
        res.status(403).json({ message: error.message });
      } else {
        res.status(500).json({ message: 'Server error' });
      }
    }
  };

  removeMember = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;
      await this.projectService.removeMember(req.params.id, userId);
      res.json({ message: 'Member removed' });
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
  };
}