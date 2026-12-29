// Lists the screenshots in public/projects/<project id>/ so the site can show them. Runs before `dev` and `build`.
import { existsSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = 'public/projects'
const files = []
if (existsSync(root)) {
  for (const id of readdirSync(root).sort()) {
    const dir = join(root, id)
    if (!statSync(dir).isDirectory()) continue
    for (const f of readdirSync(dir).sort()) if (/\.(png|jpe?g|webp|avif|gif|svg)$/i.test(f)) files.push(`/projects/${id}/${f}`)
  }
}
writeFileSync('src/projects-manifest.json', JSON.stringify(files, null, 2) + '\n')
console.log(`projects: ${files.length} screenshot${files.length === 1 ? '' : 's'}`)
