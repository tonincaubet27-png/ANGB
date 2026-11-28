'use client'

import { useState, useEffect, useMemo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import HeaderPhoto from '@/components/HeaderPhoto'
import { useAdhesion } from '@/contexts/AdhesionContext'
import { useContent } from '@/contexts/ContentContext'
import { getStages } from '@/lib/data'
import type { Stage } from '@/lib/types'
import StagesMap from '@/components/StagesMap'
import { geocode, distanceKm, type Place } from '@/lib/geocode'

const fmt = (iso?: string) => iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'À confirmer'
const FALLBACK_IMG = '/images/florian-hardy.jpg'

function Info({ icon, label, value }: { icon: string; label: string; value?: string }) {
  if (!value) return null
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--gray)' }}>{icon} {label}</p>
      <p className="text-xs font-medium mt-0.5" style={{ color: 'rgba(255,255,255,0.85)' }}>{value}</p>
    </div>
  )
}

function StageCard({ s, km, on }: { s: Stage; km?: number; on?: boolean }) {
  const passed = s.date_debut ? new Date(s.date_debut).getTime() < Date.now() : false
  return (
    <div id={`stage-${s.id}`} className="rounded-2xl overflow-hidden flex flex-col card-lift scroll-mt-24 transition-shadow duration-300"
      style={{ background: 'var(--navy-mid)', border: `1px solid ${on ? 'rgba(91,141,255,0.8)' : 'var(--border)'}`, boxShadow: on ? '0 0 0 3px rgba(91,141,255,0.25), 0 12px 32px rgba(0,0,0,0.35)' : undefined }}>
      <div className="relative h-44">
        <Image src={s.image || FALLBACK_IMG} alt={s.titre} fill className="object-cover" sizes="(max-width:768px) 100vw, 380px" style={{ filter: passed ? 'grayscale(60%) opacity(0.6)' : 'none' }} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.1) 55%, transparent 100%)' }} />
        <div className="absolute top-0 left-0 right-0 h-[3px] flex">
          <div className="flex-1" style={{ background: '#002395' }} />
          <div className="flex-1" style={{ background: '#fff' }} />
          <div className="flex-1" style={{ background: '#ED2939' }} />
        </div>
        <span className="absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full"
          style={{ background: passed ? 'rgba(139,160,181,0.85)' : 'rgba(0,35,149,0.85)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)' }}>
          {passed ? 'Terminé' : 'À venir'}
        </span>
        {km !== undefined && (
          <span className="absolute top-3 right-3 text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: 'rgba(237,41,57,0.9)', color: '#fff' }}>
            📍 à {km} km
          </span>
        )}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          {s.periode && <p className="text-[11px] font-semibold uppercase tracking-wider mb-0.5" style={{ color: '#9db4ff' }}>{s.periode}</p>}
          <h3 className="text-2xl" style={{ fontFamily: 'var(--font-bebas)', color: '#fff', letterSpacing: '0.03em', lineHeight: 1 }}>{s.titre}</h3>
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 mb-3">
          <Info icon="📅" label="Dates" value={fmt(s.date_debut)} />
          <Info icon="📍" label="Lieu" value={s.lieu} />
          <Info icon="🥅" label="Public" value={s.audience} />
          <Info icon="📈" label="Niveau" value={s.niveau} />
          <Info icon="💶" label="Tarif" value={s.tarif} />
          <Info icon="🎟️" label="Places" value={s.places} />
        </div>
        {s.description && <p className="text-sm leading-relaxed mb-4" style={{ color: 'var(--gray)' }}>{s.description}</p>}
        <div className="mt-auto flex items-center justify-between gap-3">
          <span className="text-xs truncate" style={{ color: 'var(--gray)' }}>{s.organisateur ? `Par ${s.organisateur}` : ''}</span>
          {s.lien && (
            <a href={s.lien} target="_blank" rel="noopener noreferrer"
              className="flex-shrink-0 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-[0.08em] text-white transition-all hover:-translate-y-0.5"
              style={{ background: passed ? 'rgba(255,255,255,0.08)' : 'var(--accent)', border: passed ? '1px solid var(--border-mid)' : 'none', boxShadow: passed ? 'none' : '0 4px 16px rgba(74,127,255,0.3)' }}>
              {passed ? 'Plus d’infos →' : 'S’inscrire →'}
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

export default function StagesPage() {
  const { openAdhesion } = useAdhesion()
  const c = useContent()
  const [stages, setStages] = useState<Stage[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'avenir' | 'tous'>('avenir')

  const [places, setPlaces] = useState<Record<string, Place | null>>({})
  const [home, setHome] = useState<Place | null>(null)
  const [city, setCity] = useState('')
  const [cityState, setCityState] = useState<'idle' | 'loading' | 'notfound'>('idle')
  const [selected, setSelected] = useState<string | null>(null)

  useEffect(() => { getStages().then(d => { setStages(d); setLoading(false) }) }, [])
  // Place chaque stage sur la carte à partir de son lieu
  useEffect(() => {
    stages.forEach(s => { geocode(s.lieu).then(p => setPlaces(prev => ({ ...prev, [s.id]: p }))) })
  }, [stages])

  const findCity = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!city.trim()) return
    setCityState('loading')
    const p = await geocode(city)
    setHome(p)
    setCityState(p ? 'idle' : 'notfound')
  }

  const isPassed = (s: Stage) => !!s.date_debut && new Date(s.date_debut).getTime() < Date.now()
  const sorted = [...stages].sort((a, b) => new Date(a.date_debut || 0).getTime() - new Date(b.date_debut || 0).getTime())
  const base = tab === 'tous' ? sorted : sorted.filter(s => !isPassed(s))
  const km = (s: Stage) => (home && places[s.id] ? distanceKm(home, places[s.id]!) : undefined)
  // Avec une ville : du plus proche au plus loin
  const list = home ? [...base].sort((a, b) => (km(a) ?? 1e9) - (km(b) ?? 1e9)) : base
  const pins = useMemo(() => list.filter(s => places[s.id]).map(s => ({ id: s.id, title: s.titre, place: places[s.id]!, passed: isPassed(s) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [list.map(s => s.id).join(), places])
  const pick = (id: string, scroll = false) => {
    setSelected(id)
    if (scroll) document.getElementById(`stage-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  return (
    <div>
      <div className="relative overflow-hidden py-16" style={{ borderBottom: '1px solid var(--border)' }}>
        <HeaderPhoto src="/images/florian-hardy.jpg" position="center 30%" />
        <div className="relative max-w-7xl mx-auto px-4 md:px-8">
          <span className="overline-fr mb-3 inline-block">{c('stages.header.overline')}</span>
          <h1 className="text-5xl md:text-7xl" style={{ fontFamily: 'var(--font-bebas)', color: 'var(--white)', letterSpacing: '0.04em' }}>
            {c('stages.header.title')}
          </h1>
          <p className="mt-2 text-sm max-w-2xl" style={{ color: 'var(--gray)' }}>
            {c('stages.header.sub')}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <div className="flex items-start gap-3 p-4 rounded-xl mb-6" style={{ background: 'rgba(74,127,255,0.06)', border: '1px solid rgba(74,127,255,0.25)' }}>
          <span className="text-lg flex-shrink-0">ℹ️</span>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--gray)' }}>
            Événements non lucratifs organisés sous le sigle de l&apos;ANGB. Les informations pratiques (date, lieu, inscription) figurent sur chaque fiche.
          </p>
        </div>

        {/* ── Carte : où trouver un stage ── */}
        <section className="grid md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-6 items-center rounded-3xl p-5 md:p-8 mb-8"
          style={{ background: 'linear-gradient(135deg, rgba(91,141,255,0.10), rgba(22,38,74,0.6))', border: '1px solid var(--border)' }}>
          <div className="order-2 md:order-1 relative max-w-[460px] w-full mx-auto">
            <StagesMap pins={pins} home={home} selected={selected} onSelect={(id, clicked) => pick(id, clicked)} />
            {!loading && pins.length === 0 && (
              <p className="absolute inset-x-0 bottom-2 text-center text-xs font-semibold" style={{ color: 'var(--gray)' }}>
                {tab === 'avenir' ? 'Aucun stage à venir sur la carte pour le moment.' : 'Aucun stage placé sur la carte.'}
              </p>
            )}
          </div>
          <div className="order-1 md:order-2">
            <h2 className="text-4xl md:text-5xl leading-none" style={{ fontFamily: 'var(--font-bebas)', color: 'var(--white)', letterSpacing: '0.03em' }}>
              Un stage près de chez toi
            </h2>
            <p className="mt-3 text-sm leading-relaxed" style={{ color: '#d5dff0' }}>
              Tape ta ville : on te montre les stages du plus proche au plus loin. Touche un point sur la carte pour voir le stage.
            </p>
            <form onSubmit={findCity} className="mt-5 flex gap-2">
              <input value={city} onChange={e => { setCity(e.target.value); setCityState('idle') }}
                placeholder="Ta ville (ex. Lyon)" aria-label="Ta ville" autoComplete="address-level2"
                className="flex-1 min-w-0 px-4 py-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#5b8dff]"
                style={{ background: 'var(--navy)', color: 'var(--white)', border: '1px solid var(--border-mid)' }} />
              <button type="submit" disabled={cityState === 'loading'} className="btn-sport px-5 py-3 text-xs flex-shrink-0">
                {cityState === 'loading' ? '…' : 'Chercher'}
              </button>
            </form>
            {cityState === 'notfound' && <p className="mt-2 text-xs font-semibold" style={{ color: '#fca5a5' }}>Ville introuvable. Essaie avec le nom exact de la commune.</p>}
            {home && (
              <div className="mt-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--gray)' }}>
                  Depuis {home.city} · <button onClick={() => { setHome(null); setCity('') }} className="underline">effacer</button>
                </p>
                {list.filter(s => km(s) !== undefined).slice(0, 3).map(s => (
                  <button key={s.id} onClick={() => pick(s.id, true)}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-left transition-colors hover:bg-white/10"
                    style={{ background: 'rgba(255,255,255,0.05)', border: `1px solid ${selected === s.id ? 'rgba(91,141,255,0.7)' : 'var(--border)'}` }}>
                    <span className="text-sm font-semibold truncate" style={{ color: 'var(--white)' }}>{s.titre}</span>
                    <span className="text-xs font-bold flex-shrink-0" style={{ color: '#ffb3ba' }}>{km(s)} km</span>
                  </button>
                ))}
                {list.every(s => km(s) === undefined) && <p className="text-xs" style={{ color: 'var(--gray)' }}>Aucun stage {tab === 'avenir' ? 'à venir ' : ''}à afficher pour l&apos;instant.</p>}
              </div>
            )}
          </div>
        </section>

        <div className="flex gap-2 mb-6">
          {([['avenir', 'À venir'], ['tous', 'Tous les stages']] as const).map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)}
              className="px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-[0.08em] transition-colors"
              style={{
                background: tab === k ? 'rgba(74,127,255,0.15)' : 'var(--navy-mid)',
                border: `1px solid ${tab === k ? 'rgba(74,127,255,0.5)' : 'var(--border)'}`,
                color: tab === k ? '#4a7fff' : 'var(--gray)',
              }}>
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(3)].map((_, i) => <div key={i} className="h-80 rounded-2xl animate-pulse" style={{ background: 'var(--navy-mid)' }} />)}
          </div>
        ) : list.length === 0 ? (
          <div className="p-12 text-center rounded-2xl" style={{ background: 'var(--navy-mid)', border: '1px solid var(--border)' }}>
            <div className="text-3xl mb-2 opacity-40">🥅</div>
            <p className="text-sm" style={{ color: 'var(--gray)' }}>Aucun stage {tab === 'avenir' ? 'à venir' : ''} pour le moment · reviens bientôt !</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {list.map(s => <StageCard key={s.id} s={s} km={km(s)} on={selected === s.id} />)}
          </div>
        )}

        <div className="mt-12 rounded-2xl p-8 text-center" style={{ background: 'var(--navy-mid)', border: '1px solid var(--border)' }}>
          <h3 className="text-2xl md:text-3xl mb-2" style={{ fontFamily: 'var(--font-bebas)', color: 'var(--white)', letterSpacing: '0.04em' }}>
            Tu organises un stage gardiens ?
          </h3>
          <p className="text-sm mb-6 max-w-md mx-auto" style={{ color: 'var(--gray)' }}>
            Contacte le bureau pour le référencer sur cette page.
          </p>
          <button onClick={openAdhesion}
            className="px-8 py-3.5 rounded-xl text-sm font-extrabold uppercase tracking-[0.1em] text-white transition-all hover:opacity-90 hover:-translate-y-0.5"
            style={{ background: 'var(--accent)', boxShadow: '0 6px 24px rgba(74,127,255,0.3)' }}>
            Rejoindre l&apos;ANGB
          </button>
        </div>
      </div>
    </div>
  )
}
