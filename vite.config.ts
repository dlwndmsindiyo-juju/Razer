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
      if (env.FIREBASE_SERVICE_ACCOUNT_JSON) process.env.FIREBASE_SERVICE_ACCOUNT_JSON ??= env.FIREBASE_SERVICE_ACCOUNT_JSON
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
        } catch {
          res.writeHead(503).end()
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
