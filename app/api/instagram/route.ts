import { NextResponse } from 'next/server'

/**
 * Dernières publications du compte Instagram de l'ANGB.
 * Il faut une clé INSTAGRAM_TOKEN (compte professionnel, « API Instagram avec connexion Instagram »)
 * dans les variables Vercel. Sans clé : liste vide, la page affiche juste le bouton « Suivre ».
 * Résultat gardé 1 h pour ne pas solliciter Instagram à chaque visite.
 */
export const revalidate = 3600

type IgMedia = {
  id: string; caption?: string; media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM'
  media_url?: string; thumbnail_url?: string; permalink: string; timestamp: string
}

export async function GET() {
  const token = process.env.INSTAGRAM_TOKEN
  if (!token) return NextResponse.json({ connected: false, posts: [] })
  try {
    const url = `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=9&access_token=${encodeURIComponent(token)}`
    const r = await fetch(url, { next: { revalidate: 3600 } })
    if (!r.ok) return NextResponse.json({ connected: false, posts: [], error: 'instagram' })
    const data = (await r.json()).data as IgMedia[] | undefined
    // Prolonge la clé (valable 60 jours à partir du dernier renouvellement) : sans effet si trop récente.
    fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`, { next: { revalidate: 86400 } }).catch(() => {})
    const posts = (data ?? []).map(m => ({
      id: m.id,
      image: m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url,
      video: m.media_type === 'VIDEO',
      caption: (m.caption ?? '').slice(0, 160),
      link: m.permalink,
      date: m.timestamp,
    })).filter(p => p.image)
    return NextResponse.json({ connected: true, posts })
  } catch {
    return NextResponse.json({ connected: false, posts: [] })
  }
}
