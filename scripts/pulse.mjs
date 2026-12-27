// Runs the tests, then writes public/pulse.json for the "Last shipped" card.
// Exits with an error if tests fail, which stops the deploy.
import { execSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const out = join(mkdtempSync(join(tmpdir(), 'pulse-')), 'tests.json')
const run = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--reporter=default', '--reporter=json', `--outputFile.json=${out}`], { stdio: 'inherit' })
if (run.status) process.exit(run.status)
const { numPassedTests: passed, numTotalTests: total } = JSON.parse(readFileSync(out, 'utf8'))
const git = (c) => { try { return execSync(`git ${c}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return '' } }
writeFileSync('public/pulse.json', JSON.stringify({
  commit: process.env.VERCEL_GIT_COMMIT_SHA || git('rev-parse HEAD'),
  message: (process.env.VERCEL_GIT_COMMIT_MESSAGE || git('log -1 --pretty=%s')).split('\n')[0],
  time: new Date().toISOString(), tests: { passed, total },
}))
