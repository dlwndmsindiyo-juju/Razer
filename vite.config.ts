import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { Buffer } from 'node:buffer'
import { defineConfig, loadEnv, type Plugin } from 'vite'

const supportProxy = {
  '/api/support': 'http://localhost:3000',
}

function commerceDev(): Plugin {
  return {
    name: 'commerce-api-dev',
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.envDir, '')
      // 주문 서버(server/commerce.ts)가 쓰는 값을 .env 에서 넘겨줌 (이미 셸에 있으면 그 값을 우선)
      for (const key of ['FIREBASE_SERVICE_ACCOUNT_JSON', 'FIREBASE_SERVICE_ACCOUNT_PATH', 'GCLOUD_PROJECT', 'FIRESTORE_EMULATOR_HOST', 'FIREBASE_AUTH_EMULATOR_HOST']) {
        if (env[key]) process.env[key] ??= env[key]
      }
      server.middlewares.use('/api/commerce', async (req, res) => {
        if (req.method !== 'POST') {
          res.writeHead(405).end()
          return
        }
        try {
          const chunks: Uint8Array[] = []
          let size = 0
          for await (const chunk of req) {
            size += chunk.length
            if (size > 50000) {
              res.writeHead(413).end()
              return
            }
            chunks.push(chunk)
          }
          const { commerce } = await server.ssrLoadModule('/server/commerce.ts')
          const response: Response = await commerce(new Request('http://localhost/api/commerce', {
            method: 'POST',
            headers: { Authorization: req.headers.authorization ?? '' },
            body: Buffer.concat(chunks).toString('utf8'),
          }))
          res.writeHead(response.status, Object.fromEntries(response.headers))
          res.end(await response.text())
        } catch (error) {
          console.error('Commerce dev middleware failed', error)
          if (!res.headersSent) res.writeHead(503, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: 'commerce-unavailable' }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    commerceDev(),
  ],
  server: {
    open: true,
    proxy: supportProxy,
  },
  preview: {
    proxy: supportProxy,
  },
})
