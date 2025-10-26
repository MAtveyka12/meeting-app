export type UserSession = {
  accessToken: string
  userId: string
  role?: string
}

export function setSession(token: string) {
  localStorage.setItem('access_token', token)
}

export function clearSession() {
  localStorage.removeItem('access_token')
}

export function getAccessToken(): string | null {
  return localStorage.getItem('access_token')
}

export function isAuthenticated(): boolean {
  return !!getAccessToken()
}


