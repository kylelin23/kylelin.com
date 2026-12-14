// One-time setup: log in to Spotify and save a refresh token to .env.local.
//
// 1. Create an app at https://developer.spotify.com/dashboard with the redirect URI
//    http://127.0.0.1:8888/callback
// 2. Put its Client ID and Client Secret in .env.local:
//      SPOTIFY_CLIENT_ID=...
//      SPOTIFY_CLIENT_SECRET=...
// 3. Run: npm run spotify:login
// The token is written to .env.local (ignored by git) and never printed.
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { execFile } from 'node:child_process'

const ENV_FILE = '.env.local'
const REDIRECT_URI = 'http://127.0.0.1:8888/callback'
const SCOPES = ['user-read-currently-playing', 'user-read-recently-played', 'user-top-read']

const envText = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8') : ''
const env = Object.fromEntries(
  envText
    .split('\n')
    .map((line) => line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/))
    .filter(Boolean)
    .map(([, key, value]) => [key, value.replace(/^['"]|['"]$/g, '')]),
)

if (!env.SPOTIFY_CLIENT_ID || !env.SPOTIFY_CLIENT_SECRET) {
  console.error(`Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to ${ENV_FILE} first (see the top of this script).`)
  process.exit(1)
}

const state = randomBytes(16).toString('hex')
const authUrl =
  'https://accounts.spotify.com/authorize?' +
  new URLSearchParams({
    response_type: 'code',
    client_id: env.SPOTIFY_CLIENT_ID,
    scope: SCOPES.join(' '),
    redirect_uri: REDIRECT_URI,
    state,
  })

function saveToken(token) {
  const line = `SPOTIFY_REFRESH_TOKEN=${token}`
  const text = /^SPOTIFY_REFRESH_TOKEN=.*$/m.test(envText)
    ? envText.replace(/^SPOTIFY_REFRESH_TOKEN=.*$/m, line)
    : `${envText.replace(/\n?$/, '\n')}${line}\n`
  writeFileSync(ENV_FILE, text)
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, REDIRECT_URI)
  if (url.pathname !== '/callback') return res.writeHead(404).end()
  const finish = (message, ok) => {
    res.writeHead(ok ? 200 : 400, { 'Content-Type': 'text/html' })
    res.end(`<p style="font:16px system-ui;padding:40px">${message}</p>`)
    console.log(message)
    server.close()
    process.exitCode = ok ? 0 : 1
  }
  if (url.searchParams.get('state') !== state) return finish('Login failed: state did not match. Try again.', false)
  if (url.searchParams.get('error')) return finish(`Login cancelled: ${url.searchParams.get('error')}`, false)

  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'authorization_code', code: url.searchParams.get('code'), redirect_uri: REDIRECT_URI }),
  })
  const data = await response.json()
  if (!response.ok || !data.refresh_token) {
    return finish(`Login failed: ${data.error_description ?? data.error ?? response.status}`, false)
  }
  saveToken(data.refresh_token)
  finish(`Connected! Saved your Spotify refresh token to ${ENV_FILE}. You can close this tab.`, true)
})

server.listen(8888, '127.0.0.1', () => {
  console.log('Opening Spotify login in your browser. If it does not open, visit:\n')
  console.log(authUrl + '\n')
  execFile('open', [authUrl], () => {})
})
