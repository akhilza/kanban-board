import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  DndContext, DragEndEvent, DragOverEvent, DragStartEvent,
  PointerSensor, useSensor, useSensors, DragOverlay, closestCorners,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { Project, Task, Column, ProjectMember } from '../types';
import { projectsApi, tasksApi } from '../api';
import { useAuth } from '../context/AuthContext';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import {
  ArrowLeft, Plus, Settings, Users, Kanban, MoreHorizontal,
  LogOut, Trash2, X, UserPlus
} from 'lucide-react';

// Droppable Column wrapper
function DroppableColumn({ column, children }: { column: Column; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id, data: { type: 'column', column } });
  return (
    <div
      ref={setNodeRef}
      style={{
        ...colStyles.taskList,
        background: isOver ? '#f0f9ff' : '#f8fafc',
        border: isOver ? '2px dashed #6366f1' : '2px solid transparent',
        borderRadius: 10,
        minHeight: 100,
        padding: 6,
        transition: 'background 0.15s, border-color 0.15s',
      }}
    >
      {children}
    </div>
  );
}

export default function BoardPage() {
  const { id: projectId } = useParams<{ id: string }>();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [columns, setColumns] = useState<Column[]>([]);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [showNewTask, setShowNewTask] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [showAddColumn, setShowAddColumn] = useState(false);
  const [newColTitle, setNewColTitle] = useState('');
  const [showMembers, setShowMembers] = useState(false);
  const [allUsers, setAllUsers] = useState<any[]>([]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  useEffect(() => {
    if (projectId) loadProject();
  }, [projectId]);

  const loadProject = async () => {
    try {
      const res = await projectsApi.get(projectId!);
      const data = res.data;
      setProject(data);
      setColumns(data.columns || []);
      setMembers(data.members || []);
    } catch (e) {
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const loadAllUsers = async () => {
    try {
      const { authApi } = await import('../api');
      const res = await authApi.users();
      setAllUsers(res.data);
    } catch (e) {}
  };

  const addTask = async (columnId: string) => {
    if (!newTaskTitle.trim() || !projectId) return;
    try {
      const res = await tasksApi.create({
        column_id: columnId,
        project_id: projectId,
        title: newTaskTitle.trim(),
      });
      setColumns(cols => cols.map(col =>
        col.id === columnId ? { ...col, tasks: [...col.tasks, res.data] } : col
      ));
      setNewTaskTitle('');
      setShowNewTask(null);
    } catch (e) {}
  };

  const addColumn = async () => {
    if (!newColTitle.trim() || !projectId) return;
    try {
      const res = await tasksApi.addColumn(projectId, newColTitle.trim());
      setColumns(cols => [...cols, res.data]);
      setNewColTitle('');
      setShowAddColumn(false);
    } catch (e) {}
  };

  const deleteColumn = async (colId: string) => {
    if (!window.confirm('Delete this column and all its tasks?')) return;
    try {
      await tasksApi.deleteColumn(colId);
      setColumns(cols => cols.filter(c => c.id !== colId));
    } catch (e) {}
  };

  const updateTask = useCallback((updated: Task) => {
    setColumns(cols => cols.map(col => ({
      ...col,
      tasks: col.tasks.map(t => t.id === updated.id ? updated : t)
    })));
    setSelectedTask(updated);
  }, []);

  const deleteTask = useCallback((taskId: string) => {
    setColumns(cols => cols.map(col => ({
      ...col,
      tasks: col.tasks.filter(t => t.id !== taskId)
    })));
  }, []);

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    if (active.data.current?.type === 'task') {
      setActiveTask(active.data.current.task);
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeColId = active.data.current?.task?.column_id;
    let overColId: string | null = null;

    if (over.data.current?.type === 'column') {
      overColId = overId;
    } else if (over.data.current?.type === 'task') {
      overColId = over.data.current.task.column_id;
    }

    if (!overColId || activeColId === overColId) return;

    setColumns(cols => {
      const sourceCol = cols.find(c => c.id === activeColId);
      if (!sourceCol) return cols;
      const movingTask = sourceCol.tasks.find(t => t.id === activeId);
      if (!movingTask) return cols;

      return cols.map(col => {
        if (col.id === activeColId) return { ...col, tasks: col.tasks.filter(t => t.id !== activeId) };
        if (col.id === overColId) return { ...col, tasks: [...col.tasks, { ...movingTask, column_id: overColId! }] };
        return col;
      });
    });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);
    if (!over) return;

    const taskId = active.id as string;
    let targetColId: string | null = null;
    let targetPos = 0;

    if (over.data.current?.type === 'column') {
      targetColId = over.id as string;
    } else if (over.data.current?.type === 'task') {
      targetColId = over.data.current.task.column_id;
      const col = columns.find(c => c.id === targetColId);
      if (col) targetPos = col.tasks.findIndex(t => t.id === over.id);
    }

    if (!targetColId) return;

    try {
      await tasksApi.move(taskId, targetColId, targetPos);
    } catch (e) {}
  };

  const addMember = async (userId: string) => {
    if (!projectId) return;
    try {
      await projectsApi.addMember(projectId, userId);
      loadProject();
    } catch (e) {}
  };

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: '#64748b', fontFamily: 'sans-serif' }}>Loading board...</div>;

  return (
    <div style={bs.page}>
      {/* Top bar */}
      <header style={bs.topbar}>
        <div style={bs.topLeft}>
          <button style={bs.backBtn} onClick={() => navigate('/')}>
            <ArrowLeft size={18} />
          </button>
          <div style={{ ...bs.colorDot, background: project?.color }} />
          <div>
            <h1 style={bs.projectName}>{project?.name}</h1>
            {project?.description && <p style={bs.projectDesc}>{project.description}</p>}
          </div>
        </div>
        <div style={bs.topRight}>
          <div style={bs.memberAvatars}>
            {members.slice(0, 4).map((m, i) => (
              <div key={m.id} title={m.name} style={{ ...bs.miniAvatar, marginLeft: i > 0 ? -8 : 0, zIndex: members.length - i }}>
                {m.avatar}
              </div>
            ))}
          </div>
          <button style={bs.headerBtn} onClick={() => { setShowMembers(true); loadAllUsers(); }}>
            <Users size={16} /> Members
          </button>
          <div style={bs.userInfo} title={user?.email}>
            <span>{user?.avatar}</span>
          </div>
          <button style={{ ...bs.headerBtn, color: '#dc2626' }} onClick={logout}>
            <LogOut size={15} />
          </button>
        </div>
      </header>

      {/* Board */}
      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragOver={handleDragOver} onDragEnd={handleDragEnd}>
        <div style={bs.board}>
          {columns.map(col => (
            <div key={col.id} style={bs.column}>
              {/* Column header */}
              <div style={bs.colHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ ...bs.colDot, background: col.color }} />
                  <span style={bs.colTitle}>{col.title}</span>
                  <span style={bs.colCount}>{col.tasks.length}</span>
                </div>
                <button style={bs.colMenuBtn} onClick={() => deleteColumn(col.id)} title="Delete column">
                  <Trash2 size={14} />
                </button>
              </div>

              {/* Tasks */}
              <SortableContext items={col.tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                <DroppableColumn column={col}>
                  {col.tasks.map(task => (
                    <TaskCard key={task.id} task={task} onClick={() => setSelectedTask(task)} />
                  ))}
                </DroppableColumn>
              </SortableContext>

              {/* Add task */}
              {showNewTask === col.id ? (
                <div style={bs.newTaskForm}>
                  <input
                    style={bs.newTaskInput}
                    value={newTaskTitle}
                    onChange={e => setNewTaskTitle(e.target.value)}
                    placeholder="Task title..."
                    autoFocus
                    onKeyDown={e => { if (e.key === 'Enter') addTask(col.id); if (e.key === 'Escape') setShowNewTask(null); }}
                  />
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button style={bs.addTaskBtn} onClick={() => addTask(col.id)}>Add</button>
                    <button style={bs.cancelTaskBtn} onClick={() => setShowNewTask(null)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <button style={bs.addTaskTrigger} onClick={() => setShowNewTask(col.id)}>
                  <Plus size={14} /> Add task
                </button>
              )}
            </div>
          ))}

          {/* Add Column */}
          <div style={bs.addColumn}>
            {showAddColumn ? (
              <div style={bs.addColForm}>
                <input
                  style={bs.newTaskInput}
                  value={newColTitle}
                  onChange={e => setNewColTitle(e.target.value)}
                  placeholder="Column name..."
                  autoFocus
                  onKeyDown={e => { if (e.key === 'Enter') addColumn(); if (e.key === 'Escape') setShowAddColumn(false); }}
                />
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <button style={bs.addTaskBtn} onClick={addColumn}>Add</button>
                  <button style={bs.cancelTaskBtn} onClick={() => setShowAddColumn(false)}>Cancel</button>
                </div>
              </div>
            ) : (
              <button style={bs.addColBtn} onClick={() => setShowAddColumn(true)}>
                <Plus size={16} /> Add column
              </button>
            )}
          </div>
        </div>

        <DragOverlay>
          {activeTask && <TaskCard task={activeTask} onClick={() => {}} />}
        </DragOverlay>
      </DndContext>

      {/* Task Modal */}
      {selectedTask && (
        <TaskModal
          task={selectedTask}
          members={members}
          onClose={() => setSelectedTask(null)}
          onUpdate={updateTask}
          onDelete={deleteTask}
        />
      )}

      {/* Members Modal */}
      {showMembers && (
        <div style={bs.overlay} onClick={() => setShowMembers(false)}>
          <div style={{ ...bs.memberModal }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#1e293b' }}>Team Members</h2>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }} onClick={() => setShowMembers(false)}>
                <X size={20} />
              </button>
            </div>
            <h4 style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', margin: '0 0 10px', textTransform: 'uppercase', letterSpacing: 1 }}>Current Members</h4>
            {members.map(m => (
              <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#ede9fe', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{m.avatar}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#1e293b' }}>{m.name}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>{m.email}</div>
                </div>
                <span style={{ fontSize: 11, color: '#6366f1', fontWeight: 600, background: '#ede9fe', padding: '2px 8px', borderRadius: 20 }}>{m.role}</span>
              </div>
            ))}
            <h4 style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', margin: '20px 0 10px', textTransform: 'uppercase', letterSpacing: 1 }}>Add Member</h4>
            {allUsers.filter(u => !members.find(m => m.id === u.id)).map(u => (
              <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#f1f5f9', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{u.avatar}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#1e293b' }}>{u.name}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>{u.email}</div>
                </div>
                <button onClick={() => addMember(u.id)} style={{ background: '#6366f1', color: '#fff', border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <UserPlus size={12} /> Add
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const bs: Record<string, React.CSSProperties> = {
  page: { display: 'flex', flexDirection: 'column', height: '100vh', background: '#f1f5f9', fontFamily: "'Inter', -apple-system, sans-serif", overflow: 'hidden' },
  topbar: { background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '12px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 },
  topLeft: { display: 'flex', alignItems: 'center', gap: 12 },
  backBtn: { background: 'none', border: '1.5px solid #e2e8f0', borderRadius: 8, cursor: 'pointer', color: '#64748b', padding: '6px 10px', display: 'flex', alignItems: 'center' },
  colorDot: { width: 12, height: 12, borderRadius: '50%', flexShrink: 0 },
  projectName: { fontSize: 17, fontWeight: 700, color: '#1e293b', margin: 0 },
  projectDesc: { fontSize: 12, color: '#94a3b8', margin: 0 },
  topRight: { display: 'flex', alignItems: 'center', gap: 10 },
  memberAvatars: { display: 'flex', alignItems: 'center' },
  miniAvatar: { width: 28, height: 28, borderRadius: '50%', background: '#ede9fe', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #fff', position: 'relative' },
  headerBtn: { display: 'flex', alignItems: 'center', gap: 6, background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 13, fontWeight: 500, color: '#374151' },
  userInfo: { width: 32, height: 32, borderRadius: '50%', background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, cursor: 'default' },
  board: { display: 'flex', gap: 20, padding: '20px 24px', overflowX: 'auto', flex: 1, alignItems: 'flex-start' },
  column: { width: 300, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 8 },
  colHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 2px' },
  colDot: { width: 10, height: 10, borderRadius: '50%' },
  colTitle: { fontSize: 14, fontWeight: 700, color: '#1e293b' },
  colCount: { fontSize: 12, fontWeight: 600, color: '#94a3b8', background: '#f1f5f9', padding: '1px 7px', borderRadius: 20 },
  colMenuBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 4, display: 'flex', borderRadius: 6 },
  newTaskForm: { background: '#fff', borderRadius: 10, padding: 10, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', gap: 8 },
  newTaskInput: { padding: '8px 10px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', fontFamily: 'inherit', width: '100%', boxSizing: 'border-box' },
  addTaskBtn: { padding: '6px 14px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  cancelTaskBtn: { padding: '6px 12px', background: 'none', border: '1.5px solid #e2e8f0', borderRadius: 8, cursor: 'pointer', fontSize: 13, color: '#64748b', fontWeight: 600 },
  addTaskTrigger: { display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', fontSize: 13, fontWeight: 500, borderRadius: 8, width: '100%', transition: 'background 0.15s' },
  addColumn: { width: 240, flexShrink: 0 },
  addColBtn: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', background: 'rgba(255,255,255,0.6)', border: '2px dashed #cbd5e1', borderRadius: 12, cursor: 'pointer', color: '#64748b', fontSize: 14, fontWeight: 600, width: '100%' },
  addColForm: { background: '#fff', borderRadius: 12, padding: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1500 },
  memberModal: { background: '#fff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 440, maxHeight: '80vh', overflowY: 'auto', boxShadow: '0 25px 50px rgba(0,0,0,0.2)' },
};

const colStyles: Record<string, React.CSSProperties> = {
  taskList: {},
};
