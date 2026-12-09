import type { ApiResponse, Fetcher, Page } from './types'

const pages: Record<string, Page> = {
  '/requests': {
    items: [
      { id: 'R1', title: 'Check meter', status: 'open' },
      { id: 'R2', title: 'Close ticket', status: 'closed' }
    ],
    next: '/requests?page=2'
  },
  '/requests?page=2': {
    items: [
      { id: 'R1', title: 'Updated title', status: 'open' },
      { id: 'R3', title: 'Review pump, then log', status: 'open' },
    ],
    next: null
  },
}

export function mockApi(path: string): ApiResponse {
  const page = pages[path]
  if (!page) {
    return { status: 404, json: null }
  }
  return { status: 200, json: page }
}

export function mockApiWithFailure(failingPath: string, status = 503): Fetcher {
  return (path) => (path === failingPath ? { status, json: null } : mockApi(path))
}
