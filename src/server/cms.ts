// Local saving for the editor. It works only during `npm run dev`, because a deployed site has no writable disk.
// A deployed site is edited through GitHub instead (see README).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { validate, type Site } from '../schema'

const FILE = resolve(process.cwd(), 'content/site.json')
const read = () => readFileSync(FILE, 'utf8')
const headers = { 'content-type': 'application/json', 'cache-control': 'no-store' }
export const local = () => process.env.NODE_ENV !== 'production'

export function GET() {
  return new Response(read(), { headers: { ...headers, ...(local() ? { 'x-cms-local': '1' } : {}) } })
}

export async function POST(request: Request) {
  const reply = (status: number, data: object) => Response.json(data, { status, headers })
  const origin = request.headers.get('origin')
  const sameSite = !!origin && new URL(origin).host === request.headers.get('host')
  if (!local() || !sameSite || !request.headers.get('content-type')?.includes('application/json')) return reply(403, { error: 'Not allowed' })
  try {
    const { base, site, files } = (await request.json()) as { base: string; site: Site; files: { path: string; base64: string }[] }
    if (JSON.stringify(JSON.parse(read())) !== base) return reply(409, { error: 'site.json was changed outside the CMS' })
    const problems = validate(site)
    if (problems.length) return reply(422, { error: problems.join('. ') })
    mkdirSync(resolve(process.cwd(), 'public/uploads'), { recursive: true })
    for (const f of files) writeFileSync(join(process.cwd(), 'public/uploads', basename(f.path)), Buffer.from(f.base64, 'base64'))
    writeFileSync(FILE, JSON.stringify(site, null, 2) + '\n')
    return reply(200, { ok: true })
  } catch (e) { return reply(400, { error: (e as Error).message }) }
}
