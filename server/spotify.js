// Fetches Kyle's live Spotify stats with a long-lived refresh token.
// Runs only on the server (the Vercel function in api/, or the Vite dev server),
// so the client secret and refresh token never reach the browser.

const API = 'https://api.spotify.com/v1'

// Access tokens last an hour; reuse one while it's still good
let cached = { token: null, expires: 0 }

async function accessToken({ SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN }) {
  if (cached.token && Date.now() < cached.expires) return cached.token
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: SPOTIFY_REFRESH_TOKEN }),
  })
  if (!response.ok) throw new Error(`Spotify token request failed (${response.status})`)
  const data = await response.json()
  cached = { token: data.access_token, expires: Date.now() + (data.expires_in - 60) * 1000 }
  return cached.token
}

async function get(token, path) {
  const response = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` } })
  if (response.status === 204) return null // nothing playing
  if (!response.ok) throw new Error(`Spotify ${path} failed (${response.status})`)
  return response.json()
}

// The smallest album image that is still at least `min` pixels wide
function pickImage(images = [], min = 160) {
  const big = [...images].sort((a, b) => a.width - b.width).find((image) => image.width >= min)
  return (big ?? images[0])?.url ?? null
}

function trackInfo(track) {
  return {
    title: track.name,
    artist: track.artists.map((artist) => artist.name).join(', '),
    album: track.album.name,
    image: pickImage(track.album.images),
    url: track.external_urls.spotify,
    durationMs: track.duration_ms,
  }
}

export function spotifyConfigured(env) {
  return Boolean(env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET && env.SPOTIFY_REFRESH_TOKEN)
}

export async function getSpotifyStats(env) {
  if (!spotifyConfigured(env)) throw new Error('Spotify is not connected yet')
  const token = await accessToken(env)
  // Spotify sometimes fails one request with a 5xx; show the rest instead of nothing
  const results = await Promise.allSettled([
    get(token, '/me/player/currently-playing'),
    get(token, '/me/player/recently-played?limit=1'),
    get(token, '/me/top/artists?limit=6&time_range=short_term'),
    get(token, '/me/top/tracks?limit=6&time_range=short_term'),
  ])
  if (results.every((result) => result.status === 'rejected')) throw results[0].reason
  const [current, recent, artists, tracks] = results.map((result) => (result.status === 'fulfilled' ? result.value : null))

  // Podcasts and ads come back without a track; only show music
  const playing = current?.item?.type === 'track' ? current : null
  const last = recent?.items?.[0]

  return {
    nowPlaying: playing && {
      ...trackInfo(playing.item),
      isPlaying: playing.is_playing,
      progressMs: playing.progress_ms,
    },
    lastPlayed: last && { ...trackInfo(last.track), playedAt: last.played_at },
    topArtists: (artists?.items ?? []).map((artist) => ({
      name: artist.name,
      image: pickImage(artist.images, 120),
      url: artist.external_urls.spotify,
    })),
    topTracks: (tracks?.items ?? []).map(trackInfo),
    fetchedAt: Date.now(),
  }
}
