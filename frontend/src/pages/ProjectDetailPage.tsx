import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { projectsApi, tasksApi } from '../api'
import type { Task, TaskStatus } from '../types'
import { Button, EmptyState, ErrorMessage, FullPageSpinner } from '../components/ui'
import { TaskCard } from '../components/TaskCard'
import { TaskModal } from '../components/TaskModal'

const STATUS_FILTERS: { value: TaskStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done', label: 'Done' },
]

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all')
  const [showTaskModal, setShowTaskModal] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)
  const [showEditProject, setShowEditProject] = useState(false)
  const [projectName, setProjectName] = useState('')

  const { data: project, isLoading, isError } = useQuery({
    queryKey: ['project', id],
    queryFn: () => projectsApi.getById(id!),
    enabled: !!id,
  })

  const deleteMut = useMutation({
    mutationFn: (taskId: string) => tasksApi.delete(taskId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', id] })
      setDeletingTask(null)
    },
  })

  const updateProjectMut = useMutation({
    mutationFn: () => projectsApi.update(id!, { name: projectName }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', id] })
      qc.invalidateQueries({ queryKey: ['projects'] })
      setShowEditProject(false)
    },
  })

  const deleteProjectMut = useMutation({
    mutationFn: () => projectsApi.delete(id!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      navigate('/projects')
    },
  })

  if (isLoading) return <FullPageSpinner />
  if (isError || !project) return (
    <main style={{ padding: 32 }}>
      <ErrorMessage message="Project not found or you don't have access." />
    </main>
  )

  const tasks = project.tasks ?? []
  const filtered = statusFilter === 'all' ? tasks : tasks.filter(t => t.status === statusFilter)

  const counts = {
    all: tasks.length,
    todo: tasks.filter(t => t.status === 'todo').length,
    in_progress: tasks.filter(t => t.status === 'in_progress').length,
    done: tasks.filter(t => t.status === 'done').length,
  }

  return (
    <main style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px' }}>
      {/* Breadcrumb */}
      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 6 }}>
        <Link to="/projects" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}
          onMouseOver={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
          onMouseOut={e => (e.currentTarget.style.color = 'var(--text-muted)')}
        >
          Projects
        </Link>
        <span>/</span>
        <span style={{ color: 'var(--text-secondary)' }}>{project.name}</span>
      </div>

      {/* Project header */}
      <div style={{ marginBottom: 32 }}>
        {showEditProject ? (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
            <input
              value={projectName}
              onChange={e => setProjectName(e.target.value)}
              autoFocus
              style={{
                background: 'var(--bg-elevated)', border: '1px solid var(--accent)',
                borderRadius: 'var(--radius)', padding: '6px 12px',
                fontSize: 20, fontWeight: 700, color: 'var(--text-primary)',
                width: 300,
              }}
              onKeyDown={e => {
                if (e.key === 'Enter') updateProjectMut.mutate()
                if (e.key === 'Escape') setShowEditProject(false)
              }}
            />
            <Button size="sm" onClick={() => updateProjectMut.mutate()} loading={updateProjectMut.isPending}>Save</Button>
            <Button size="sm" variant="ghost" onClick={() => setShowEditProject(false)}>Cancel</Button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <h1
                style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', cursor: 'pointer' }}
                onClick={() => { setProjectName(project.name); setShowEditProject(true) }}
                title="Click to rename"
              >
                {project.name}
              </h1>
              {project.description && (
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 6 }}>{project.description}</p>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Button
                variant="danger"
                size="sm"
                onClick={() => { if (confirm('Delete this project and all its tasks?')) deleteProjectMut.mutate() }}
                loading={deleteProjectMut.isPending}
              >
                Delete Project
              </Button>
              <Button onClick={() => setShowTaskModal(true)}>+ Add Task</Button>
            </div>
          </div>
        )}
      </div>

      {/* Stats row */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 28, flexWrap: 'wrap' }}>
        {[
          { label: 'Total', value: counts.all },
          { label: 'To Do', value: counts.todo },
          { label: 'In Progress', value: counts.in_progress },
          { label: 'Done', value: counts.done },
        ].map(stat => (
          <div key={stat.label} style={{
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius)', padding: '12px 18px',
            minWidth: 90,
          }}>
            <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{stat.value}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
        {STATUS_FILTERS.map(f => (
          <button
            key={f.value}
            onClick={() => setStatusFilter(f.value)}
            style={{
              background: 'transparent', border: 'none',
              padding: '8px 14px', cursor: 'pointer',
              fontSize: 13, fontWeight: statusFilter === f.value ? 600 : 400,
              color: statusFilter === f.value ? 'var(--accent)' : 'var(--text-secondary)',
              borderBottom: `2px solid ${statusFilter === f.value ? 'var(--accent)' : 'transparent'}`,
              marginBottom: -1,
              transition: 'color 0.15s',
            }}
          >
            {f.label}{' '}
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {counts[f.value]}
            </span>
          </button>
        ))}
      </div>

      {/* Tasks */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={statusFilter === 'all' ? '📭' : '🔍'}
          title={statusFilter === 'all' ? 'No tasks yet' : `No ${statusFilter.replace('_', ' ')} tasks`}
          description={
            statusFilter === 'all'
              ? 'Add your first task to get started.'
              : 'Try a different filter or add new tasks.'
          }
          action={statusFilter === 'all'
            ? <Button onClick={() => setShowTaskModal(true)}>+ Add Task</Button>
            : undefined
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              projectId={id!}
              onEdit={(t) => setEditingTask(t)}
              onDelete={(t) => setDeletingTask(t)}
            />
          ))}
        </div>
      )}

      {/* Task create/edit modal */}
      {(showTaskModal || editingTask) && (
        <TaskModal
          projectId={id!}
          task={editingTask}
          onClose={() => { setShowTaskModal(false); setEditingTask(null) }}
        />
      )}

      {/* Delete task confirm */}
      {deletingTask && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 100,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 24, backdropFilter: 'blur(4px)',
          }}
          onClick={e => { if (e.target === e.currentTarget) setDeletingTask(null) }}
        >
          <div className="animate-slide-in" style={{
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)', padding: 28, maxWidth: 380, width: '100%',
          }}>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 10 }}>Delete task?</h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 24 }}>
              "<strong style={{ color: 'var(--text-primary)' }}>{deletingTask.title}</strong>" will be permanently deleted.
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <Button variant="ghost" onClick={() => setDeletingTask(null)}>Cancel</Button>
              <Button
                variant="danger"
                loading={deleteMut.isPending}
                onClick={() => deleteMut.mutate(deletingTask.id)}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
