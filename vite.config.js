import { defineConfig } from 'vite'
import { existsSync, rmSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { spawn } from 'node:child_process'
import path from 'node:path'

function obsidianTrackerBridge() {
  const bridgeScript = path.resolve(__dirname, 'scripts/tracker_bridge.py')

  function readBody(req) {
    return new Promise((resolve, reject) => {
      let data = ''
      req.on('data', (chunk) => {
        data += chunk
      })
      req.on('end', () => resolve(data))
      req.on('error', reject)
    })
  }

  function runBridge(action, bodyText) {
    return new Promise((resolve) => {
      const child = spawn('python3', [bridgeScript, action], {
        cwd: __dirname,
      })
      let stdout = ''
      let stderr = ''
      child.stdout.on('data', (d) => {
        stdout += d.toString()
      })
      child.stderr.on('data', (d) => {
        stderr += d.toString()
      })
      child.on('close', (code) => {
        resolve({ code, stdout, stderr })
      })
      child.stdin.write(bodyText || '{}')
      child.stdin.end()
    })
  }

  return {
    name: 'obsidian-tracker-bridge',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url === '/api/tracker/health' && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: true, mode: 'local-obsidian-bridge' }))
          return
        }

        if (req.url === '/api/tracker/data' && req.method === 'GET') {
          try {
            const result = await runBridge('read', '{}')
            res.setHeader('Content-Type', 'application/json')
            if (result.code !== 0) {
              res.statusCode = 500
              res.end(result.stdout || JSON.stringify({ ok: false, error: result.stderr || 'Tracker read failed' }))
              return
            }
            res.end(result.stdout)
          } catch (err) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: false, error: err.message }))
          }
          return
        }

        if ((req.url === '/api/tracker/add' || req.url === '/api/tracker/update') && req.method === 'POST') {
          const action = req.url.endsWith('/add') ? 'add' : 'update'
          try {
            const body = await readBody(req)
            const result = await runBridge(action, body)
            res.setHeader('Content-Type', 'application/json')
            if (result.code !== 0) {
              res.statusCode = 400
              res.end(result.stdout || JSON.stringify({ ok: false, error: result.stderr || 'Bridge error' }))
              return
            }
            res.end(result.stdout)
          } catch (err) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: false, error: err.message }))
          }
          return
        }

        next()
      })
    },
  }
}

function excludePublicTrackerDemo() {
  return {
    name: 'exclude-public-tracker-demo',
    closeBundle() {
      const demoPath = path.resolve(__dirname, 'dist/data/tracker_demo.json')
      if (existsSync(demoPath)) rmSync(demoPath)
    },
  }
}

export default defineConfig({
  plugins: [react(), obsidianTrackerBridge(), excludePublicTrackerDemo()],
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          charts: ['recharts'],
          icons: ['lucide-react'],
        },
      },
    },
  },
})
