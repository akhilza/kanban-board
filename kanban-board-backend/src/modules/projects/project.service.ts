import { v4 as uuidv4 } from 'uuid';
import pool from '../../config/database';

export class ProjectService {
  async getAllUserProjects(userId: string) {
    const [rows] = await pool.execute(
      `SELECT p.*, u.name as owner_name, u.avatar as owner_avatar,
        (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id) as member_count,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as task_count,
        pm.role as my_role
       FROM projects p
       JOIN users u ON p.owner_id = u.id
       JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ?
       ORDER BY p.created_at DESC`,
      [userId]
    );
    return rows;
  }

  async createProject(name: string, description: string, color: string, userId: string) {
    const id = uuidv4();

    await pool.execute(
      'INSERT INTO projects (id, name, description, color, owner_id) VALUES (?, ?, ?, ?, ?)',
      [id, name, description, color, userId]
    );

    // Add owner as project member
    await pool.execute(
      'INSERT INTO project_members (id, project_id, user_id, role) VALUES (?, ?, ?, ?)',
      [uuidv4(), id, userId, 'owner']
    );

    // Create default columns
    const defaultColumns = [
      { title: 'To Do', color: '#94a3b8', position: 0 },
      { title: 'In Progress', color: '#3b82f6', position: 1 },
      { title: 'In Review', color: '#f59e0b', position: 2 },
      { title: 'Done', color: '#22c55e', position: 3 },
    ];

    for (const col of defaultColumns) {
      await pool.execute(
        'INSERT INTO board_columns (id, project_id, title, color, position) VALUES (?, ?, ?, ?, ?)',
        [uuidv4(), id, col.title, col.color, col.position]
      );
    }

    const [rows] = await pool.execute('SELECT * FROM projects WHERE id = ?', [id]);
    return (rows as any[])[0];
  }

  async getProjectById(projectId: string, userId: string) {
    // Check membership
    const [members] = await pool.execute(
      'SELECT * FROM project_members WHERE project_id = ? AND user_id = ?',
      [projectId, userId]
    );
    
    if ((members as any[]).length === 0) {
      throw new Error('Access denied');
    }

    const [projectRows] = await pool.execute(
      'SELECT p.*, u.name as owner_name FROM projects p JOIN users u ON p.owner_id = u.id WHERE p.id = ?',
      [projectId]
    );
    
    const project = (projectRows as any[])[0];
    if (!project) {
      throw new Error('Project not found');
    }

    // Get columns
    const [columns] = await pool.execute(
      'SELECT * FROM board_columns WHERE project_id = ? ORDER BY position',
      [projectId]
    );

    // Get tasks with assignees
    const [tasks] = await pool.execute(
      `SELECT t.*, u.name as creator_name, u.avatar as creator_avatar
       FROM tasks t
       JOIN users u ON t.created_by = u.id
       WHERE t.project_id = ?
       ORDER BY t.position`,
      [projectId]
    );

    // Get task assignments
    const [assignments] = await pool.execute(
      `SELECT ta.task_id, u.id, u.name, u.avatar, u.email
       FROM task_assignments ta
       JOIN users u ON ta.user_id = u.id
       WHERE ta.task_id IN (SELECT id FROM tasks WHERE project_id = ?)`,
      [projectId]
    );

    // Get project members
    const [projectMembers] = await pool.execute(
      `SELECT u.id, u.name, u.email, u.avatar, pm.role
       FROM project_members pm
       JOIN users u ON pm.user_id = u.id
       WHERE pm.project_id = ?`,
      [projectId]
    );

    // Attach assignees to tasks
    const assignmentMap: Record<string, any[]> = {};
    (assignments as any[]).forEach(a => {
      if (!assignmentMap[a.task_id]) assignmentMap[a.task_id] = [];
      assignmentMap[a.task_id].push({ id: a.id, name: a.name, avatar: a.avatar, email: a.email });
    });

    const tasksWithAssignees = (tasks as any[]).map(t => ({
      ...t,
      assignees: assignmentMap[t.id] || []
    }));

    // Group tasks by column
    const columnsWithTasks = (columns as any[]).map(col => ({
      ...col,
      tasks: tasksWithAssignees.filter(t => t.column_id === col.id)
    }));

    return { ...project, columns: columnsWithTasks, members: projectMembers };
  }

  async updateProject(projectId: string, name: string, description: string, color: string, userId: string) {
    await pool.execute(
      'UPDATE projects SET name = ?, description = ?, color = ? WHERE id = ? AND owner_id = ?',
      [name, description, color, projectId, userId]
    );
  }

  async deleteProject(projectId: string, userId: string) {
    await pool.execute('DELETE FROM projects WHERE id = ? AND owner_id = ?', [projectId, userId]);
  }

  async addMember(projectId: string, newUserId: string, role: string, currentUserId: string) {
    // Only owner/admin can add members
    const [myRole] = await pool.execute(
      'SELECT role FROM project_members WHERE project_id = ? AND user_id = ?',
      [projectId, currentUserId]
    );
    
    const myRoleData = (myRole as any[])[0];
    if (!myRoleData || !['owner', 'admin'].includes(myRoleData.role)) {
      throw new Error('Only project owner or admin can add members');
    }

    await pool.execute(
      'INSERT IGNORE INTO project_members (id, project_id, user_id, role) VALUES (?, ?, ?, ?)',
      [uuidv4(), projectId, newUserId, role]
    );
  }

  async removeMember(projectId: string, userId: string) {
    await pool.execute(
      'DELETE FROM project_members WHERE project_id = ? AND user_id = ? AND role != "owner"',
      [projectId, userId]
    );
  }
}