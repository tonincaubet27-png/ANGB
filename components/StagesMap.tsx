'use client'

import { useEffect, useState } from 'react'
import { geoMercator, geoPath } from 'd3-geo'
import type { Place } from '@/lib/geocode'

export type Pin = { id: string; title: string; place: Place; passed: boolean }

const W = 600, H = 580

/** Carte de France des stages : un point par stage, + « chez toi » si une ville est donnée. */
export default function StagesMap({ pins, home, selected, onSelect }: {
  pins: Pin[]; home: Place | null; selected: string | null; onSelect: (id: string, clicked: boolean) => void
}) {
  const [geo, setGeo] = useState<{ features: unknown[] } | null>(null)
  useEffect(() => { fetch('/geo/france-regions.json').then(r => r.json()).then(setGeo).catch(() => {}) }, [])

  if (!geo) return <div className="w-full aspect-[600/580] rounded-2xl animate-pulse" style={{ background: 'var(--navy-mid)' }} />

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const projection = geoMercator().fitSize([W, H], geo as any)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const path = geoPath(projection as any)
  const xy = (p: Place) => projection([p.lng, p.lat]) as [number, number] | null
  const active = pins.find(p => p.id === selected)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none" role="img" aria-label="Carte de France des stages de gardiens">
      <defs>
        <radialGradient id="pinGlow"><stop offset="0%" stopColor="#5b8dff" stopOpacity="0.55" /><stop offset="100%" stopColor="#5b8dff" stopOpacity="0" /></radialGradient>
      </defs>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      {(geo.features as any[]).map((f, i) => (
        <path key={i} d={path(f) || ''} fill="rgba(91,141,255,0.07)" stroke="rgba(255,255,255,0.16)" strokeWidth={0.7} />
      ))}

      {home && (() => {
        const p = xy(home); if (!p) return null
        return (
          <g transform={`translate(${p[0]},${p[1]})`} style={{ pointerEvents: 'none' }}>
            <circle r={14} fill="#ED2939" opacity={0.18} className="stage-ping" />
            <circle r={6} fill="#ED2939" stroke="#fff" strokeWidth={2} />
            <text y={22} textAnchor="middle" fontSize={12} fontWeight={700} fill="#ffb3ba">Toi</text>
          </g>
        )
      })()}

      {pins.map(pin => {
        const p = xy(pin.place); if (!p) return null
        const on = pin.id === selected
        const col = pin.passed ? '#8a9ab5' : '#5b8dff'
        return (
          <g key={pin.id} transform={`translate(${p[0]},${p[1]})`} style={{ cursor: 'pointer' }}
            onClick={() => onSelect(pin.id, true)} onMouseEnter={() => onSelect(pin.id, false)}
            role="button" aria-label={pin.title}>
            <circle r={22} fill="transparent" />
            {!pin.passed && <circle r={on ? 26 : 18} fill="url(#pinGlow)" className={on ? '' : 'stage-ping'} />}
            {/* Épingle */}
            <g transform={`scale(${on ? 1.9 : 1.45})`} style={{ transition: 'transform .2s' }}>
              <path d="M0 0 C -9 -12 -11 -16 -11 -21 A 11 11 0 1 1 11 -21 C 11 -16 9 -12 0 0 Z" fill={col} stroke="#0f1b33" strokeWidth={1.5} />
              <circle cy={-21} r={4.2} fill="#fff" />
            </g>
          </g>
        )
      })}

      {active && (() => {
        const p = xy(active.place); if (!p) return null
        const label = active.title.length > 34 ? active.title.slice(0, 33) + '…' : active.title
        const w = label.length * 7 + 22
        const x = Math.min(Math.max(p[0], w / 2 + 4), W - w / 2 - 4)
        return (
          <g transform={`translate(${x},${p[1] - 58})`} style={{ pointerEvents: 'none' }}>
            <rect x={-w / 2} y={-26} width={w} height={26} rx={8} fill="#0f1b33" stroke="rgba(91,141,255,0.6)" strokeWidth={1} />
            <text y={-8.5} textAnchor="middle" fontSize={12.5} fontWeight={700} fill="#fff">{label}</text>
          </g>
        )
      })()}
    </svg>
  )
}
