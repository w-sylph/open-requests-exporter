import type { Fetcher, OpenRequest } from './types'

export const START_PATH = '/requests'

export class RequestFailedError extends Error {
  readonly path: string
  readonly status: number

  constructor(path: string, status: number) {
    super(`Request failed: GET ${path} returned HTTP ${status}`)
    this.name = 'RequestFailedError'
    this.path = path
    this.status = status
  }
}

export async function fetchOpenRequests(
  fetcher: Fetcher,
  startPath: string = START_PATH
): Promise<OpenRequest[]> {
  const result: OpenRequest[] = []
  const seenIds = new Set<string>()
  const visitedPaths = new Set<string>()
  let path: string | null = startPath

  while (path !== null) {
    if (visitedPaths.has(path)) {
      throw new Error(`Pagination loop detected at ${path}`)
    }
    visitedPaths.add(path)

    const response = await fetcher(path)
    if (response.status !== 200) {
      throw new RequestFailedError(path, response.status)
    }
    if (!response.json || !Array.isArray(response.json.items)) {
      throw new Error(`Malformed response body for ${path}`)
    }

    for (const item of response.json.items) {
      // Status must be exactly 'open'. Only open records take part in dedupe,
      // so a closed record never blocks a later open record with the same id.
      if (item.status !== 'open' || seenIds.has(item.id)) {
        continue
      }
      seenIds.add(item.id)
      result.push({ id: item.id, title: item.title })
    }

    path = response.json.next ?? null
  }

  return result
}
