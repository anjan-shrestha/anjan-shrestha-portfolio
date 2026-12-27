// Records gzipped JavaScript sizes from the last build in src/bundle.json.
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'))
const collect = (key, seen = new Set()) => {
  if (seen.has(key)) return seen
  seen.add(key); manifest[key].imports?.forEach((k) => collect(k, seen)); return seen
}
const size = (keys) => Math.round([...keys].reduce((n, k) => n + gzipSync(readFileSync(`dist/${manifest[k].file}`)).length, 0) / 1024)
const first = collect('index.html')
const after = size(first)
const before = size(new Set([...first, ...collect('src/components/AvatarScene.tsx')]))
writeFileSync('src/bundle.json', JSON.stringify({ before, after }) + '\n')
console.log({ before, after })
