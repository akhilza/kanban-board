import { v4 as uuidv4 } from 'uuid';
import pool from '../../config/database';

export class ColumnService {
  async getMaxPosition(projectId: string): Promise<number> {
    const [posRows] = await pool.execute(
      'SELECT COALESCE(MAX(position), -1) as maxPos FROM board_columns WHERE project_id = ?',
      [projectId]
    );
    return (posRows as any[])[0].maxPos + 1;
  }

  async createColumn(projectId: string, title: string, color: string) {
    const position = await this.getMaxPosition(projectId);
    const id = uuidv4();

    await pool.execute(
      'INSERT INTO board_columns (id, project_id, title, color, position) VALUES (?, ?, ?, ?, ?)',
      [id, projectId, title, color, position]
    );

    const [rows] = await pool.execute('SELECT * FROM board_columns WHERE id = ?', [id]);
    return { ...(rows as any[])[0], tasks: [] };
  }

  async deleteColumn(columnId: string) {
    await pool.execute('DELETE FROM board_columns WHERE id = ?', [columnId]);
  }
}