import type { State } from '../app/types'

export async function loadWorkspace(): Promise<State> {
  const response = await fetch('/api/state')
  if (!response.ok) throw Error('Unable to load the workspace.')
  return response.json()
}

export function sendAction(action: string, body: Record<string, string>) {
  return fetch('/api/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Workspace': '1' },
    body: JSON.stringify(body),
  })
}
