export async function GET(): Promise<Response> {
  return Response.json({
    ok: true,
    app: 'emotionaldrama',
    journal: Boolean(process.env.SUPABASE_JOURNAL_URL),
    voice: Boolean(process.env.SUPABASE_VOICE_URL && process.env.ELEVENLABS_API_KEY),
  })
}
