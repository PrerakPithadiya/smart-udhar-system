/**
 * API client for the backend. All requests go to /api (proxied to server in dev).
 * All business data (customers, items, transactions, payments) is stored only in MySQL via this API.
 * localStorage is used only for auth tokens (stay logged in); no business data is stored locally.
 */

const API_BASE = ''

function getToken(): string | null {
  return localStorage.getItem('lumina_access_token')
}

function getRefreshToken(): string | null {
  return localStorage.getItem('lumina_refresh_token')
}

async function request<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<T> {
  const { skipAuth, ...init } = options
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  }
  if (!skipAuth) {
    const token = getToken()
    if (token) headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers })

  // Try refresh on 401
  if (res.status === 401 && !skipAuth && getRefreshToken()) {
    const refreshed = await refreshAccessToken()
    if (refreshed) {
      const token = getToken()
      if (token) headers['Authorization'] = `Bearer ${token}`
      const retry = await fetch(`${API_BASE}${path}`, { ...init, headers })
      if (!retry.ok) throw new ApiError(retry.status, await retry.text())
      return retry.json() as Promise<T>
    }
  }

  if (!res.ok) {
    const text = await res.text()
    let message = text
    try {
      const j = JSON.parse(text)
      if (j.error) message = j.error
    } catch (_) {}
    throw new ApiError(res.status, message)
  }

  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export async function refreshAccessToken(): Promise<boolean> {
  const refresh = getRefreshToken()
  if (!refresh) return false
  try {
    const data = await request<{ accessToken: string }>('/api/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: refresh }),
      skipAuth: true,
    })
    if (data?.accessToken) {
      localStorage.setItem('lumina_access_token', data.accessToken)
      return true
    }
  } catch (_) {}
  return false
}

// --- Auth ---
export const api = {
  auth: {
    register: (body: { name: string; email: string; password: string; businessName?: string; mobile?: string }) =>
      request<{ user: any; accessToken: string; refreshToken: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(body),
        skipAuth: true,
      }),
    login: (body: { email: string; password: string }) =>
      request<{ user: any; accessToken: string; refreshToken: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(body),
        skipAuth: true,
      }),
    logout: () =>
      request('/api/auth/logout', { method: 'POST' }),
    me: () =>
      request<{
        id: string;
        name: string;
        email: string;
        avatar: string | null;
        role: string;
        business_name: string | null;
        organization_id: string;
        mobile: string | null;
        join_date: string;
        created_source: string | null;
      }>('/api/auth/me'),
    updateProfile: (body: { name?: string; email?: string; mobile?: string; currentPassword?: string; newPassword?: string }) =>
      request<{ id: string; name: string; email: string; avatar: string | null; role: string; business_name: string | null; organization_id: string; mobile: string | null; join_date: string; created_by_user_id: string | null; created_source: string | null; credentials_provided: boolean }>('/api/auth/profile', { method: 'PUT', body: JSON.stringify(body) }),
    resetPassword: (body: { email: string; newPassword: string }) =>
      request('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(body),
        skipAuth: true,
      }),
  },

  customers: {
    list: () => request<any[]>('/api/customers'),
    create: (body: any) => request<any>('/api/customers', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: any) => request<any>(`/api/customers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id: string) => request(`/api/customers/${id}`, { method: 'DELETE' }),
  },

  items: {
    list: () => request<any[]>('/api/items'),
    create: (body: any) => request<any>('/api/items', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: any) => request<any>(`/api/items/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id: string) => request(`/api/items/${id}`, { method: 'DELETE' }),
  },

  transactions: {
    list: () => request<any[]>('/api/transactions'),
    create: (body: any) => request<any>('/api/transactions', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: any) => request<any>(`/api/transactions/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id: string) => request(`/api/transactions/${id}`, { method: 'DELETE' }),
  },

  payments: {
    list: () => request<any[]>('/api/payments'),
    create: (body: any) => request<any>('/api/payments', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: any) => request<any>(`/api/payments/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id: string) => request(`/api/payments/${id}`, { method: 'DELETE' }),
  },

  settings: {
    get: () => request<{ customCategories: string[] }>('/api/settings'),
    update: (body: { customCategories: string[] }) =>
      request<{ customCategories: string[] }>('/api/settings', { method: 'PUT', body: JSON.stringify(body) }),
  },

  // Organization members (profile "Add Member")
  users: {
    list: () =>
      request<Array<{
        id: string
        name: string
        email: string
        avatar: string | null
        role: string
        business_name: string | null
        organization_id: string
        mobile: string | null
        join_date: string
        created_by_user_id: string | null
        created_by_user_name?: string | null
        created_source?: string | null
        credentials_provided: boolean
      }>>('/api/users'),
    createMember: (body: { name: string; email: string; password: string }) =>
      request<{ user: any }>('/api/users', { method: 'POST', body: JSON.stringify(body) }),
    delete: (id: string) =>
      request(`/api/users/${id}`, { method: 'DELETE' }),
  },
}
