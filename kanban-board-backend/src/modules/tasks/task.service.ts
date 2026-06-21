import { v4 as uuidv4 } from 'uuid';
import pool from '../../config/database';

export class TaskService {
  async checkProjectMembership(projectId: string, userId: string): Promise<boolean> {
    const [members] = await pool.execute(
      'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?',
      [projectId, userId]
    );
    return (members as any[]).length > 0;
  }

  async getMaxPosition(columnId: string): Promise<number> {
    const [posRows] = await pool.execute(
      'SELECT COALESCE(MAX(position), -1) as maxPos FROM tasks WHERE column_id = ?',
      [columnId]
    );
    return (posRows as any[])[0].maxPos + 1;
  }

  async createTask(
    columnId: string,
    projectId: string,
    title: string,
    description: string | null,
    priority: string,
    dueDate: string | null,
    userId: string
  ) {
    const position = await this.getMaxPosition(columnId);
    const id = uuidv4();

    await pool.execute(
      'INSERT INTO tasks (id, column_id, project_id, title, description, priority, due_date, position, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, columnId, projectId, title, description, priority, dueDate, position, userId]
    );

    const [rows] = await pool.execute(
      `SELECT t.*, u.name as creator_name, u.avatar as creator_avatar
       FROM tasks t JOIN users u ON t.created_by = u.id WHERE t.id = ?`,
      [id]
    );
    
    return { ...(rows as any[])[0], assignees: [] };
  }

  async updateTask(
    taskId: string,
    title?: string,
    description?: string,
    priority?: string,
    dueDate?: string | null,
    columnId?: string,
    position?: number
  ) {
    await pool.execute(
      `UPDATE tasks SET
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        priority = COALESCE(?, priority),
        due_date = ?,
        column_id = COALESCE(?, column_id),
        position = COALESCE(?, position)
       WHERE id = ?`,
      [title, description, priority, dueDate !== undefined ? dueDate : null, columnId, position, taskId]
    );

    return this.getTaskById(taskId);
  }

  async getTaskById(taskId: string) {
    const [rows] = await pool.execute(
      `SELECT t.*, u.name as creator_name, u.avatar as creator_avatar
       FROM tasks t JOIN users u ON t.created_by = u.id WHERE t.id = ?`,
      [taskId]
    );
    
    const [assignees] = await pool.execute(
      `SELECT u.id, u.name, u.avatar, u.email FROM task_assignments ta JOIN users u ON ta.user_id = u.id WHERE ta.task_id = ?`,
      [taskId]
    );
    
    return { ...(rows as any[])[0], assignees };
  }

  async moveTask(taskId: string, columnId: string, position: number) {
    // Shift other tasks
    await pool.execute(
      'UPDATE tasks SET position = position + 1 WHERE column_id = ? AND position >= ? AND id != ?',
      [columnId, position, taskId]
    );

    await pool.execute(
      'UPDATE tasks SET column_id = ?, position = ? WHERE id = ?',
      [columnId, position, taskId]
    );
  }

  async deleteTask(taskId: string) {
    await pool.execute('DELETE FROM tasks WHERE id = ?', [taskId]);
  }
}