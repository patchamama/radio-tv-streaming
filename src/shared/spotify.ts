import { toBase64 } from './vault/crypto'

const PENDING = 'rg-spotify-pending'
const tokenKey = (accountId: string) => `rg-spotify:${accountId}`

interface Pending { state: string; verifier: string; clientId: string; accountId: string; redirect: string }

const base64Url = (bytes: Uint8Array) => toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
const random = () => base64Url(crypto.getRandomValues(new Uint8Array(48)))

export const redirectUri = () => window.location.origin + window.location.pathname

/** Authorization Code with PKCE: the user signs in on Spotify, the app never sees the password. */
export async function authorizeUrl(clientId: string, accountId: string, redirect: string): Promise<string> {
  const pending: Pending = { state: random(), verifier: random(), clientId, accountId, redirect }
  sessionStorage.setItem(PENDING, JSON.stringify(pending))
  const challenge = base64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pending.verifier))))
  return `https://accounts.spotify.com/authorize?${new URLSearchParams({
    client_id: clientId, response_type: 'code', redirect_uri: redirect, state: pending.state,
    // The first three let the web player run (Premium); the last one starts an episode on it.
    scope: 'streaming user-read-email user-read-private user-modify-playback-state',
    code_challenge_method: 'S256', code_challenge: challenge,
  })}`
}

export async function exchangeCode(code: string, state: string): Promise<string | null> {
  const stored = sessionStorage.getItem(PENDING)
  if (!stored) return null
  const pending = JSON.parse(stored) as Pending
  if (pending.state !== state) return null
  sessionStorage.removeItem(PENDING)
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code', code, redirect_uri: pending.redirect,
      client_id: pending.clientId, code_verifier: pending.verifier,
    }),
  })
  if (!res.ok) return null
  const data = (await res.json()) as { access_token: string; expires_in: number }
  sessionStorage.setItem(tokenKey(pending.accountId), JSON.stringify({ token: data.access_token, expires: Date.now() + data.expires_in * 1000 }))
  return pending.accountId
}

export function spotifyToken(accountId: string): string | null {
  const stored = sessionStorage.getItem(tokenKey(accountId))
  if (!stored) return null
  const { token, expires } = JSON.parse(stored) as { token: string; expires: number }
  return Date.now() < expires ? token : null
}

export async function handleSpotifyRedirect() {
  const params = new URLSearchParams(window.location.search)
  const [code, state] = [params.get('code'), params.get('state')]
  if (!code || !state) return
  await exchangeCode(code, state).catch(() => null)
  window.history.replaceState(null, '', `${window.location.pathname}#settings`)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}
