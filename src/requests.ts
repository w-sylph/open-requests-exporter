import type { Fetcher, OpenRequest, ServiceRequest } from './types'
import { MalformedResponseError, RequestFailedError } from './errors'

export const START_PATH = '/requests'

function shouldSkipRequest(item: ServiceRequest, seenIds: Set<string>): boolean {
  return (
    typeof item.id !== 'string' ||
    item.id.trim().length === 0 ||
    typeof item.title !== 'string' ||
    item.title.trim().length === 0 ||
    item.status !== 'open' ||
    seenIds.has(item.id)
  )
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
      throw new MalformedResponseError(path)
    }

    for (const item of response.json.items) {
      // Status must be exactly 'open'. Only open records take part in dedupe,
      // so a closed record never blocks a later open record with the same id.
      if (shouldSkipRequest(item, seenIds)) {
        continue
      }
      seenIds.add(item.id)
      result.push({ id: item.id, title: item.title })
    }

    path = response.json.next ?? null
  }

  return result
}
