import type { ReactNode } from 'react'
import type { TaskStatus, Priority } from '../types'

// ── Spinner ───────────────────────────────────────────────────────────────────
export function Spinner({ size = 20 }: { size?: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        border: `2px solid var(--border)`,
        borderTopColor: 'var(--accent)',
        borderRadius: '50%',
        animation: 'spin 0.7s linear infinite',
        flexShrink: 0,
      }}
    />
  )
}

export function FullPageSpinner() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, minHeight: '60vh' }}>
      <Spinner size={32} />
    </div>
  )
}

// ── Badge ─────────────────────────────────────────────────────────────────────
const statusConfig: Record<TaskStatus, { label: string; color: string; bg: string }> = {
  todo:        { label: 'To Do',       color: 'var(--text-secondary)', bg: 'var(--bg-elevated)' },
  in_progress: { label: 'In Progress', color: 'var(--warning)',        bg: 'var(--warning-dim)' },
  done:        { label: 'Done',        color: 'var(--success)',        bg: 'var(--success-dim)' },
}

const priorityConfig: Record<Priority, { label: string; color: string; bg: string }> = {
  low:    { label: 'Low',    color: 'var(--text-secondary)', bg: 'var(--bg-elevated)' },
  medium: { label: 'Medium', color: 'var(--warning)',        bg: 'var(--warning-dim)' },
  high:   { label: 'High',   color: 'var(--danger)',         bg: 'var(--danger-dim)'  },
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  const cfg = statusConfig[status]
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '2px 8px', borderRadius: 20,
      fontSize: 11, fontWeight: 500, letterSpacing: '0.03em',
      color: cfg.color, background: cfg.bg,
      fontFamily: 'var(--font-mono)',
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: cfg.color, flexShrink: 0 }} />
      {cfg.label}
    </span>
  )
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const cfg = priorityConfig[priority]
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 8px', borderRadius: 20,
      fontSize: 11, fontWeight: 500, letterSpacing: '0.03em',
      color: cfg.color, background: cfg.bg,
      fontFamily: 'var(--font-mono)',
    }}>
      {cfg.label}
    </span>
  )
}

// ── Empty State ───────────────────────────────────────────────────────────────
export function EmptyState({ icon, title, description, action }: {
  icon: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '60px 24px', textAlign: 'center',
      gap: 12,
    }}>
      <span style={{ fontSize: 40 }}>{icon}</span>
      <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>{title}</h3>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', maxWidth: 320 }}>{description}</p>
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  )
}

// ── Error Message ─────────────────────────────────────────────────────────────
export function ErrorMessage({ message }: { message: string }) {
  return (
    <div style={{
      padding: '12px 16px', borderRadius: 'var(--radius)',
      background: 'var(--danger-dim)',
      border: '1px solid rgba(245,95,95,0.2)',
      color: 'var(--danger)', fontSize: 14,
    }}>
      {message}
    </div>
  )
}

// ── Button ────────────────────────────────────────────────────────────────────
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
  loading?: boolean
  children: ReactNode
}

export function Button({ variant = 'primary', size = 'md', loading, children, style, disabled, ...props }: ButtonProps) {
  const base: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
    borderRadius: 'var(--radius)', fontWeight: 500, transition: 'all 0.15s',
    cursor: disabled || loading ? 'not-allowed' : 'pointer',
    opacity: disabled || loading ? 0.6 : 1,
    border: '1px solid transparent',
    fontSize: size === 'sm' ? 13 : 14,
    padding: size === 'sm' ? '5px 12px' : '8px 16px',
  }

  const variants: Record<string, React.CSSProperties> = {
    primary: { background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' },
    ghost: { background: 'transparent', color: 'var(--text-secondary)', borderColor: 'var(--border)' },
    danger: { background: 'var(--danger-dim)', color: 'var(--danger)', borderColor: 'rgba(245,95,95,0.3)' },
  }

  return (
    <button style={{ ...base, ...variants[variant], ...style }} disabled={disabled || loading} {...props}>
      {loading && <Spinner size={14} />}
      {children}
    </button>
  )
}

// ── Input ────────────────────────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export function Input({ label, error, style, ...props }: InputProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {label && <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>{label}</label>}
      <input
        style={{
          background: 'var(--bg-elevated)',
          border: `1px solid ${error ? 'var(--danger)' : 'var(--border)'}`,
          borderRadius: 'var(--radius)',
          padding: '8px 12px',
          fontSize: 14,
          color: 'var(--text-primary)',
          width: '100%',
          transition: 'border-color 0.15s',
          ...style,
        }}
        {...props}
      />
      {error && <span style={{ fontSize: 12, color: 'var(--danger)' }}>{error}</span>}
    </div>
  )
}

export function Textarea({ label, error, style, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {label && <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>{label}</label>}
      <textarea
        style={{
          background: 'var(--bg-elevated)',
          border: `1px solid ${error ? 'var(--danger)' : 'var(--border)'}`,
          borderRadius: 'var(--radius)',
          padding: '8px 12px',
          fontSize: 14,
          color: 'var(--text-primary)',
          width: '100%',
          resize: 'vertical',
          minHeight: 80,
          ...style,
        }}
        {...props}
      />
      {error && <span style={{ fontSize: 12, color: 'var(--danger)' }}>{error}</span>}
    </div>
  )
}

export function Select({ label, error, style, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {label && <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>{label}</label>}
      <select
        style={{
          background: 'var(--bg-elevated)',
          border: `1px solid ${error ? 'var(--danger)' : 'var(--border)'}`,
          borderRadius: 'var(--radius)',
          padding: '8px 12px',
          fontSize: 14,
          color: 'var(--text-primary)',
          width: '100%',
          ...style,
        }}
        {...props}
      >
        {children}
      </select>
      {error && <span style={{ fontSize: 12, color: 'var(--danger)' }}>{error}</span>}
    </div>
  )
}
