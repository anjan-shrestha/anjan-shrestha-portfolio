// Renders the still avatar and the social sharing image from the running preview.
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
const url = process.env.URL || 'http://localhost:4317/'
await Promise.all([
  (async () => {
    const p = await b.newPage({ viewport: { width: 700, height: 1000 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' })
    await p.goto(url); await p.waitForSelector('canvas'); await p.waitForTimeout(3500)
    // Clear everything behind the canvas so the PNG keeps its transparency.
    await p.addStyleTag({ content: 'html, body, .card { background: none !important; border-color: transparent !important } body::before, header, #root > .no-print { display: none !important }' })
    await p.locator('.stage canvas').screenshot({ path: 'public/images/avatar-cartoon.png', omitBackground: true })
  })(),
  (async () => {
    const p = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
    await p.goto(url); await p.waitForSelector('canvas'); await p.waitForTimeout(3500)
    await p.addStyleTag({ content: 'header, #root > .no-print { display: none !important } main > section:first-child { padding-block: 40px !important; min-height: 630px !important } main > section:first-child a, main > section:first-child button { display: none !important }' })
    await p.waitForTimeout(500)
    await p.screenshot({ path: 'public/images/social.png' })
  })(),
])
await b.close()
