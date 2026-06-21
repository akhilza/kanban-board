import { v4 as uuidv4 } from 'uuid';
import pool from '../../config/database';

export class CommentService {
  async getTaskComments(taskId: string) {
    const [rows] = await pool.execute(
      `SELECT tc.*, u.name as user_name, u.avatar as user_avatar
       FROM task_comments tc JOIN users u ON tc.user_id = u.id
       WHERE tc.task_id = ? ORDER BY tc.created_at ASC`,
      [taskId]
    );
    return rows;
  }

  async addComment(taskId: string, userId: string, content: string) {
    const commentId = uuidv4();
    await pool.execute(
      'INSERT INTO task_comments (id, task_id, user_id, content) VALUES (?, ?, ?, ?)',
      [commentId, taskId, userId, content]
    );

    const [rows] = await pool.execute(
      `SELECT tc.*, u.name as user_name, u.avatar as user_avatar
       FROM task_comments tc JOIN users u ON tc.user_id = u.id WHERE tc.id = ?`,
      [commentId]
    );
    return (rows as any[])[0];
  }
}