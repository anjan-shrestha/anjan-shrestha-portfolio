// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { POST } from '../server/contact'

const good = { name: 'Sita Rai', email: 'sita@company.test', company: 'Company', topic: 'Job opportunity', message: 'We have a role for you.', website: '', id: 'abcdef123456' }
const call = (body: unknown, headers: Record<string, string> = {}) => POST(new Request('https://site.test/api/contact', {
  method: 'POST', body: JSON.stringify(body), headers: { origin: 'https://site.test', host: 'site.test', 'x-real-ip': Math.random().toString(), ...headers },
}))
let api: ReturnType<typeof vi.fn>
beforeEach(() => { vi.stubEnv('RESEND_API_KEY', 'test-key'); vi.stubEnv('CONTACT_TO', 'me@inbox.test'); api = vi.fn(async () => Response.json({ id: '1' })); vi.stubGlobal('fetch', api); vi.spyOn(console, 'error').mockImplementation(() => {}) })
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks() })

it('emails the message, with replies going to the visitor', async () => {
  expect((await call(good)).status).toBe(200)
  const [url, o] = api.mock.calls[0], sent = JSON.parse(o.body)
  expect(url).toBe('https://api.resend.com/emails')
  expect(sent).toMatchObject({ to: ['me@inbox.test'], reply_to: 'sita@company.test', subject: 'Job opportunity: Sita Rai, Company' })
  expect(sent.text).toContain('We have a role for you.')
  expect(o.headers['idempotency-key']).toBe('contact-abcdef123456')
})
it('keeps line breaks out of the subject', async () => {
  await call({ ...good, name: 'Sita\r\nBcc: x@evil.test' })
  expect(JSON.parse(api.mock.calls[0][1].body).subject).not.toMatch(/[\r\n]/)
})
it('explains what is wrong and sends nothing', async () => {
  const res = await call({ ...good, email: 'nope', message: 'hi' })
  expect(res.status).toBe(400)
  expect(Object.keys((await res.json()).errors)).toEqual(['email', 'message'])
  expect((await call({ ...good, email: 'a@b.test, c@d.test' })).status).toBe(400)
  expect((await call(good, { origin: 'https://evil.test' })).status).toBe(403)
  expect(api).not.toHaveBeenCalled()
})
it('ignores bots and stops floods', async () => {
  expect((await call({ ...good, website: 'spam' })).status).toBe(200)
  expect(api).not.toHaveBeenCalled()
  let last = 0
  for (let i = 0; i < 6; i++) last = (await call(good, { 'x-real-ip': 'flood' })).status
  expect(last).toBe(429)
})
it('says so when email is not set up or fails, so the form can offer another way', async () => {
  api.mockResolvedValueOnce(Response.json({}, { status: 403 }))
  expect((await call(good)).status).toBe(503)
  vi.stubEnv('RESEND_API_KEY', '')
  expect((await call(good)).status).toBe(503)
})
