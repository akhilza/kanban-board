import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (name: string, email: string, password: string, avatar: string) =>
    api.post('/auth/register', { name, email, password, avatar }),
  me: () => api.get('/auth/me'),
  users: () => api.get('/auth/users'),
};

// Projects
export const projectsApi = {
  getAll: () => api.get('/projects'),
  get: (id: string) => api.get(`/projects/${id}`),
  create: (data: { name: string; description?: string; color?: string }) =>
    api.post('/projects', data),
  update: (id: string, data: any) => api.put(`/projects/${id}`, data),
  delete: (id: string) => api.delete(`/projects/${id}`),
  addMember: (projectId: string, userId: string, role?: string) =>
    api.post(`/projects/${projectId}/members`, { userId, role }),
  removeMember: (projectId: string, userId: string) =>
    api.delete(`/projects/${projectId}/members/${userId}`),
};

// Tasks
export const tasksApi = {
  create: (data: any) => api.post('/tasks', data),
  update: (id: string, data: any) => api.put(`/tasks/${id}`, data),
  move: (id: string, column_id: string, position: number) =>
    api.patch(`/tasks/${id}/move`, { column_id, position }),
  delete: (id: string) => api.delete(`/tasks/${id}`),
  assign: (taskId: string, userId: string) =>
    api.post(`/tasks/${taskId}/assign`, { userId }),
  unassign: (taskId: string, userId: string) =>
    api.delete(`/tasks/${taskId}/assign/${userId}`),
  getComments: (taskId: string) => api.get(`/tasks/${taskId}/comments`),
  addComment: (taskId: string, content: string) =>
    api.post(`/tasks/${taskId}/comments`, { content }),
  addColumn: (project_id: string, title: string, color?: string) =>
    api.post('/tasks/columns', { project_id, title, color }),
  deleteColumn: (id: string) => api.delete(`/tasks/columns/${id}`),
};

export default api;
