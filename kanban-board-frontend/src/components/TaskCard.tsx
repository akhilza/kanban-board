import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Task, Priority } from '../types';
import { Calendar, AlertCircle, Clock, CheckCircle2, ArrowUp } from 'lucide-react';
import { format, isPast, isToday } from 'date-fns';

interface Props {
  task: Task;
  onClick: () => void;
}

const PRIORITY_CONFIG: Record<Priority, { color: string; bg: string; icon: React.ReactNode; label: string }> = {
  low: { color: '#64748b', bg: '#f1f5f9', icon: <ArrowUp size={11} style={{ transform: 'rotate(180deg)' }} />, label: 'Low' },
  medium: { color: '#0284c7', bg: '#e0f2fe', icon: <ArrowUp size={11} />, label: 'Medium' },
  high: { color: '#d97706', bg: '#fef3c7', icon: <AlertCircle size={11} />, label: 'High' },
  urgent: { color: '#dc2626', bg: '#fef2f2', icon: <AlertCircle size={11} />, label: 'Urgent' },
};

export default function TaskCard({ task, onClick }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task', task },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const priority = PRIORITY_CONFIG[task.priority];

  const dueDate = task.due_date ? new Date(task.due_date) : null;
  const isOverdue = dueDate && isPast(dueDate) && !isToday(dueDate);
  const isDueToday = dueDate && isToday(dueDate);

  return (
    <div
      ref={setNodeRef}
      style={{ ...cardStyles.card, ...style, cursor: isDragging ? 'grabbing' : 'pointer' }}
      onClick={onClick}
      {...attributes}
      {...listeners}
    >
      {/* Priority badge */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <span style={{ ...cardStyles.priorityBadge, color: priority.color, background: priority.bg }}>
          {priority.icon}
          {priority.label}
        </span>
      </div>

      {/* Title */}
      <p style={cardStyles.title}>{task.title}</p>

      {/* Description preview */}
      {task.description && (
        <p style={cardStyles.desc}>{task.description}</p>
      )}

      {/* Footer */}
      <div style={cardStyles.footer}>
        {/* Due date */}
        {dueDate && (
          <span style={{
            ...cardStyles.dueDate,
            color: isOverdue ? '#dc2626' : isDueToday ? '#d97706' : '#64748b',
            background: isOverdue ? '#fef2f2' : isDueToday ? '#fef3c7' : '#f8fafc',
          }}>
            {isOverdue ? <AlertCircle size={11} /> : isDueToday ? <Clock size={11} /> : <Calendar size={11} />}
            {isOverdue ? 'Overdue' : isDueToday ? 'Today' : format(dueDate, 'MMM d')}
          </span>
        )}

        {/* Assignees */}
        {task.assignees && task.assignees.length > 0 && (
          <div style={cardStyles.assignees}>
            {task.assignees.slice(0, 3).map((a, i) => (
              <div
                key={a.id}
                title={a.name}
                style={{
                  ...cardStyles.assigneeAvatar,
                  marginLeft: i > 0 ? -8 : 0,
                  zIndex: task.assignees.length - i,
                }}
              >
                {a.avatar || '👤'}
              </div>
            ))}
            {task.assignees.length > 3 && (
              <div style={{ ...cardStyles.assigneeAvatar, marginLeft: -8, background: '#e2e8f0', color: '#64748b', fontSize: 10, fontWeight: 700 }}>
                +{task.assignees.length - 3}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const cardStyles: Record<string, React.CSSProperties> = {
  card: {
    background: '#fff',
    borderRadius: 12,
    padding: '14px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
    border: '1px solid #f1f5f9',
    marginBottom: 8,
    userSelect: 'none',
    transition: 'box-shadow 0.15s',
  },
  priorityBadge: {
    display: 'inline-flex', alignItems: 'center', gap: 4,
    fontSize: 11, fontWeight: 600, padding: '2px 7px',
    borderRadius: 20,
  },
  title: { fontSize: 14, fontWeight: 600, color: '#1e293b', margin: '0 0 4px', lineHeight: 1.4 },
  desc: { fontSize: 12, color: '#64748b', margin: '0 0 10px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
  footer: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  dueDate: {
    display: 'inline-flex', alignItems: 'center', gap: 3,
    fontSize: 11, fontWeight: 500, padding: '2px 6px', borderRadius: 6,
  },
  assignees: { display: 'flex', alignItems: 'center' },
  assigneeAvatar: {
    width: 24, height: 24, borderRadius: '50%',
    background: '#ede9fe', fontSize: 13,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    border: '2px solid #fff', position: 'relative',
  },
};
