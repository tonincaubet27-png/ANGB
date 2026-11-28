'use client'

import { useEffect, useState } from 'react'

type Post = { id: string; image: string; video: boolean; caption: string; link: string }

/** Bloc Instagram de la page Actualités : dernières publications de @angb.fr, ou bouton « Suivre ». */
export default function InstagramFeed({ url }: { url: string }) {
  const [posts, setPosts] = useState<Post[] | null>(null)
  useEffect(() => {
    fetch('/api/instagram').then(r => r.json()).then(d => setPosts(d.posts ?? [])).catch(() => setPosts([]))
  }, [])
  if (!url) return null
  const handle = '@' + (url.replace(/\/+$/, '').split('/').pop() || 'angb.fr')

  return (
    <section className="max-w-5xl mx-auto px-4 md:px-8 pt-8">
      <div className="rounded-3xl p-5 md:p-7" style={{ background: 'linear-gradient(135deg, rgba(91,141,255,0.12), rgba(237,41,57,0.08))', border: '1px solid var(--border-mid)' }}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'radial-gradient(circle at 30% 110%, #fdf497 0%, #fd5949 45%, #d6249f 60%, #285AEB 90%)' }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="#fff" /></svg>
            </div>
            <div>
              <p className="text-3xl leading-none" style={{ fontFamily: 'var(--font-bebas)', color: 'var(--white)', letterSpacing: '0.04em' }}>Sur Instagram</p>
              <p className="text-sm font-semibold mt-1" style={{ color: '#cbd9ff' }}>{handle}</p>
            </div>
          </div>
          <a href={url} target="_blank" rel="noopener noreferrer" className="btn-sport px-6 py-3 text-xs">Suivre {handle}</a>
        </div>

        {posts && posts.length > 0 && (
          <div className="grid grid-cols-3 gap-2 md:gap-3 mt-6">
            {posts.slice(0, 6).map(p => (
              <a key={p.id} href={p.link} target="_blank" rel="noopener noreferrer" className="group relative aspect-square rounded-xl overflow-hidden" style={{ background: 'var(--navy-light)' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt={p.caption || 'Publication Instagram de l’ANGB'} loading="lazy" referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                {p.video && <span className="absolute top-2 right-2 text-xs px-1.5 py-0.5 rounded-md" style={{ background: 'rgba(0,0,0,0.6)', color: '#fff' }}>▶</span>}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3" style={{ background: 'linear-gradient(to top, rgba(8,14,28,0.85), transparent 60%)' }}>
                  <p className="text-[11px] leading-snug line-clamp-3" style={{ color: '#fff' }}>{p.caption}</p>
                </div>
              </a>
            ))}
          </div>
        )}
        {posts && posts.length === 0 && (
          <p className="text-sm mt-4" style={{ color: '#d5dff0' }}>Les premières publications arrivent. Abonne-toi pour ne rien rater.</p>
        )}
      </div>
    </section>
  )
}
