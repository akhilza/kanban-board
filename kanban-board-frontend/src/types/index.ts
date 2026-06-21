export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: 'admin' | 'member';
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  color: string;
  owner_id: string;
  owner_name?: string;
  owner_avatar?: string;
  member_count?: number;
  task_count?: number;
  my_role?: string;
  created_at: string;
  columns?: Column[];
  members?: ProjectMember[];
}

export interface ProjectMember {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: string;
}

export interface Column {
  id: string;
  project_id: string;
  title: string;
  color: string;
  position: number;
  tasks: Task[];
}

export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
  id: string;
  column_id: string;
  project_id: string;
  title: string;
  description?: string;
  priority: Priority;
  due_date?: string;
  position: number;
  created_by: string;
  creator_name?: string;
  creator_avatar?: string;
  assignees: User[];
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: string;
  task_id: string;
  user_id: string;
  user_name: string;
  user_avatar: string;
  content: string;
  created_at: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
}
