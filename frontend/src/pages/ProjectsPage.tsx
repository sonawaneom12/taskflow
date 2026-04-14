import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow } from 'date-fns'
import { projectsApi } from '../api'
import { Button, Input, Textarea, EmptyState, ErrorMessage, FullPageSpinner } from '../components/ui'

export function ProjectsPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [formError, setFormError] = useState('')

  const { data, isLoading, isError } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectsApi.list(),
  })

  const createMut = useMutation({
    mutationFn: () => projectsApi.create({ name, description: description || undefined }),
    onSuccess: (project) => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      setShowCreate(false)
      setName('')
      setDescription('')
      navigate(`/projects/${project.id}`)
    },
    onError: (err: any) => setFormError(err.response?.data?.error ?? 'Failed to create project'),
  })

  function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    if (!name.trim()) { setFormError('Name is required'); return }
    createMut.mutate()
  }

  if (isLoading) return <FullPageSpinner />

  if (isError) return (
    <main style={{ padding: 32 }}>
      <ErrorMessage message="Failed to load projects. Please refresh." />
    </main>
  )

  const projects = data?.data ?? []

  return (
    <main style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32, gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em' }}>Projects</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
            {data?.total ?? 0} project{data?.total !== 1 ? 's' : ''}
          </p>
        </div>
        <Button onClick={() => setShowCreate(v => !v)}>
          {showCreate ? 'Cancel' : '+ New Project'}
        </Button>
      </div>

      {/* Create form */}
      {showCreate && (
        <div
          className="animate-fade-in"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            padding: 24,
            marginBottom: 24,
          }}
        >
          <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 18 }}>New Project</h2>
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Input
              label="Name *"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="My Awesome Project"
              autoFocus
            />
            <Textarea
              label="Description"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="What is this project about? (optional)"
            />
            {formError && <ErrorMessage message={formError} />}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <Button variant="ghost" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button type="submit" loading={createMut.isPending}>Create Project</Button>
            </div>
          </form>
        </div>
      )}

      {/* Projects grid */}
      {projects.length === 0 ? (
        <EmptyState
          icon="📋"
          title="No projects yet"
          description="Create your first project to start organizing tasks."
          action={<Button onClick={() => setShowCreate(true)}>+ New Project</Button>}
        />
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: 16,
        }}>
          {projects.map(project => (
            <div
              key={project.id}
              className="animate-fade-in"
              onClick={() => navigate(`/projects/${project.id}`)}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                padding: '20px 22px',
                cursor: 'pointer',
                transition: 'border-color 0.15s, transform 0.15s',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
              onMouseOver={e => {
                e.currentTarget.style.borderColor = 'var(--accent)'
                e.currentTarget.style.transform = 'translateY(-1px)'
              }}
              onMouseOut={e => {
                e.currentTarget.style.borderColor = 'var(--border)'
                e.currentTarget.style.transform = 'none'
              }}
            >
              <div style={{
                width: 36, height: 36, borderRadius: 8,
                background: 'var(--accent-dim)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16,
              }}>
                {project.name[0].toUpperCase()}
              </div>

              <div>
                <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>{project.name}</h3>
                {project.description && (
                  <p style={{
                    fontSize: 13, color: 'var(--text-secondary)',
                    overflow: 'hidden', display: '-webkit-box',
                    WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                  }}>
                    {project.description}
                  </p>
                )}
              </div>

              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
                Created {formatDistanceToNow(new Date(project.created_at), { addSuffix: true })}
              </p>
            </div>
          ))}
        </div>
      )}
    </main>
  )
}
