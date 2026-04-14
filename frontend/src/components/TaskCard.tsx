import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { tasksApi } from '../api'
import type { Task, TaskStatus } from '../types'
import { StatusBadge, PriorityBadge } from './ui'

interface TaskCardProps {
  task: Task
  projectId: string
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

const STATUS_CYCLE: TaskStatus[] = ['todo', 'in_progress', 'done']

export function TaskCard({ task, projectId, onEdit, onDelete }: TaskCardProps) {
  const qc = useQueryClient()
  const [optimisticStatus, setOptimisticStatus] = useState<TaskStatus | null>(null)

  const displayStatus = optimisticStatus ?? task.status

  const updateMut = useMutation({
    mutationFn: (status: TaskStatus) => tasksApi.update(task.id, { status }),
    onMutate: (status) => {
      setOptimisticStatus(status)
    },
    onSuccess: () => {
      setOptimisticStatus(null)
      qc.invalidateQueries({ queryKey: ['project', projectId] })
      qc.invalidateQueries({ queryKey: ['tasks', projectId] })
    },
    onError: () => {
      // Revert optimistic update
      setOptimisticStatus(null)
    },
  })

  function cycleStatus() {
    const idx = STATUS_CYCLE.indexOf(displayStatus)
    const next = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length]
    updateMut.mutate(next)
  }

  return (
    <div
      className="animate-fade-in"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        padding: '14px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        transition: 'border-color 0.15s, box-shadow 0.15s',
        cursor: 'default',
      }}
      onMouseOver={e => (e.currentTarget.style.borderColor = 'var(--border-hover)')}
      onMouseOut={e => (e.currentTarget.style.borderColor = 'var(--border)')}
    >
      {/* Top row: title + actions */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <span style={{
          fontSize: 14, fontWeight: 500,
          color: displayStatus === 'done' ? 'var(--text-muted)' : 'var(--text-primary)',
          textDecoration: displayStatus === 'done' ? 'line-through' : 'none',
          flex: 1,
          lineHeight: 1.4,
        }}>
          {task.title}
        </span>

        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          <ActionBtn title="Edit task" onClick={() => onEdit(task)}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </ActionBtn>
          <ActionBtn title="Delete task" onClick={() => onDelete(task)} danger>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
              <path d="M10 11v6M14 11v6"/>
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
            </svg>
          </ActionBtn>
        </div>
      </div>

      {task.description && (
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          {task.description}
        </p>
      )}

      {/* Bottom row: badges + due date */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <button
          onClick={cycleStatus}
          title="Click to cycle status"
          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
        >
          <StatusBadge status={displayStatus} />
        </button>
        <PriorityBadge priority={task.priority} />

        {task.due_date && (
          <span style={{
            fontSize: 11, color: 'var(--text-muted)',
            fontFamily: 'var(--font-mono)',
            marginLeft: 'auto',
          }}>
            {format(new Date(task.due_date), 'MMM d')}
          </span>
        )}
      </div>
    </div>
  )
}

function ActionBtn({ children, onClick, title, danger }: {
  children: React.ReactNode
  onClick: () => void
  title: string
  danger?: boolean
}) {
  const [hovered, setHovered] = useState(false)
  return (
    <button
      onClick={onClick}
      title={title}
      onMouseOver={() => setHovered(true)}
      onMouseOut={() => setHovered(false)}
      style={{
        background: hovered ? (danger ? 'var(--danger-dim)' : 'var(--bg-elevated)') : 'transparent',
        border: 'none',
        borderRadius: 6,
        padding: '4px 5px',
        color: hovered ? (danger ? 'var(--danger)' : 'var(--text-primary)') : 'var(--text-muted)',
        cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.12s',
      }}
    >
      {children}
    </button>
  )
}
