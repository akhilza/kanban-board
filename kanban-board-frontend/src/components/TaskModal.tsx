import React, { useEffect, useState } from 'react';
import { Task, Comment, User, Priority, ProjectMember } from '../types';
import { tasksApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { X, Trash2, Calendar, AlertCircle, MessageSquare, UserPlus, UserMinus, Edit3, Check } from 'lucide-react';
import { format } from 'date-fns';

interface Props {
  task: Task;
  members: ProjectMember[];
  onClose: () => void;
  onUpdate: (task: Task) => void;
  onDelete: (id: string) => void;
}

const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'urgent'];
const PRIORITY_COLORS: Record<Priority, string> = {
  low: '#64748b', medium: '#0284c7', high: '#d97706', urgent: '#dc2626',
};

export default function TaskModal({ task, members, onClose, onUpdate, onDelete }: Props) {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: task.title,
    description: task.description || '',
    priority: task.priority,
    due_date: task.due_date ? task.due_date.split('T')[0] : '',
  });
  const [saving, setSaving] = useState(false);
  const [postingComment, setPostingComment] = useState(false);

  useEffect(() => {
    loadComments();
  }, [task.id]);

  const loadComments = async () => {
    try {
      const res = await tasksApi.getComments(task.id);
      setComments(res.data);
    } catch (e) {}
  };

  const saveEdit = async () => {
    setSaving(true);
    try {
      const res = await tasksApi.update(task.id, editForm);
      onUpdate(res.data);
      setEditing(false);
    } catch (e) {}
    setSaving(false);
  };

  const postComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setPostingComment(true);
    try {
      const res = await tasksApi.addComment(task.id, newComment.trim());
      setComments(c => [...c, res.data]);
      setNewComment('');
    } catch (e) {}
    setPostingComment(false);
  };

  const toggleAssign = async (memberId: string) => {
    const isAssigned = task.assignees.some(a => a.id === memberId);
    try {
      if (isAssigned) {
        await tasksApi.unassign(task.id, memberId);
        onUpdate({ ...task, assignees: task.assignees.filter(a => a.id !== memberId) });
      } else {
        const res = await tasksApi.assign(task.id, memberId);
        onUpdate({ ...task, assignees: res.data.assignees });
      }
    } catch (e) {}
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await tasksApi.delete(task.id);
      onDelete(task.id);
      onClose();
    } catch (e) {}
  };

  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={s.modal} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={s.header}>
          <span style={{ ...s.priorityTag, color: PRIORITY_COLORS[task.priority] }}>
            {task.priority.toUpperCase()}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button style={s.iconBtn} onClick={() => setEditing(v => !v)} title="Edit">
              <Edit3 size={16} />
            </button>
            <button style={{ ...s.iconBtn, color: '#dc2626' }} onClick={handleDelete} title="Delete">
              <Trash2 size={16} />
            </button>
            <button style={s.iconBtn} onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div style={s.body}>
          {/* Left column */}
          <div style={s.left}>
            {editing ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input
                  style={s.input}
                  value={editForm.title}
                  onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="Task title"
                />
                <textarea
                  style={{ ...s.input, minHeight: 80, resize: 'vertical' }}
                  value={editForm.description}
                  onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Description..."
                />
                <div style={{ display: 'flex', gap: 10 }}>
                  <select
                    style={{ ...s.input, flex: 1 }}
                    value={editForm.priority}
                    onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as Priority }))}
                  >
                    {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                  </select>
                  <input
                    type="date"
                    style={{ ...s.input, flex: 1 }}
                    value={editForm.due_date}
                    onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value }))}
                  />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button style={s.cancelBtn} onClick={() => setEditing(false)}>Cancel</button>
                  <button style={s.saveBtn} onClick={saveEdit} disabled={saving}>
                    <Check size={14} /> {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2 style={s.taskTitle}>{task.title}</h2>
                {task.description && <p style={s.desc}>{task.description}</p>}
                <div style={s.meta}>
                  {task.due_date && (
                    <div style={s.metaItem}>
                      <Calendar size={14} color="#6366f1" />
                      <span>Due {format(new Date(task.due_date), 'MMM d, yyyy')}</span>
                    </div>
                  )}
                  <div style={s.metaItem}>
                    <AlertCircle size={14} color="#6366f1" />
                    <span>Created by {task.creator_name || 'Unknown'} {task.creator_avatar}</span>
                  </div>
                </div>
              </>
            )}

            {/* Comments */}
            <div style={s.section}>
              <h3 style={s.sectionTitle}><MessageSquare size={15} /> Comments ({comments.length})</h3>
              <div style={s.comments}>
                {comments.map(c => (
                  <div key={c.id} style={s.comment}>
                    <div style={s.commentAvatar}>{c.user_avatar}</div>
                    <div style={s.commentBody}>
                      <div style={s.commentMeta}>
                        <strong style={{ fontSize: 13 }}>{c.user_name}</strong>
                        <span style={{ fontSize: 11, color: '#94a3b8' }}>
                          {format(new Date(c.created_at), 'MMM d, h:mm a')}
                        </span>
                      </div>
                      <p style={s.commentText}>{c.content}</p>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={postComment} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <input
                  style={{ ...s.input, flex: 1 }}
                  value={newComment}
                  onChange={e => setNewComment(e.target.value)}
                  placeholder="Write a comment..."
                />
                <button type="submit" style={s.saveBtn} disabled={postingComment || !newComment.trim()}>
                  {postingComment ? '...' : 'Post'}
                </button>
              </form>
            </div>
          </div>

          {/* Right column - Assignees */}
          <div style={s.right}>
            <h3 style={s.sectionTitle}><UserPlus size={15} /> Assignees</h3>
            <div style={s.assigneeList}>
              {members.map(m => {
                const assigned = task.assignees.some(a => a.id === m.id);
                return (
                  <div
                    key={m.id}
                    style={{ ...s.memberRow, background: assigned ? '#f0fdf4' : '#fff', borderColor: assigned ? '#bbf7d0' : '#e2e8f0' }}
                    onClick={() => toggleAssign(m.id)}
                  >
                    <div style={s.memberAvatar}>{m.avatar}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#1e293b' }}>{m.name}</div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>{m.role}</div>
                    </div>
                    {assigned ? (
                      <UserMinus size={14} color="#16a34a" />
                    ) : (
                      <UserPlus size={14} color="#94a3b8" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: 20 },
  modal: { background: '#fff', borderRadius: 20, width: '100%', maxWidth: 760, maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #f1f5f9' },
  priorityTag: { fontSize: 11, fontWeight: 700, letterSpacing: 1 },
  iconBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', display: 'flex', padding: 6, borderRadius: 8 },
  body: { display: 'flex', gap: 0, flex: 1, overflow: 'hidden' },
  left: { flex: 1, padding: '20px 24px', overflowY: 'auto', borderRight: '1px solid #f1f5f9' },
  right: { width: 220, padding: '20px 16px', overflowY: 'auto', flexShrink: 0 },
  taskTitle: { fontSize: 20, fontWeight: 700, color: '#1e293b', margin: '0 0 10px', lineHeight: 1.3 },
  desc: { fontSize: 14, color: '#475569', margin: '0 0 16px', lineHeight: 1.6 },
  meta: { display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 },
  metaItem: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#475569' },
  section: { marginTop: 24 },
  sectionTitle: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 700, color: '#374151', margin: '0 0 12px' },
  comments: { display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 250, overflowY: 'auto' },
  comment: { display: 'flex', gap: 10 },
  commentAvatar: { width: 30, height: 30, borderRadius: '50%', background: '#ede9fe', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  commentBody: { flex: 1 },
  commentMeta: { display: 'flex', gap: 8, alignItems: 'center', marginBottom: 2 },
  commentText: { fontSize: 13, color: '#374151', margin: 0, lineHeight: 1.5 },
  assigneeList: { display: 'flex', flexDirection: 'column', gap: 8 },
  memberRow: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 10, border: '1.5px solid', cursor: 'pointer', transition: 'all 0.15s' },
  memberAvatar: { width: 28, height: 28, borderRadius: '50%', background: '#ede9fe', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  input: { padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, color: '#1e293b', outline: 'none', fontFamily: 'inherit', width: '100%', boxSizing: 'border-box' },
  cancelBtn: { padding: '8px 16px', border: '1.5px solid #e2e8f0', borderRadius: 8, background: '#fff', color: '#64748b', cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  saveBtn: { display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#6366f1', border: 'none', borderRadius: 8, color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 },
};
