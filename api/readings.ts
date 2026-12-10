import { MOODS, type Mood } from '../src/shared/emotion'
import { GUIDES, TONES, type Tone } from '../src/shared/guides'
import { rest } from './supabase'

type Body = {
  mood?: string
  tone?: string
  share?: number
  intensity?: number
  source?: string
}

function isMood(value: string): value is Mood {
  return (MOODS as readonly string[]).includes(value)
}

function isTone(value: string): value is Tone {
  return (TONES as readonly string[]).includes(value)
}

function clamp01(value: unknown): number {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) return 0
  return Math.min(1, Math.max(0, number))
}

export async function GET(): Promise<Response> {
  const response = await rest(
    process.env.SUPABASE_JOURNAL_URL,
    process.env.SUPABASE_JOURNAL_SECRET,
    'readings?select=id,mood,tone,line,share,intensity,source,created_at&order=created_at.desc&limit=8',
  )
  if (!response) return Response.json({ readings: [], configured: false })
  if (!response.ok) return Response.json({ error: 'journal unavailable' }, { status: 502 })
  return Response.json({ readings: await response.json(), configured: true })
}

export async function POST(request: Request): Promise<Response> {
  let body: Body
  try {
    body = (await request.json()) as Body
  } catch {
    return Response.json({ error: 'bad json' }, { status: 400 })
  }
  if (!body.mood || !body.tone || !isMood(body.mood) || !isTone(body.tone))
    return Response.json({ error: 'unknown mood or tone' }, { status: 400 })
  const source = body.source === 'live' ? 'live' : 'demo'
  const row = {
    mood: body.mood,
    tone: body.tone,
    line: GUIDES[body.mood].open[body.tone],
    share: clamp01(body.share),
    intensity: clamp01(body.intensity),
    source,
  }
  const response = await rest(
    process.env.SUPABASE_JOURNAL_URL,
    process.env.SUPABASE_JOURNAL_SECRET,
    'readings',
    {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(row),
    },
  )
  if (!response) return Response.json({ saved: false, configured: false })
  if (!response.ok) return Response.json({ error: 'journal unavailable' }, { status: 502 })
  const inserted = (await response.json()) as unknown[]
  return Response.json({ saved: true, reading: inserted[0] ?? null })
}
