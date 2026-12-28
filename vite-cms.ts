// Connects content/site.json to the build, and lets /admin save it during local development.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import type { IncomingMessage } from 'node:http'
import { loadEnv, type Plugin } from 'vite'
import { designAttrs, designCss } from './src/lib/design'
import { validate, type Site } from './src/schema'

const FILE = resolve('content/site.json')
const read = () => JSON.parse(readFileSync(FILE, 'utf8')) as Site
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export function render(html: string, s: Site, page?: Site['pages'][number]) {
  const origin = 'https://www.anjanshrestha1.com.np/'
  const values: Record<string, string> = {
    title: page ? `${page.title} | ${s.profile.name}` : s.seo.title, description: (page?.intro || s.seo.description),
    url: origin + (page ? `${page.slug}/` : ''), theme: s.design.defaultTheme, themecolor: s.design.colors[s.design.defaultTheme].page,
  }
  const attrs = Object.entries(designAttrs(s.effects)).map(([k, v]) => `${k}="${v}"`).join(' ')
  return html.replace(/%(title|description|url|theme|themecolor)%/g, (_, k) => esc(values[k])).replace('<html ', () => `<html ${attrs} `)
    .replace('<!--design-->', () => `<style id="design">${designCss(s.design, s.effects)}</style>`)
}

const body = (req: IncomingMessage) => new Promise<string>((done, fail) => {
  const parts: Buffer[] = []; let size = 0
  req.on('data', (c: Buffer) => { size += c.length; if (size > 25e6) { fail(new Error('Too large')); req.destroy() } else parts.push(c) })
  req.on('end', () => done(Buffer.concat(parts).toString('utf8'))); req.on('error', fail)
})

export function cms(): Plugin {
  return {
    name: 'cms', enforce: 'pre',
    // In development render on request. For builds, writeBundle fills the template once per page.
    transformIndexHtml: { order: 'pre', handler: (html, ctx) => (ctx.server || ctx.filename.replace(/\\/g, '/').includes('/admin/') ? render(html, read()) : html) },
    buildStart() {
      const problems = validate(read())
      if (problems.length) this.error(`content/site.json: ${problems.join('; ')}`)
    },
    generateBundle: { order: 'post', handler() { this.emitFile({ type: 'asset', fileName: 'content.json', source: readFileSync(FILE, 'utf8') }) } },
    writeBundle(o) {
      // One real HTML file per page, so titles, sharing and direct links work on any static host.
      const dir = o.dir!, s = read()
      const template = readFileSync(join(dir, 'index.html'), 'utf8')
      writeFileSync(join(dir, 'index.html'), render(template, s))
      writeFileSync(join(dir, '404.html'), render(template, s).replace(/<title>.*?<\/title>/, '<title>Page not found</title>'))
      for (const p of s.pages.filter((x) => x.published)) { mkdirSync(join(dir, p.slug), { recursive: true }); writeFileSync(join(dir, p.slug, 'index.html'), render(template, s, p)) }
    },
    hotUpdate({ file, modules }) {
      if (resolve(file) !== FILE) return
      // The CMS reloads its own preview, so skip the full reload that would interrupt editing.
      modules.forEach((m) => this.environment.moduleGraph.invalidateModule(m))
      return []
    },
    configureServer(server) {
      // Runs the chat and contact functions during development. Put ANTHROPIC_API_KEY and RESEND_API_KEY in .env.local to try them.
      const env = loadEnv('development', process.cwd(), '')
      for (const k of ['ANTHROPIC_API_KEY', 'CHAT_MODEL', 'RESEND_API_KEY', 'CONTACT_TO', 'CONTACT_FROM']) if (env[k]) process.env[k] ??= env[k]
      for (const name of ['chat', 'contact']) server.middlewares.use(`/api/${name}`, (req, res) => {
        body(req).then(async (text) => {
          const { POST } = (await server.ssrLoadModule(`/api/${name}.ts`)) as { POST: (r: Request) => Promise<Response> }
          const headers = new Headers(Object.entries(req.headers).map(([k, v]) => [k, String(v)]))
          const out = await POST(new Request(`http://${req.headers.host}/api/${name}`, { method: 'POST', headers, body: text || '{}' }))
          res.writeHead(out.status, Object.fromEntries(out.headers))
          if (out.body) for await (const part of out.body as unknown as AsyncIterable<Uint8Array>) res.write(part)
          res.end()
        }).catch(() => { if (res.headersSent) return res.destroy(); res.statusCode = 500; res.end() }) // a half-sent answer must not look complete
      })
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split('?')[0]
        if (path === '/content.json') { res.setHeader('content-type', 'application/json'); res.setHeader('x-cms-local', '1'); res.setHeader('cache-control', 'no-store'); return res.end(readFileSync(FILE)) }
        if (path !== '/__cms/save') return next()
        const reply = (status: number, data: object) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(data)) }
        const sameSite = req.headers.origin && new URL(req.headers.origin).host === req.headers.host
        if (req.method !== 'POST' || !sameSite || !req.headers['content-type']?.includes('application/json')) return reply(403, { error: 'Not allowed' })
        body(req).then((text) => {
          const { base, site, files } = JSON.parse(text) as { base: string; site: Site; files: { path: string; base64: string }[] }
          if (JSON.stringify(read()) !== base) return reply(409, { error: 'site.json was changed outside the CMS' })
          const problems = validate(site)
          if (problems.length) return reply(422, { error: problems.join('. ') })
          mkdirSync('public/uploads', { recursive: true })
          for (const f of files) writeFileSync(join('public/uploads', basename(f.path)), Buffer.from(f.base64, 'base64'))
          writeFileSync(FILE, JSON.stringify(site, null, 2) + '\n')
          reply(200, { ok: true })
        }).catch((e: Error) => reply(400, { error: e.message }))
      })
    },
  }
}
