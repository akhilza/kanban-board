import express from 'express';
import cors from 'cors';
import authRoutes from './modules/auth/auth.routes';
import projectRoutes from './modules/projects/project.routes';
import taskRoutes from './modules/tasks/task.routes';
import assignmentRoutes from './modules/assignments/assignment.routes';
import commentRoutes from './modules/comments/comment.routes';
import columnRoutes from './modules/columns/column.routes';
import dotenv from 'dotenv';

dotenv.config();
const PORT = process.env.PORT || 3000;


const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/tasks', assignmentRoutes);
app.use('/api/tasks', commentRoutes);
app.use('/api/columns', columnRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
export default app;