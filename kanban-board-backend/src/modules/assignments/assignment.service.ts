import { v4 as uuidv4 } from 'uuid';
import pool from '../../config/database';

export class AssignmentService {
  async assignUser(taskId: string, userId: string, assignedBy: string) {
    await pool.execute(
      'INSERT IGNORE INTO task_assignments (id, task_id, user_id, assigned_by) VALUES (?, ?, ?, ?)',
      [uuidv4(), taskId, userId, assignedBy]
    );

    return this.getTaskAssignees(taskId);
  }

  async getTaskAssignees(taskId: string) {
    const [assignees] = await pool.execute(
      `SELECT u.id, u.name, u.avatar, u.email FROM task_assignments ta JOIN users u ON ta.user_id = u.id WHERE ta.task_id = ?`,
      [taskId]
    );
    return assignees;
  }

  async unassignUser(taskId: string, userId: string) {
    await pool.execute('DELETE FROM task_assignments WHERE task_id = ? AND user_id = ?', [taskId, userId]);
  }
}