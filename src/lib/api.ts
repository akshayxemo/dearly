export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api/${path}`, { credentials: 'same-origin', ...options, headers: { 'Content-Type': 'application/json', ...options?.headers } })
  const result = await response.json().catch(() => ({ error: 'The server returned an unexpected response. Please try again.' }))
  if (!response.ok) throw new Error(result.error || 'Something went wrong. Please try again.')
  return result
}
export const json = (body: unknown, method = 'POST'): RequestInit => ({ method, body: JSON.stringify(body) })
export async function copyText(value: string) {
  if (navigator.clipboard) return navigator.clipboard.writeText(value)
  throw new Error('Clipboard isn’t available. Select and copy the link shown below.')
}
