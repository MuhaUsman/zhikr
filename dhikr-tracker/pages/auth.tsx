import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import toast from 'react-hot-toast'
import { signIn, signUp, saveSession, getSession } from '../lib/auth'

export default function AuthPage() {
  const router = useRouter()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [pin, setPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (getSession()) router.replace('/')
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !pin) return
    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      toast.error('PIN must be exactly 4 digits')
      return
    }
    if (mode === 'register' && pin !== confirmPin) {
      toast.error('PINs do not match')
      return
    }

    setLoading(true)
    try {
      const fn = mode === 'login' ? signIn : signUp
      const { user, error } = await fn(username.trim(), pin)
      if (error) { toast.error(error); return }
      if (user) {
        saveSession(user)
        toast.success(`Welcome, ${user.username}! ✨`)
        router.push('/')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Head>
        <title>Dhikr Tracker — Sign In</title>
      </Head>
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        background: 'radial-gradient(ellipse at top, #1C2A38 0%, #0F1923 60%)',
      }}>
        {/* Decorative top border */}
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0,
          height: '3px',
          background: 'linear-gradient(90deg, transparent, #C9A84C, transparent)',
        }} />

        <div style={{ textAlign: 'center', marginBottom: '32px', animation: 'slide-up 0.5s ease' }}>
          <div className="arabic-display" style={{ fontSize: '2rem', marginBottom: '8px' }}>
            ﷽
          </div>
          <h1 style={{
            fontFamily: 'Amiri, serif',
            fontSize: '1.8rem',
            color: 'var(--gold)',
            marginBottom: '4px',
          }}>
            Dhikr Tracker
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Track your collective recitations
          </p>
        </div>

        <div className="card animate-slide-up" style={{ width: '100%', maxWidth: '380px' }}>
          {/* Tab switcher */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            background: 'rgba(0,0,0,0.3)',
            borderRadius: '10px',
            padding: '4px',
            marginBottom: '24px',
          }}>
            {(['login', 'register'] as const).map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className="btn"
                style={{
                  background: mode === m ? 'linear-gradient(135deg, var(--gold), var(--gold-dim))' : 'transparent',
                  color: mode === m ? 'var(--navy)' : 'var(--text-secondary)',
                  padding: '9px',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                }}
              >
                {m === 'login' ? '🔐 Sign In' : '✨ Register'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label className="label">Username</label>
              <input
                className="input"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Enter your username"
                autoComplete="username"
                maxLength={30}
                required
              />
            </div>

            <div>
              <label className="label">4-Digit PIN</label>
              <input
                className="input"
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••"
                maxLength={4}
                required
                style={{ letterSpacing: '0.3em', fontSize: '1.2rem' }}
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="label">Confirm PIN</label>
                <input
                  className="input"
                  type="password"
                  inputMode="numeric"
                  value={confirmPin}
                  onChange={e => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  maxLength={4}
                  required
                  style={{ letterSpacing: '0.3em', fontSize: '1.2rem' }}
                />
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ width: '100%', marginTop: '4px', padding: '14px' }}
            >
              {loading ? '...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {mode === 'login' && (
            <p style={{
              marginTop: '16px',
              textAlign: 'center',
              fontSize: '0.8rem',
              color: 'var(--text-muted)'
            }}>
              New here?{' '}
              <button
                onClick={() => setMode('register')}
                style={{ background: 'none', border: 'none', color: 'var(--gold)', cursor: 'pointer', fontWeight: 600 }}
              >
                Create an account
              </button>
            </p>
          )}
        </div>

        <div style={{
          marginTop: '24px',
          padding: '12px 20px',
          background: 'rgba(74,124,111,0.1)',
          border: '1px solid rgba(74,124,111,0.25)',
          borderRadius: '10px',
          maxWidth: '380px',
          width: '100%',
        }}>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.5 }}>
            🤲 <em>"Verily, in the remembrance of Allah do hearts find rest."</em><br />
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Quran 13:28</span>
          </p>
        </div>
      </div>
    </>
  )
}
