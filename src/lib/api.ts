export class ApiError extends Error {
  status: number
  fields?: Record<string, string>

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}

type ApiOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const method = options.method ?? 'GET'
  const headers: Record<string, string> = {}
  let body: BodyInit | undefined

  if (options.body instanceof FormData) {
    body = options.body
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }
  // En-tête personnalisé exigé par l'API pour toute requête mutante (protection CSRF).
  if (method !== 'GET') headers['X-Requested-With'] = 'afrodev-admin'

  let response: Response
  try {
    response = await fetch(path, { method, headers, body, credentials: 'same-origin', signal: options.signal })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError('Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.', 0)
  }

  if (response.status === 204) return undefined as T
  const data = (await response.json().catch(() => null)) as { error?: string; fields?: Record<string, string> } | null
  if (!response.ok) {
    throw new ApiError(data?.error ?? 'Une erreur est survenue. Réessayez.', response.status, data?.fields)
  }
  return data as T
}

export async function uploadImage(file: File, signal?: AbortSignal): Promise<string> {
  const form = new FormData()
  form.append('image', file)
  const result = await api<{ url: string }>('/api/admin/uploads', { method: 'POST', body: form, signal })
  return result.url
}
