// Captures the public landing pages used as project previews.
import { chromium } from 'playwright-core'
const sites = { 'high-altitude-dreams': 'https://highaltitudedreams.com/' }
const browser = await chromium.launch({ channel: 'chrome' })
await Promise.all(Object.entries(sites).map(async ([name, url]) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 30000 })
    await page.waitForTimeout(3500)
    await page.screenshot({ path: `public/images/${name}.jpg`, type: 'jpeg', quality: 78 })
    console.log(name, 'ok', await page.title())
  } catch (e) { console.log(name, 'failed', e.message.split('\n')[0]) }
}))
await browser.close()
