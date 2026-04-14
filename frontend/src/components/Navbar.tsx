import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <nav style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 24px', height: 56,
      background: 'var(--bg-card)',
      borderBottom: '1px solid var(--border)',
      position: 'sticky', top: 0, zIndex: 50,
    }}>
      <Link to="/projects" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{
          width: 28, height: 28, borderRadius: 7,
          background: 'var(--accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14, fontWeight: 700, color: '#fff',
        }}>T</span>
        <span style={{ fontWeight: 600, fontSize: 15, letterSpacing: '-0.01em' }}>TaskFlow</span>
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <span style={{
          fontSize: 13, color: 'var(--text-secondary)',
          fontFamily: 'var(--font-mono)',
        }}>
          {user?.name}
        </span>
        <button
          onClick={handleLogout}
          style={{
            background: 'transparent',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '5px 12px',
            fontSize: 13,
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}
          onMouseOver={e => {
            ;(e.target as HTMLButtonElement).style.borderColor = 'var(--danger)'
            ;(e.target as HTMLButtonElement).style.color = 'var(--danger)'
          }}
          onMouseOut={e => {
            ;(e.target as HTMLButtonElement).style.borderColor = 'var(--border)'
            ;(e.target as HTMLButtonElement).style.color = 'var(--text-secondary)'
          }}
        >
          Sign out
        </button>
      </div>
    </nav>
  )
}
