import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { projectsApi } from '../api';
import { Project } from '../types';
import { Plus, Kanban, LogOut, Users, CheckSquare, FolderOpen, Trash2, X } from 'lucide-react';

const COLOR_OPTIONS = [
  '#6366f1','#8b5cf6','#ec4899','#ef4444','#f59e0b',
  '#10b981','#3b82f6','#06b6d4','#84cc16','#f97316',
];

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', color: '#6366f1' });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await projectsApi.getAll();
      setProjects(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name) return;
    setCreating(true);
    try {
      await projectsApi.create(form);
      setShowModal(false);
      setForm({ name: '', description: '', color: '#6366f1' });
      fetchProjects();
    } catch (e) {
      console.error(e);
    } finally {
      setCreating(false);
    }
  };

  const deleteProject = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this project and all its tasks?')) return;
    try {
      await projectsApi.delete(id);
      setProjects(p => p.filter(pr => pr.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div style={styles.page}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <div style={styles.sidebarLogo}>
          <Kanban size={24} color="#fff" />
          <span style={styles.sidebarLogoText}>KanbanPro</span>
        </div>
        <div style={styles.sidebarUser}>
          <div style={styles.userAvatar}>{user?.avatar}</div>
          <div>
            <div style={styles.userName}>{user?.name}</div>
            <div style={styles.userEmail}>{user?.email}</div>
          </div>
        </div>
        <nav style={styles.nav}>
          <div style={{ ...styles.navItem, background: 'rgba(255,255,255,0.15)' }}>
            <FolderOpen size={18} />
            <span>Projects</span>
          </div>
        </nav>
        <button style={styles.logoutBtn} onClick={logout}>
          <LogOut size={16} />
          <span>Sign out</span>
        </button>
      </aside>

      {/* Main */}
      <main style={styles.main}>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>My Projects</h1>
            <p style={styles.subtitle}>{projects.length} project{projects.length !== 1 ? 's' : ''} total</p>
          </div>
          <button style={styles.newBtn} onClick={() => setShowModal(true)}>
            <Plus size={18} />
            New Project
          </button>
        </div>

        {loading ? (
          <div style={styles.loading}>Loading projects...</div>
        ) : projects.length === 0 ? (
          <div style={styles.empty}>
            <FolderOpen size={64} color="#cbd5e1" />
            <h3 style={{ color: '#64748b', marginTop: 16 }}>No projects yet</h3>
            <p style={{ color: '#94a3b8' }}>Create your first project to get started</p>
            <button style={{ ...styles.newBtn, marginTop: 20 }} onClick={() => setShowModal(true)}>
              <Plus size={18} /> Create Project
            </button>
          </div>
        ) : (
          <div style={styles.grid}>
            {projects.map(p => (
              <div key={p.id} style={styles.card} onClick={() => navigate(`/project/${p.id}`)}>
                <div style={{ ...styles.cardBar, background: p.color }} />
                <div style={styles.cardBody}>
                  <div style={styles.cardTop}>
                    <div style={{ ...styles.colorDot, background: p.color }} />
                    <button
                      style={styles.deleteBtn}
                      onClick={e => deleteProject(p.id, e)}
                      title="Delete project"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <h3 style={styles.cardTitle}>{p.name}</h3>
                  {p.description && <p style={styles.cardDesc}>{p.description}</p>}
                  <div style={styles.cardStats}>
                    <span style={styles.stat}><Users size={13} /> {p.member_count || 1}</span>
                    <span style={styles.stat}><CheckSquare size={13} /> {p.task_count || 0} tasks</span>
                    <span style={{ ...styles.roleBadge, background: p.my_role === 'owner' ? '#ede9fe' : '#f0fdf4', color: p.my_role === 'owner' ? '#7c3aed' : '#166534' }}>
                      {p.my_role}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            <div style={styles.addCard} onClick={() => setShowModal(true)}>
              <Plus size={32} color="#94a3b8" />
              <span style={{ color: '#94a3b8', marginTop: 8, fontSize: 14 }}>New Project</span>
            </div>
          </div>
        )}
      </main>

      {/* Create Modal */}
      {showModal && (
        <div style={styles.overlay} onClick={() => setShowModal(false)}>
          <div style={styles.modal} onClick={e => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>New Project</h2>
              <button style={styles.closeBtn} onClick={() => setShowModal(false)}><X size={20} /></button>
            </div>
            <form onSubmit={createProject} style={styles.form}>
              <div style={styles.field}>
                <label style={styles.label}>Project Name *</label>
                <input
                  style={styles.input}
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Marketing Campaign"
                  required autoFocus
                />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Description</label>
                <textarea
                  style={{ ...styles.input, minHeight: 80, resize: 'vertical' }}
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="What is this project about?"
                />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Color</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {COLOR_OPTIONS.map(c => (
                    <button
                      key={c}
                      type="button"
                      style={{
                        width: 28, height: 28, borderRadius: '50%',
                        background: c, border: form.color === c ? '3px solid #1e293b' : '3px solid transparent',
                        cursor: 'pointer',
                      }}
                      onClick={() => setForm(f => ({ ...f, color: c }))}
                    />
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" style={styles.cancelBtn} onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" style={styles.submitBtn} disabled={creating}>
                  {creating ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { display: 'flex', minHeight: '100vh', fontFamily: "'Inter', -apple-system, sans-serif", background: '#f8fafc' },
  sidebar: {
    width: 240, background: 'linear-gradient(180deg, #6366f1 0%, #4f46e5 100%)',
    display: 'flex', flexDirection: 'column', padding: '24px 16px', flexShrink: 0,
    position: 'sticky', top: 0, height: '100vh',
  },
  sidebarLogo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 },
  sidebarLogoText: { color: '#fff', fontWeight: 700, fontSize: 18 },
  sidebarUser: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32, padding: '12px', background: 'rgba(255,255,255,0.1)', borderRadius: 12 },
  userAvatar: { fontSize: 24, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  userName: { color: '#fff', fontWeight: 600, fontSize: 14 },
  userEmail: { color: 'rgba(255,255,255,0.65)', fontSize: 11 },
  nav: { flex: 1 },
  navItem: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10, color: '#fff', fontSize: 14, fontWeight: 500, cursor: 'pointer' },
  logoutBtn: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 10, color: '#fff', cursor: 'pointer', fontSize: 14, marginTop: 'auto' },
  main: { flex: 1, padding: '32px 40px', maxWidth: 1200, margin: '0 auto', width: '100%' },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32 },
  title: { fontSize: 28, fontWeight: 700, color: '#1e293b', margin: 0 },
  subtitle: { color: '#64748b', margin: '4px 0 0', fontSize: 15 },
  newBtn: { display: 'flex', alignItems: 'center', gap: 8, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 18px', fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  loading: { color: '#64748b', padding: 40, textAlign: 'center' },
  empty: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 80, color: '#64748b' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 },
  card: { background: '#fff', borderRadius: 16, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', cursor: 'pointer', transition: 'transform 0.15s, box-shadow 0.15s', position: 'relative' },
  cardBar: { height: 4 },
  cardBody: { padding: '16px 20px 20px' },
  cardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  colorDot: { width: 32, height: 32, borderRadius: 8 },
  deleteBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 4, borderRadius: 6, display: 'flex' },
  cardTitle: { fontSize: 16, fontWeight: 700, color: '#1e293b', margin: '0 0 6px' },
  cardDesc: { fontSize: 13, color: '#64748b', margin: '0 0 16px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
  cardStats: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  stat: { display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: '#64748b' },
  roleBadge: { fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, textTransform: 'capitalize' },
  addCard: { background: '#f8fafc', border: '2px dashed #e2e8f0', borderRadius: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 160, cursor: 'pointer', transition: 'border-color 0.15s' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal: { background: '#fff', borderRadius: 20, padding: 32, width: '100%', maxWidth: 480, boxShadow: '0 25px 50px rgba(0,0,0,0.2)' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 20, fontWeight: 700, color: '#1e293b', margin: 0 },
  closeBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', display: 'flex' },
  form: { display: 'flex', flexDirection: 'column', gap: 18 },
  field: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: '#374151' },
  input: { padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 14, color: '#1e293b', outline: 'none', fontFamily: 'inherit', width: '100%', boxSizing: 'border-box' },
  cancelBtn: { padding: '10px 20px', border: '1.5px solid #e2e8f0', borderRadius: 10, background: '#fff', color: '#64748b', cursor: 'pointer', fontSize: 14, fontWeight: 600 },
  submitBtn: { padding: '10px 20px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', border: 'none', borderRadius: 10, color: '#fff', cursor: 'pointer', fontSize: 14, fontWeight: 600 },
};
