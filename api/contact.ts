// Contact form endpoint. Emails each message through Resend, so the key and the inbox never reach the browser.
import site from '../content/site.json' with { type: 'json' }
import { checkContact, json, limiter, sameSite, type ContactFields } from './_shared.js'

const limited = limiter(5, 10 * 60_000)
const oneLine = (s: string) => s.replace(/[\p{Cc}\s]+/gu, ' ').trim()

export async function POST(request: Request): Promise<Response> {
  if (!sameSite(request)) return json(403, { error: 'forbidden' })
  if (limited(request)) return json(429, { error: 'busy' })
  if (Number(request.headers.get('content-length') ?? 0) > 30_000) return json(413, { error: 'too long' })
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return json(400, { error: 'invalid' })
  // People never see this field, so only a bot fills it in. It gets a normal reply and no email is sent.
  if (body.website) return json(200, { ok: true })
  const text = (k: string) => (typeof body[k] === 'string' ? (body[k] as string) : '')
  const f: ContactFields = { name: oneLine(text('name')), email: text('email').trim(), company: oneLine(text('company')), topic: oneLine(text('topic')), message: text('message').trim() }
  const errors = checkContact(f)
  if (Object.keys(errors).length) return json(400, { error: 'invalid', errors })

  const key = process.env.RESEND_API_KEY
  if (!key) return json(503, { error: 'unavailable' })
  const id = text('id')
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(12_000),
      // The same id on a retry means one email, not two.
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', ...(/^[\w-]{8,64}$/.test(id) ? { 'idempotency-key': `contact-${id}` } : {}) },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || 'Portfolio <onboarding@resend.dev>', to: [process.env.CONTACT_TO || site.profile.email], reply_to: f.email,
        subject: `${f.topic || 'Portfolio message'}: ${f.name}${f.company ? `, ${f.company}` : ''}`,
        text: `Name: ${f.name}\nEmail: ${f.email}\nCompany: ${f.company || 'Not given'}\nAbout: ${f.topic || 'Not given'}\n\n${f.message}\n\nSent from your portfolio contact form. Reply to this email to answer ${f.name}.`,
      }),
    })
    if (res.ok) return json(200, { ok: true })
    console.error('contact:', res.status)
    return json(res.status === 429 ? 429 : 503, { error: 'unavailable' })
  } catch (e) {
    console.error('contact:', (e as Error).name)
    return json(503, { error: 'unavailable' })
  }
}
