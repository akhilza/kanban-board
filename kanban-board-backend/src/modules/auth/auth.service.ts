import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import pool from '../../config/database';

export class AuthService {
  async register(name: string, email: string, password: string, avatar: string) {
    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    if ((existing as any[]).length > 0) {
      throw new Error('Email already registered');
    }

    const hashed = await bcrypt.hash(password, 10);
    const id = uuidv4();

    await pool.execute(
      'INSERT INTO users (id, name, email, password, avatar) VALUES (?, ?, ?, ?, ?)',
      [id, name, email, hashed, avatar]
    );

    const token = this.generateToken(id, email, 'member');

    return {
      token,
      user: { id, name, email, avatar, role: 'member' }
    };
  }

  async login(email: string, password: string) {
    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    const users = rows as any[];

    if (users.length === 0) {
      throw new Error('Invalid credentials');
    }

    const user = users[0];
    const valid = await bcrypt.compare(password, user.password);

    if (!valid) {
      throw new Error('Invalid credentials');
    }

    const token = this.generateToken(user.id, user.email, user.role);

    return {
      token,
      user: { id: user.id, name: user.name, email: user.email, avatar: user.avatar, role: user.role }
    };
  }

  async getUserById(userId: string) {
    const [rows] = await pool.execute(
      'SELECT id, name, email, avatar, role, created_at FROM users WHERE id = ?',
      [userId]
    );
    const users = rows as any[];
    
    if (users.length === 0) {
      throw new Error('User not found');
    }
    
    return users[0];
  }

  async getAllUsers() {
    const [rows] = await pool.execute('SELECT id, name, email, avatar, role FROM users ORDER BY name');
    return rows;
  }

  private generateToken(id: string, email: string, role: string): string {
    return jwt.sign(
      { id, email, role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
  }
}