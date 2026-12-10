type Env = {
  ASSETS: { fetch(request: Request): Promise<Response> }
}

// The emotion model runs in the browser. The worker only serves the page.
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === '/api/health')
      return Response.json({ ok: true, app: 'emotionaldrama' })
    return env.ASSETS.fetch(request)
  },
}
