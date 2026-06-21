import { Request, Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { AuthService } from './auth.service';

export class AuthController {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  register = async (req: Request, res: Response): Promise<void> => {
    try {
      const { name, email, password, avatar = '👤' } = req.body;

      if (!name || !email || !password) {
        res.status(400).json({ message: 'Name, email and password are required' });
        return;
      }

      const result = await this.authService.register(name, email, password, avatar);
      res.status(201).json(result);
    } catch (error: any) {
      console.error(error);
      if (error.message === 'Email already registered') {
        res.status(409).json({ message: error.message });
      } else {
        res.status(500).json({ message: 'Server error' });
      }
    }
  };

  login = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ message: 'Email and password are required' });
        return;
      }

      const result = await this.authService.login(email, password);
      res.json(result);
    } catch (error: any) {
      console.error(error);
      if (error.message === 'Invalid credentials') {
        res.status(401).json({ message: error.message });
      } else {
        res.status(500).json({ message: 'Server error' });
      }
    }
  };

  getCurrentUser = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const user = await this.authService.getUserById(req.user!.id);
      res.json(user);
    } catch (error: any) {
      if (error.message === 'User not found') {
        res.status(404).json({ message: error.message });
      } else {
        res.status(500).json({ message: 'Server error' });
      }
    }
  };

  getAllUsers = async (_req: AuthRequest, res: Response): Promise<void> => {
    try {
      const users = await this.authService.getAllUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
  };
}