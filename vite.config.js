import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { getSpotifyStats } from './server/spotify.js'

// Serves /api/spotify on the dev server the same way the Vercel function does in
// production, using the Spotify keys in .env.local
function spotifyDevApi(env) {
  return {
    name: 'spotify-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/spotify', async (req, res) => {
        res.setHeader('Content-Type', 'application/json')
        try {
          res.end(JSON.stringify(await getSpotifyStats(env)))
        } catch (error) {
          res.statusCode = 503
          res.end(JSON.stringify({ error: error.message }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), spotifyDevApi(loadEnv(mode, process.cwd(), 'SPOTIFY_'))],
}))
