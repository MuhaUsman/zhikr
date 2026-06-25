import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import toast from 'react-hot-toast'
import { supabase, GlobalTotals, Entry } from '../lib/supabase'
import { getSession, clearSession } from '../lib/auth'
import ProgressRing from '../components/ProgressRing'
import { format, formatDistanceToNow } from 'date-fns'

const DROOD_TARGET = 125000

export default function Dashboard() {
  const router = useRouter()
  const user = getSession()

  const [totals, setTotals] = useState<GlobalTotals | null>(null)
  const [entries, setEntries] = useState<Entry[]>([])
  const [droodInput, setDroodInput] = useState('')
  const [aytaInput, setAytaInput] = useState('')
  const [noteInput, setNoteInput] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'log' | 'admin'>('dashboard')
  const [showCelebration, setShowCelebration] = useState(false)
  const [resetReason, setResetReason] = useState('')
  const [resetting, setResetting] = useState<'drood' | 'ayta' | null>(null)

  const fetchTotals = useCallback(async () => {
    const { data } = await supabase.from('global_totals').select('*').single()
    if (data) setTotals(data)
  }, [])

  const fetchEntries = useCallback(async () => {
    const { data } = await supabase
      .from('entries')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100)
    if (data) setEntries(data)
  }, [])

  useEffect(() => {
    if (!user) { router.replace('/auth'); return }
    fetchTotals()
    fetchEntries()

    // Realtime subscription for live updates
    const channel = supabase
      .channel('global_updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'global_totals' }, (payload) => {
        setTotals(payload.new as GlobalTotals)
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'entries' }, () => {
        fetchEntries()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [user, router, fetchTotals, fetchEntries])

  // Watch for drood milestone
  useEffect(() => {
    if (totals && totals.drood_total >= DROOD_TARGET) {
      setShowCelebration(true)
      setTimeout(() => setShowCelebration(false), 5000)
    }
  }, [totals?.drood_total])

  const handleSubmit = async () => {
    if (!user) return
    const drood = parseInt(droodInput) || 0
    const ayta = parseInt(aytaInput) || 0
    if (drood === 0 && ayta === 0) {
      toast.error('Please enter at least one count')
      return
    }
    if (drood < 0 || ayta < 0) {
      toast.error('Counts must be positive numbers')
      return
    }
    setSubmitting(true)
    try {
      const { data, error } = await supabase.rpc('add_entry', {
        p_user_id: user.id,
        p_username: user.username,
        p_drood: drood,
        p_ayta: ayta,
        p_note: noteInput.trim() || null,
      })
      if (error) throw error
      toast.success(`Added ${drood > 0 ? `${drood.toLocaleString()} Drood` : ''}${drood > 0 && ayta > 0 ? ' & ' : ''}${ayta > 0 ? `${ayta.toLocaleString()} Ayta-e-Karima` : ''} ✨`)
      setDroodInput('')
      setAytaInput('')
      setNoteInput('')
      const result = data as any
      if (result?.totals) setTotals(result.totals)
    } catch (err: any) {
      toast.error(err.message || 'Failed to save')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = async (type: 'drood' | 'ayta') => {
    if (!user?.is_admin) return
    setResetting(type)
    try {
      const { data, error } = await supabase.rpc(type === 'drood' ? 'reset_drood' : 'reset_ayta', {
        p_admin_username: user.username,
        p_reason: resetReason.trim() || null,
      })
      if (error) throw error
      toast.success(`${type === 'drood' ? 'Drood' : 'Ayta-e-Karima'} counter reset!`)
      setTotals(data)
      setResetReason('')
      fetchEntries()
    } catch (err: any) {
      toast.error(err.message || 'Reset failed')
    } finally {
      setResetting(null)
    }
  }

  const logout = () => {
    clearSession()
    router.replace('/auth')
  }

  // Personal totals
  const myEntries = entries.filter(e => e.user_id === user?.id)
  const myDrood = myEntries.reduce((sum, e) => sum + e.drood_count, 0)
  const myAyta = myEntries.reduce((sum, e) => sum + e.ayta_count, 0)

  const droodTotal = totals?.drood_total || 0
  const aytaTotal = totals?.ayta_total || 0

  if (!user) return null

  return (
    <>
      <Head>
        <title>Dhikr Tracker</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#0F1923" />
      </Head>

      {/* Celebration overlay */}
      {showCelebration && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
          animation: 'slide-up 0.3s ease',
        }}>
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🎉</div>
            <div className="arabic-display" style={{ fontSize: '2.5rem', marginBottom: '12px' }}>ماشاءالله</div>
            <h2 style={{ fontFamily: 'Amiri, serif', fontSize: '1.8rem', color: 'var(--gold)', marginBottom: '8px' }}>
              125,000 Drood Complete!
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>
              JazakAllah Khair to everyone who contributed 🤲
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '8px' }}>
              Ask your admin to reset for the next cycle.
            </p>
            <button
              className="btn btn-primary"
              onClick={() => setShowCelebration(false)}
              style={{ marginTop: '24px' }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Gold top border */}
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, height: '3px', zIndex: 100,
        background: 'linear-gradient(90deg, transparent, var(--gold), transparent)',
      }} />

      {/* Header */}
      <header style={{
        background: 'rgba(15,25,35,0.95)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        position: 'sticky', top: 0, zIndex: 50,
        padding: '0 16px',
      }}>
        <div className="container" style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          height: '60px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1.3rem' }}>☪️</span>
            <div>
              <span style={{
                fontFamily: 'Amiri, serif', fontSize: '1.1rem', color: 'var(--gold)', fontWeight: 700,
              }}>Dhikr Tracker</span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {user.username}
              </div>
              {user.is_admin && <div className="badge badge-admin" style={{ fontSize: '0.65rem', padding: '1px 6px' }}>Admin</div>}
            </div>
            <button className="btn btn-ghost" onClick={logout} style={{ padding: '8px 12px', fontSize: '0.8rem' }}>
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Nav tabs */}
      <div style={{
        background: 'rgba(15,25,35,0.8)',
        borderBottom: '1px solid var(--border)',
        padding: '0 16px',
      }}>
        <div className="container" style={{ display: 'flex', gap: '4px' }}>
          {[
            { key: 'dashboard', label: '🕌 Dashboard' },
            { key: 'log', label: '📋 Activity Log' },
            ...(user.is_admin ? [{ key: 'admin', label: '⚙️ Admin' }] : []),
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                padding: '14px 16px 12px',
                fontSize: '0.85rem', fontWeight: 600,
                color: activeTab === tab.key ? 'var(--gold)' : 'var(--text-secondary)',
                borderBottom: activeTab === tab.key ? '2px solid var(--gold)' : '2px solid transparent',
                transition: 'all 0.2s',
                fontFamily: 'Inter, sans-serif',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main content */}
      <main className="container" style={{ padding: '24px 16px', paddingBottom: '60px' }}>

        {/* ===== DASHBOARD TAB ===== */}
        {activeTab === 'dashboard' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

            {/* Arabic header */}
            <div style={{ textAlign: 'center' }}>
              <p className="arabic-display" style={{ fontSize: '1.3rem' }}>
                اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى سَيِّدِنَا مُحَمَّدٍ
              </p>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                Group Collective Dhikr Progress
              </p>
            </div>

            {/* Global progress rings */}
            <div className="card" style={{
              background: 'linear-gradient(135deg, var(--navy-card), rgba(201,168,76,0.05))',
            }}>
              <h2 style={{
                fontFamily: 'Amiri, serif', fontSize: '1.1rem',
                color: 'var(--gold)', marginBottom: '20px', textAlign: 'center',
              }}>
                🌟 Group Total Progress
              </h2>

              {/* Drood cycle info */}
              {totals && totals.drood_cycle > 1 && (
                <div style={{
                  textAlign: 'center', marginBottom: '12px',
                  background: 'rgba(201,168,76,0.08)', borderRadius: '8px',
                  padding: '6px 12px', display: 'inline-block',
                  left: '50%', position: 'relative', transform: 'translateX(-50%)',
                }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--gold)' }}>
                    ✨ Drood Cycle {totals.drood_cycle} in progress
                  </span>
                </div>
              )}

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '24px',
                justifyItems: 'center',
                marginBottom: '24px',
              }}>
                <ProgressRing
                  current={droodTotal}
                  target={DROOD_TARGET}
                  label="Drood"
                  color="#C9A84C"
                  size={160}
                  cycle={totals?.drood_cycle || 1}
                />
                <ProgressRing
                  current={Math.min(aytaTotal, 10000)}
                  target={10000}
                  label="Ayta-e-Karima"
                  color="#6BA898"
                  size={160}
                />
              </div>

              {/* Count display */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{
                  background: 'rgba(201,168,76,0.08)',
                  border: '1px solid rgba(201,168,76,0.2)',
                  borderRadius: '12px', padding: '16px', textAlign: 'center',
                }}>
                  <div style={{
                    fontSize: '2rem', fontWeight: 700, color: 'var(--gold)',
                    fontFamily: 'Inter', lineHeight: 1,
                  }}>
                    {droodTotal.toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    of {DROOD_TARGET.toLocaleString()} Drood
                  </div>
                </div>
                <div style={{
                  background: 'rgba(74,124,111,0.08)',
                  border: '1px solid rgba(74,124,111,0.2)',
                  borderRadius: '12px', padding: '16px', textAlign: 'center',
                }}>
                  <div style={{
                    fontSize: '2rem', fontWeight: 700, color: 'var(--sage-light)',
                    fontFamily: 'Inter', lineHeight: 1,
                  }}>
                    {aytaTotal.toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Total Ayta-e-Karima
                  </div>
                </div>
              </div>
            </div>

            {/* Personal stats */}
            <div className="card">
              <h3 style={{
                fontFamily: 'Amiri, serif', fontSize: '1rem',
                color: 'var(--text-secondary)', marginBottom: '16px',
              }}>
                👤 Your Contribution
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div style={{
                  background: 'rgba(255,255,255,0.03)',
                  borderRadius: '10px', padding: '14px', textAlign: 'center',
                  border: '1px solid var(--border)',
                }}>
                  <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--gold)' }}>
                    {myDrood.toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Your Drood</div>
                </div>
                <div style={{
                  background: 'rgba(255,255,255,0.03)',
                  borderRadius: '10px', padding: '14px', textAlign: 'center',
                  border: '1px solid var(--border)',
                }}>
                  <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--sage-light)' }}>
                    {myAyta.toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Your Ayta</div>
                </div>
              </div>
            </div>

            {/* Add entry form */}
            <div className="card">
              <h3 style={{
                fontFamily: 'Amiri, serif', fontSize: '1.1rem',
                color: 'var(--gold)', marginBottom: '20px',
              }}>
                ✏️ Add Today's Recitations
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label className="label">
                    🌙 Drood Count
                  </label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    value={droodInput}
                    onChange={e => setDroodInput(e.target.value)}
                    placeholder="How many times did you recite Drood?"
                  />
                </div>

                <div>
                  <label className="label">
                    📿 Ayta-e-Karima Count
                  </label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    value={aytaInput}
                    onChange={e => setAytaInput(e.target.value)}
                    placeholder="How many times did you recite Ayta?"
                  />
                </div>

                <div>
                  <label className="label">Note (optional)</label>
                  <input
                    className="input"
                    value={noteInput}
                    onChange={e => setNoteInput(e.target.value)}
                    placeholder="e.g. After Fajr prayer"
                    maxLength={200}
                  />
                </div>

                <button
                  className="btn btn-primary"
                  onClick={handleSubmit}
                  disabled={submitting || (!droodInput && !aytaInput)}
                  style={{ width: '100%', padding: '14px', fontSize: '0.95rem' }}
                >
                  {submitting ? 'Saving...' : '+ Add Recitations'}
                </button>
              </div>
            </div>

            {/* Recent activity preview */}
            {entries.slice(0, 5).length > 0 && (
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <h3 style={{ fontFamily: 'Amiri, serif', fontSize: '1rem', color: 'var(--text-secondary)' }}>
                    Recent Activity
                  </h3>
                  <button
                    className="btn btn-ghost"
                    onClick={() => setActiveTab('log')}
                    style={{ fontSize: '0.78rem', padding: '6px 12px' }}
                  >
                    View All →
                  </button>
                </div>
                {entries.slice(0, 5).map(entry => (
                  <EntryRow key={entry.id} entry={entry} isOwn={entry.user_id === user.id} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===== ACTIVITY LOG TAB ===== */}
        {activeTab === 'log' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontFamily: 'Amiri, serif', fontSize: '1.3rem', color: 'var(--gold)' }}>
                📋 Activity Log
              </h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Last 100 entries
              </span>
            </div>

            {entries.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                <p style={{ fontSize: '2rem', marginBottom: '12px' }}>📿</p>
                <p>No recitations logged yet. Be the first!</p>
              </div>
            ) : (
              <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
                {entries.map((entry, i) => (
                  <div key={entry.id} style={{
                    borderBottom: i < entries.length - 1 ? '1px solid var(--border)' : 'none',
                  }}>
                    <EntryRow entry={entry} isOwn={entry.user_id === user.id} full />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===== ADMIN TAB ===== */}
        {activeTab === 'admin' && user.is_admin && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h2 style={{ fontFamily: 'Amiri, serif', fontSize: '1.3rem', color: 'var(--gold)' }}>
              ⚙️ Admin Controls
            </h2>

            <div className="card" style={{
              border: '1px solid rgba(192,57,43,0.3)',
              background: 'rgba(192,57,43,0.05)',
            }}>
              <h3 style={{ color: '#E8806F', marginBottom: '8px', fontSize: '0.95rem', fontWeight: 600 }}>
                ⚠️ Admin Zone
              </h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Resetting counters is permanent and will be logged. Drood auto-resets at 125,000 (with notification),
                but you can also reset manually. Ayta-e-Karima is manual only.
              </p>
            </div>

            {/* Current totals */}
            <div className="card">
              <h3 style={{ fontFamily: 'Amiri, serif', color: 'var(--text-secondary)', marginBottom: '14px', fontSize: '1rem' }}>
                Current Totals
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                <div style={{ background: 'rgba(201,168,76,0.08)', borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--gold)' }}>
                    {droodTotal.toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Drood (Cycle {totals?.drood_cycle || 1})</div>
                </div>
                <div style={{ background: 'rgba(74,124,111,0.08)', borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--sage-light)' }}>
                    {aytaTotal.toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Ayta-e-Karima</div>
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label className="label">Reset Reason (optional)</label>
                <input
                  className="input"
                  value={resetReason}
                  onChange={e => setResetReason(e.target.value)}
                  placeholder="e.g. Target of 125,000 reached, Alhamdulillah!"
                  maxLength={200}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <ResetButton
                  label="Reset Drood Counter"
                  emoji="🌙"
                  loading={resetting === 'drood'}
                  onConfirm={() => handleReset('drood')}
                  currentCount={droodTotal}
                  target={DROOD_TARGET}
                />
                <ResetButton
                  label="Reset Ayta-e-Karima"
                  emoji="📿"
                  loading={resetting === 'ayta'}
                  onConfirm={() => handleReset('ayta')}
                  currentCount={aytaTotal}
                />
              </div>
            </div>

            {/* WhatsApp notification */}
            <div className="card" style={{ border: '1px solid rgba(74,124,111,0.3)' }}>
              <h3 style={{ color: 'var(--sage-light)', marginBottom: '8px', fontSize: '0.95rem', fontWeight: 600 }}>
                💬 WhatsApp Integration
              </h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '12px' }}>
                To send WhatsApp notifications when the Drood target is reached, configure the WhatsApp Business API credentials in your Vercel environment variables. See the README for setup instructions.
              </p>
              <div style={{
                background: 'rgba(0,0,0,0.2)', borderRadius: '8px', padding: '12px',
                fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text-muted)',
              }}>
                WHATSAPP_API_TOKEN=...<br />
                WHATSAPP_PHONE_NUMBER_ID=...<br />
                WHATSAPP_GROUP_ID=...
              </div>
            </div>

            {/* User list */}
            <UserList />
          </div>
        )}
      </main>
    </>
  )
}

// ===== SUB-COMPONENTS =====

function EntryRow({ entry, isOwn, full = false }: { entry: Entry; isOwn: boolean; full?: boolean }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: full ? '14px 20px' : '10px 0',
      gap: '12px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
        <div style={{
          width: '36px', height: '36px', borderRadius: '50%',
          background: `hsl(${entry.username.charCodeAt(0) * 12 % 360}, 40%, 25%)`,
          border: `2px solid hsl(${entry.username.charCodeAt(0) * 12 % 360}, 50%, 50%)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.85rem', fontWeight: 700,
          color: `hsl(${entry.username.charCodeAt(0) * 12 % 360}, 70%, 75%)`,
          flexShrink: 0,
        }}>
          {entry.username.charAt(0).toUpperCase()}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{
            fontSize: '0.85rem', fontWeight: 600,
            color: isOwn ? 'var(--gold)' : 'var(--text-primary)',
          }}>
            {entry.username} {isOwn && <span style={{ fontSize: '0.7rem', opacity: 0.7 }}>(you)</span>}
          </div>
          {entry.note && (
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {entry.note}
            </div>
          )}
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            {formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
        {entry.drood_count > 0 && (
          <span className="badge badge-gold">
            🌙 {entry.drood_count.toLocaleString()}
          </span>
        )}
        {entry.ayta_count > 0 && (
          <span className="badge badge-sage">
            📿 {entry.ayta_count.toLocaleString()}
          </span>
        )}
      </div>
    </div>
  )
}

function ResetButton({
  label, emoji, loading, onConfirm, currentCount, target
}: {
  label: string; emoji: string; loading: boolean;
  onConfirm: () => void; currentCount: number; target?: number;
}) {
  const [confirming, setConfirming] = useState(false)
  return (
    <div>
      {!confirming ? (
        <button
          className="btn btn-danger"
          onClick={() => setConfirming(true)}
          disabled={loading}
          style={{ width: '100%', fontSize: '0.82rem' }}
        >
          {emoji} {label}
        </button>
      ) : (
        <div style={{
          background: 'rgba(192,57,43,0.1)',
          border: '1px solid rgba(192,57,43,0.4)',
          borderRadius: '10px', padding: '12px',
        }}>
          <p style={{ fontSize: '0.78rem', color: '#E8806F', marginBottom: '10px', lineHeight: 1.4 }}>
            Reset {currentCount.toLocaleString()} {target ? `of ${target.toLocaleString()}` : ''}?
            {' '}This cannot be undone.
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              className="btn btn-danger"
              onClick={() => { onConfirm(); setConfirming(false) }}
              disabled={loading}
              style={{ flex: 1, fontSize: '0.8rem', padding: '8px' }}
            >
              {loading ? '...' : 'Confirm'}
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => setConfirming(false)}
              style={{ flex: 1, fontSize: '0.8rem', padding: '8px' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function UserList() {
  const [users, setUsers] = useState<any[]>([])
  useEffect(() => {
    supabase.from('users').select('id, username, is_admin, created_at').order('created_at').then(({ data }) => {
      if (data) setUsers(data)
    })
  }, [])

  const toggleAdmin = async (userId: string, currentValue: boolean) => {
    await supabase.from('users').update({ is_admin: !currentValue }).eq('id', userId)
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_admin: !currentValue } : u))
    toast.success('Admin status updated')
  }

  return (
    <div className="card">
      <h3 style={{ fontFamily: 'Amiri, serif', color: 'var(--text-secondary)', marginBottom: '14px', fontSize: '1rem' }}>
        👥 All Users ({users.length})
      </h3>
      {users.map(u => (
        <div key={u.id} style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '10px 0', borderBottom: '1px solid var(--border)',
        }}>
          <div>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
              {u.username}
            </span>
            {u.is_admin && <span className="badge badge-admin" style={{ marginLeft: '8px', fontSize: '0.65rem' }}>Admin</span>}
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              Joined {format(new Date(u.created_at), 'MMM d, yyyy')}
            </div>
          </div>
          <button
            className="btn btn-ghost"
            onClick={() => toggleAdmin(u.id, u.is_admin)}
            style={{ fontSize: '0.75rem', padding: '6px 10px' }}
          >
            {u.is_admin ? 'Remove Admin' : 'Make Admin'}
          </button>
        </div>
      ))}
    </div>
  )
}
