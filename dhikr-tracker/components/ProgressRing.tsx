import { useEffect, useState } from 'react'

interface ProgressRingProps {
  current: number
  target: number
  label: string
  color: string
  size?: number
  cycle?: number
}

export default function ProgressRing({ current, target, label, color, size = 160, cycle = 1 }: ProgressRingProps) {
  const [animatedProgress, setAnimatedProgress] = useState(0)
  const radius = (size - 20) / 2
  const circumference = 2 * Math.PI * radius
  const progress = Math.min(current / target, 1)
  const offset = circumference - animatedProgress * circumference

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedProgress(progress), 100)
    return () => clearTimeout(timer)
  }, [progress])

  const percentage = Math.min(Math.round(progress * 100), 100)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          {/* Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="8"
          />
          {/* Bead dots on track */}
          {Array.from({ length: 33 }).map((_, i) => {
            const angle = (i / 33) * 2 * Math.PI
            const x = size / 2 + radius * Math.cos(angle)
            const y = size / 2 + radius * Math.sin(angle)
            const isActive = i / 33 <= progress
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r="2.5"
                fill={isActive ? color : 'rgba(255,255,255,0.12)'}
                style={{ transition: `fill 0.3s ease ${i * 10}ms` }}
              />
            )
          })}
          {/* Progress arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 1s ease' }}
          />
        </svg>
        {/* Center content */}
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '2px'
        }}>
          <span style={{
            fontSize: size > 120 ? '1.8rem' : '1.3rem',
            fontWeight: 700,
            color: color,
            fontFamily: 'Inter, sans-serif',
            lineHeight: 1,
          }}>
            {percentage}%
          </span>
          {cycle > 1 && (
            <span style={{
              fontSize: '0.65rem',
              color: 'rgba(201,168,76,0.7)',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              Cycle {cycle}
            </span>
          )}
        </div>
      </div>
      <span style={{
        fontSize: '0.8rem',
        fontWeight: 600,
        color: 'var(--text-secondary)',
        textTransform: 'uppercase',
        letterSpacing: '0.06em'
      }}>
        {label}
      </span>
    </div>
  )
}
