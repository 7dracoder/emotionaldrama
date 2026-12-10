export async function rest(
  base: string | undefined,
  secret: string | undefined,
  path: string,
  init: RequestInit = {},
): Promise<Response | null> {
  if (!base || !secret) return null
  const headers = new Headers(init.headers)
  headers.set('apikey', secret)
  headers.set('Authorization', `Bearer ${secret}`)
  if (init.body && !headers.has('Content-Type'))
    headers.set('Content-Type', 'application/json')
  return fetch(`${base.replace(/\/$/, '')}/rest/v1/${path}`, { ...init, headers })
}
