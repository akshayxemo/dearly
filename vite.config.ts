import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import handler from './server/handler'

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''))
  return {
    plugins: [react(), {
      name: 'dearly-local-api',
      configureServer(server) {
        server.middlewares.use('/api', (req, res) => { void handler(req, res) })
      },
    }],
  }
})
