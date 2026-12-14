// Vercel serverless function: GET /api/spotify returns Kyle's live Spotify stats.
// Needs SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET and SPOTIFY_REFRESH_TOKEN set as
// environment variables in the Vercel project (npm run spotify:login makes the token).
import { getSpotifyStats } from '../server/spotify.js'

export default async function handler(req, res) {
  try {
    const stats = await getSpotifyStats(process.env)
    // Let Vercel's edge cache share one answer between visitors for 30 seconds
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=30')
    res.status(200).json(stats)
  } catch (error) {
    res.setHeader('Cache-Control', 'no-store')
    res.status(503).json({ error: error.message })
  }
}
