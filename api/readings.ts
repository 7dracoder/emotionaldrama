import { openingLine } from './_lib/lines.js'
import { rest } from './_lib/supabase.js'

type Body = {
  mood?: string
  tone?: string
  share?: number
  intensity?: number
  source?: string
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
  const line = body.mood && body.tone ? openingLine(body.mood, body.tone) : null
  if (!line)
    return Response.json({ error: 'unknown mood or tone' }, { status: 400 })
  const source = body.source === 'live' ? 'live' : 'demo'
  const row = {
    mood: body.mood,
    tone: body.tone,
    line,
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
