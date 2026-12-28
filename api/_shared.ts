// Checks used by every endpoint. The underscore keeps Vercel from publishing this file as one.
export const json = (status: number, data: object) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } })

export function sameSite(request: Request) {
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try { return !!origin && !!host && new URL(origin).host === host } catch { return false }
}

/** Best effort: each server instance counts separately. */
export function limiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>()
  return (request: Request) => {
    const ip = request.headers.get('x-real-ip') ?? 'unknown', now = Date.now()
    if (hits.size > 5000) hits.clear()
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs)
    recent.push(now)
    hits.set(ip, recent)
    return recent.length > limit
  }
}

export type ContactFields = { name: string; email: string; company: string; topic: string; message: string }
export type ContactErrors = Partial<Record<keyof ContactFields, string>>
export const MAX_MESSAGE = 4000

/** The same rules run in the form and on the server. */
export function checkContact(f: ContactFields): ContactErrors {
  const out: ContactErrors = {}
  if (f.name.trim().length < 2) out.name = 'Enter your name'
  else if (f.name.length > 100) out.name = 'Use 100 characters or fewer'
  if (!/^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:".]{2,}$/.test(f.email.trim()) || f.email.length > 200) out.email = 'Enter an email address like name@company.com'
  if (f.company.length > 120) out.company = 'Use 120 characters or fewer'
  if (f.topic.length > 80) out.topic = 'Choose one of the options'
  if (f.message.trim().length < 10) out.message = 'Write a few words about why you are getting in touch'
  else if (f.message.length > MAX_MESSAGE) out.message = `Use ${MAX_MESSAGE} characters or fewer`
  return out
}
