import { openingLine } from './_lib/lines.js'
import { rest } from './_lib/supabase.js'

const DEFAULT_VOICE = '21m00Tcm4TlvDq8ikWAM'

export async function POST(request: Request): Promise<Response> {
  let body: { mood?: string; tone?: string }
  try {
    body = (await request.json()) as { mood?: string; tone?: string }
  } catch {
    return Response.json({ error: 'bad json' }, { status: 400 })
  }
  const text = body.mood && body.tone ? openingLine(body.mood, body.tone) : null
  if (!text)
    return Response.json({ error: 'unknown mood or tone' }, { status: 400 })

  const key = process.env.ELEVENLABS_API_KEY
  if (!key) return Response.json({ error: 'voice not configured' }, { status: 503 })
  const voice = process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE
  const audio = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': key,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_flash_v2_5',
      }),
    },
  )
  if (!audio.ok)
    return Response.json({ error: 'voice unavailable' }, { status: 502 })

  await rest(
    process.env.SUPABASE_VOICE_URL,
    process.env.SUPABASE_VOICE_SECRET,
    'speaks',
    {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ mood: body.mood, tone: body.tone }),
    },
  )

  return new Response(audio.body, {
    headers: {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'private, max-age=86400',
    },
  })
}
