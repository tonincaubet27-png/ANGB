/**
 * Trouve la commune d'un lieu écrit librement (« Patinoire de Meudon », « Vaujany »…)
 * grâce au service public gratuit api-adresse.data.gouv.fr. Résultat gardé en mémoire
 * du navigateur pour ne pas redemander à chaque visite.
 */
export type Place = { lng: number; lat: number; city: string }

const STOP = /\b(patinoire|piste|glace|ice|arena|aréna|complexe|centre|salle|palais|stade|sportif|sportive|des|sports|du|de|la|le|les|d|l|à|a|au|aux|et)\b/gi
const KEY = 'angb-geo-v1'

function cache(): Record<string, Place | null> {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} }
}
function save(c: Record<string, Place | null>) {
  try { localStorage.setItem(KEY, JSON.stringify(c)) } catch { /* rien */ }
}

async function ask(q: string): Promise<Place | null> {
  if (q.trim().length < 2) return null
  try {
    const url = `https://api-adresse.data.gouv.fr/search/?type=municipality&limit=1&q=${encodeURIComponent(q.trim())}`
    const r = await fetch(url)
    if (!r.ok) return null
    const f = (await r.json()).features?.[0]
    if (!f || f.properties.score < 0.45) return null
    const [lng, lat] = f.geometry.coordinates
    return { lng, lat, city: f.properties.city || f.properties.label }
  } catch { return null }
}

export async function geocode(raw?: string): Promise<Place | null> {
  if (!raw) return null
  const k = raw.trim().toLowerCase()
  const c = cache()
  if (c[k]) return c[k]
  // 1) ce qui suit la dernière virgule (« Patinoire X, Ville »)  2) le texte sans les mots de lieu
  // 3) le texte entier  4) chaque mot long, du dernier au premier
  const afterComma = raw.includes(',') ? raw.split(',').pop()! : ''
  const cleaned = raw.replace(/[’']/g, ' ').replace(STOP, ' ').replace(/\s+/g, ' ').trim()
  const words = cleaned.split(' ').filter(w => w.length >= 4).reverse()
  let found: Place | null = null
  for (const q of [afterComma, cleaned, raw, ...words]) {
    if (!q) continue
    found = await ask(q)
    if (found) break
  }
  if (found) { c[k] = found; save(c) }   // on ne garde pas les échecs (coupure réseau possible)
  return found
}

/** Distance à vol d'oiseau en km. */
export function distanceKm(a: Place, b: Place) {
  const R = 6371, rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(h)))
}
