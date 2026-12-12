type Envelope<T> = { status: 'OK'; data?: T } | { status: 'KO'; message?: string }

export interface Reply<T> {
  data?: T
  limited: boolean
  retryAfter: number
}

export class ApiError extends Error {
  constructor(
    readonly path: string,
    readonly code: number,
    message: string,
  ) {
    super(`${path} ${code}: ${message}`)
  }
}

export const basePath = document.body.dataset.basepath ?? ''

/**
 * One call to Authelia's JSON API. Authelia wraps every answer in `{status, data}`;
 * a `KO` status or a non-200 code is an error, except 429, which comes back as
 * `limited` with the seconds to wait so the caller can show a countdown.
 */
export async function call<T = undefined>(method: string, path: string, body?: unknown): Promise<Reply<T>> {
  const response = await fetch(basePath + path, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin',
  })
  const envelope = (await response.json().catch(() => ({}))) as Envelope<T>
  if (response.status === 429) {
    return { limited: true, retryAfter: Number(response.headers.get('retry-after') ?? 0) }
  }
  if (!response.ok || envelope.status === 'KO') {
    throw new ApiError(path, response.status, 'message' in envelope ? (envelope.message ?? '') : '')
  }
  return { data: envelope.data, limited: false, retryAfter: 0 }
}

export async function get<T>(path: string): Promise<T> {
  return (await call<T>('GET', path)).data as T
}

export async function post<T = undefined>(path: string, body?: unknown): Promise<T | undefined> {
  return (await call<T>('POST', path, body)).data
}

export interface Raw<T> {
  status: number
  ok: boolean
  body: (Envelope<T> & { authentication?: boolean; elevation?: boolean; limited?: boolean }) | undefined
  retryAfter: number
}

/**
 * The same call without interpreting the answer, for the places where a status
 * code is information: 401 and 403 on settings actions, 404 for "none registered".
 */
export async function raw<T = undefined>(method: string, path: string, body?: unknown): Promise<Raw<T>> {
  const response = await fetch(basePath + path, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin',
  })
  return {
    status: response.status,
    ok: response.ok,
    body: await response.json().catch(() => undefined),
    retryAfter: Number(response.headers.get('retry-after') ?? 0),
  }
}
