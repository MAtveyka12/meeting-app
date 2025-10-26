// Always use reverse-proxy paths to avoid CORS (configured in nginx inside the frontend container)
const wsProto = (typeof window !== 'undefined' && window.location.protocol === 'https:') ? 'wss' : 'ws'
const host = (typeof window !== 'undefined') ? window.location.host : 'localhost:5173'

export const API = {
  auth: '/api/auth',
  profile: '/api/profile',
  matching: '/api/matching',
  chat: '/api/chat',
  notifWS: `${wsProto}://${host}/ws`,
}

export function authHeader(): HeadersInit {
  const t = localStorage.getItem('access_token')
  const headers: Record<string, string> = {}
  if (t) headers.Authorization = `Bearer ${t}`
  return headers
}


