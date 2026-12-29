import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import { createApp } from './app.ts'
import type { RealtimeHub } from './realtime.ts'
import { initDatabase } from './seed.ts'

const ROOT = path.resolve(import.meta.dirname, '..')
const envFile = path.join(ROOT, '.env')
if (fs.existsSync(envFile)) process.loadEnvFile(envFile)

const isProd = process.argv.includes('--prod') || process.env.NODE_ENV === 'production'
const port = Number(process.env.PORT) || 5173
const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data')
const uploadsDir = process.env.UPLOADS_DIR ? path.resolve(process.env.UPLOADS_DIR) : path.join(ROOT, 'uploads')
const distDir = path.join(ROOT, 'dist')

const adminEmail = process.env.ADMIN_EMAIL ?? ''
const adminPassword = process.env.ADMIN_PASSWORD ?? ''
let appSecret = process.env.APP_SECRET ?? ''
if (!appSecret) {
  appSecret = crypto.randomBytes(32).toString('hex')
  console.warn('[avertissement] APP_SECRET absent du .env : une clé temporaire a été générée pour cette session.')
}

const db = initDatabase(path.join(dataDir, 'portfolio.db'), { adminEmail, adminPassword })

const app = createApp({
  db,
  uploadsDir,
  appSecret,
  trustProxy: process.env.TRUST_PROXY === '1',
  csp: isProd,
  realtimeHeartbeatMs: Number(process.env.REALTIME_HEARTBEAT_MS) || undefined,
})

let viteServer: { close: () => Promise<void> } | null = null

if (isProd) {
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    console.error('Le dossier dist/ est absent. Lancez `npm run build` avant `npm start`.')
    process.exit(1)
  }
  app.use(
    express.static(distDir, {
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
        }
      },
    }),
  )
  app.get(/.*/, (req, res, next) => {
    if (req.method !== 'GET' || !req.accepts('html')) return next()
    res.setHeader('Cache-Control', 'no-cache')
    res.sendFile(path.join(distDir, 'index.html'))
  })
  app.use((_req, res) => {
    res.status(404).json({ error: 'Ressource introuvable.' })
  })
} else {
  const { createServer: createViteServer } = await import('vite')
  const vite = await createViteServer({
    root: ROOT,
    appType: 'spa',
    server: { middlewareMode: true },
  })
  viteServer = vite
  app.use(vite.middlewares)
}

const server = app.listen(port, () => {
  console.log(`\n  AFRO DEV — portfolio ${isProd ? '(production)' : '(développement)'}`)
  console.log(`  Site      : http://localhost:${port}`)
  console.log(`  Admin     : http://localhost:${port}/admin`)
  console.log(`  API       : http://localhost:${port}/api/health\n`)
})

let closing = false
async function shutdown() {
  if (closing) return
  closing = true
  // Ferme les flux SSE ouverts pour que server.close() n'attende pas indéfiniment.
  ;(app.locals.realtime as RealtimeHub | undefined)?.close()
  server.close()
  try {
    await viteServer?.close()
  } catch {
    /* ignore */
  }
  db.close()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
