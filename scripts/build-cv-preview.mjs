// Turns each page of public/Anjan_Shrestha_CV.pdf into an image for the Resume button's hover preview.
// Run it after replacing the resume: npm run cv-preview
// It opens the PDF in the Chrome installed on this PC, captures each page at twice its size, and saves
// public/images/cv-page-<n>.webp plus src/cv-pages.json, which lists the pages for the site.
import { chromium } from 'playwright-core'
import sharp from 'sharp'
import { readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const pdf = join('public', 'Anjan_Shrestha_CV.pdf')
const width = 1632 // A US Letter page at 200%. The page height comes from the PDF itself.

const browser = await chromium.launch({ channel: 'chrome', headless: true })
let shot
try {
  const page = await browser.newPage({ viewport: { width: 1900, height: 9000 } })
  await page.goto(`${pathToFileURL(pdf).href}#toolbar=0&navpanes=0&zoom=200`)
  await page.waitForTimeout(8000) // the viewer draws pages a moment after it opens
  shot = await page.screenshot()
} finally {
  await browser.close()
}

// Pages are white on the viewer's dark background. Find the page's left edge on a middle row,
// then follow the white margin just inside it down the image: each long white run is one page.
const { data, info } = await sharp(shot).greyscale().raw().toBuffer({ resolveWithObject: true })
const W = info.width, H = info.height
const at = (x, y) => data[y * W + x]
const row = Math.floor(Math.min(H, 1000) / 2)
let left = 0
while (left < W && at(left, row) < 200) left++
const x = left + 6
const pages = []
for (let y = 0, start = -1; y <= H; y++) {
  const white = y < H && at(x, y) > 200
  if (white && start < 0) start = y
  if (!white && start >= 0) { if (y - start > 600) pages.push([start, y]); start = -1 }
}
if (!pages.length) throw new Error('No pages found. Is Chrome installed, and does the PDF open in it?')

for (const f of readdirSync('public/images')) if (/^cv-page-\d+\.webp$/.test(f)) rmSync(join('public/images', f))
const list = []
for (const [i, [top, bottom]] of pages.entries()) {
  const file = `/images/cv-page-${i + 1}.webp`
  const out = await sharp(shot).extract({ left, top, width, height: bottom - top }).resize(1224).webp({ quality: 86 }).toFile(join('public', file))
  list.push({ src: file, width: out.width, height: out.height })
}
writeFileSync('src/cv-pages.json', JSON.stringify(list, null, 2) + '\n')
console.log(`Resume preview: ${list.length} page${list.length === 1 ? '' : 's'}`)
