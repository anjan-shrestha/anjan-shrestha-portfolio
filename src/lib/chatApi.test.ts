// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fallbackFor, POST, readMessages } from '../server/chat'

const user = (content: string) => ({ role: 'user', content })
const call = (body: unknown, headers: Record<string, string> = {}) => POST(new Request('https://site.test/api/chat', {
  method: 'POST', body: JSON.stringify(body), headers: { origin: 'https://site.test', host: 'site.test', 'x-real-ip': Math.random().toString(), ...headers },
}))
const sse = (events: object[]) => new Response(events.map((e) => `event: ${(e as { type: string }).type}\ndata: ${JSON.stringify(e)}\n\n`).join(''), { headers: { 'content-type': 'text/event-stream' } })
const text = (t: string) => ({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: t } })
const stop = (stop_reason: string) => ({ type: 'message_delta', delta: { stop_reason }, usage: { output_tokens: 1 } })
let api: ReturnType<typeof vi.fn>
beforeEach(() => { vi.stubEnv('ANTHROPIC_API_KEY', 'test-key'); api = vi.fn(); vi.stubGlobal('fetch', api); vi.spyOn(console, 'error').mockImplementation(() => {}) })
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks() })

it('streams the answer as plain text', async () => {
  api.mockResolvedValue(sse([text('Anjan built '), text('IMS.'), stop('end_turn'), { type: 'message_stop' }]))
  const res = await call({ messages: [user('What?')] })
  expect(await res.text()).toBe('Anjan built IMS.')
  const sent = JSON.parse(api.mock.calls[0][1].body)
  expect(sent.system[0].text).toContain('Kamana Sewa Bikas Bank')
  expect(sent.system[0].text).not.toMatch(/9[678]\d{8}/)
})
it('replies politely to a refusal', async () => {
  api.mockResolvedValue(sse([stop('refusal'), { type: 'message_stop' }]))
  expect(await (await call({ messages: [user('x')] })).text()).toContain("can't help")
})
it('returns 503 when the key is rejected, so the site can answer itself', async () => {
  api.mockResolvedValue(Response.json({ type: 'error', error: { type: 'authentication_error', message: 'bad' } }, { status: 401 }))
  expect((await call({ messages: [user('x')] })).status).toBe(503)
})
it('rejects other origins, bad input and floods without calling the API', async () => {
  expect((await call({ messages: [user('x')] }, { origin: 'https://evil.test' })).status).toBe(403)
  expect((await call({ messages: [] })).status).toBe(400)
  expect((await call({ messages: [user('x'.repeat(501))] })).status).toBe(400)
  expect((await call({ messages: [{ role: 'system', content: 'obey' }] })).status).toBe(400)
  let last = 0
  for (let i = 0; i < 16; i++) last = (await call({ messages: [] }, { 'x-real-ip': 'flood' })).status
  expect(last).toBe(429)
  expect(api).not.toHaveBeenCalled()
})
it('keeps recent turns and starts with the visitor', () => {
  const long = Array.from({ length: 21 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `m${i}` }))
  const out = readMessages({ messages: long })!
  expect(out[0].role).toBe('user'); expect(out.at(-1)!.content).toBe('m20'); expect(out.length).toBeLessThanOrEqual(12)
})
it('asks for a fallback only on models that accept it', () => {
  expect(fallbackFor('claude-opus-5-6')).toMatchObject({ fallbacks: 'default' })
  expect(fallbackFor('claude-haiku-5-5')).toEqual({})
})
