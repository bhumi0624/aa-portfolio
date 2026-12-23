import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')

before(() => {
  const result = spawn('npm', ['run', 'build'], { cwd: root, encoding: 'utf8' })
  let output = ''
  result.stdout?.on('data', (chunk) => { output += chunk })
  result.stderr?.on('data', (chunk) => { output += chunk })
  return new Promise((resolve, reject) => {
    result.on('error', reject)
    result.on('close', (code) => code === 0 ? resolve() : reject(new Error(output)))
  })
})

test('production build excludes all tracker data while local tracker data remains available', () => {
  assert.equal(existsSync(path.join(dist, 'data', 'tracker_private.json')), false)
  assert.equal(existsSync(path.join(dist, 'data', 'tracker_demo.json')), false)
  assert.equal(existsSync(path.join(root, '.local-data', 'tracker_private.json')), true)
  assert.equal(existsSync(path.join(root, 'public', 'data', 'tracker_demo.json')), true)
})

test('public metadata and profile use current, anonymized copy', () => {
  const metadata = readFileSync(path.join(root, 'index.html'), 'utf8')
  const profile = JSON.parse(readFileSync(path.join(root, 'public', 'data', 'profile.json'), 'utf8'))
  assert.doesNotMatch(metadata, /job application tracker|39,251 m/i)
  assert.match(metadata, /verified drilling analytics/i)
  const publicText = JSON.stringify(profile)
  assert.doesNotMatch(publicText, /Arga Morini|\bAMI\b|\bAMO\b/)
  assert.doesNotMatch(publicText, /Perusahaan A \(Perusahaan A\)|Perusahaan B \(Perusahaan B\)/)
  for (const locale of Object.values(profile)) {
    assert.equal('phone' in locale.personal, false)
    assert.equal(locale.references.length, 2)
    assert.match(JSON.stringify(locale.references), /M\. Syukran Adriansyah/)
    assert.match(JSON.stringify(locale.references), /Erick Syarifudin/)
    assert.match(JSON.stringify(locale.references), /Direct Supervisor|Atasan Langsung/)
  }
  assert.match(readFileSync(path.join(root, 'src', 'App.jsx'), 'utf8'), /requestFullCV/)
  assert.match(metadata, /favicon-48\.png/)
  const drilling = JSON.parse(readFileSync(path.join(root, 'public', 'data', 'drilling_stats.json'), 'utf8'))
  assert.deepEqual(drilling.grand_total, { holes: 1736, samples: 42746, meters: 39251.85, avg_recovery: 98.94 })
  const sectionHeadYears = drilling.by_year.filter((row) => Number(row.year) >= 2022)
  assert.equal(sectionHeadYears.reduce((sum, row) => sum + row.holes, 0), 995)
  assert.equal(sectionHeadYears.reduce((sum, row) => sum + row.samples, 0), 28146)
  assert.equal(Number(sectionHeadYears.reduce((sum, row) => sum + row.meters, 0).toFixed(2)), 26143.45)
  assert.match(JSON.stringify(profile.en.key_metrics), /26,143\.45 m/)
  assert.match(JSON.stringify(profile.en.key_metrics), /Section Head/)
  assert.match(readFileSync(path.join(root, 'src', 'i18n.js'), 'utf8'), /Total Consolidated Drilling Dataset/)
})

test('production assets do not contain private application identifiers', () => {
  const privateTracker = JSON.parse(readFileSync(path.join(root, '.local-data', 'tracker_private.json'), 'utf8'))
  const privateValues = privateTracker.applications
    .flatMap((app) => [app.id, app.file_rel, app.notes, app.job_url])
    .filter((value) => typeof value === 'string' && value.length > 0)
  const files = []
  const visit = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) visit(full)
      else files.push(full)
    }
  }
  visit(dist)
  const content = files.map((file) => readFileSync(file).toString('utf8')).join('\n')
  for (const value of privateValues) assert.equal(content.includes(value), false, `private value leaked: ${value}`)
})
