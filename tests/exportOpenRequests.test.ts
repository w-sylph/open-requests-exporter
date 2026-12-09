import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { exportOpenRequests } from '../src/exportOpenRequests'
import { mockApi, mockApiWithFailure } from '../src/mockApi'
import { RequestFailedError } from '../src/errors'
import { fetchOpenRequests } from '../src/requests'
import { escapeField, toCsv } from '../src/csv'
import type { Fetcher, Page } from '../src/types'

let dir: string
let outputPath: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'open-requests-'))
  outputPath = join(dir, 'open_requests.csv')
})

afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

describe('check 1: expected CSV', () => {
  it('exports open requests, deduplicated, in first-seen order', async () => {
    const count = await exportOpenRequests(mockApi, outputPath)
    const csv = await readFile(outputPath, 'utf8')

    expect(count).toBe(2)
    expect(csv).toBe('id,title\nR1,Check meter\nR3,"Review pump, then log"\n')
  })
})

describe('check 2: page 2 returns HTTP 503', () => {
  it('throws with the failing path and status', async () => {
    const fetcher = mockApiWithFailure('/requests?page=2', 503)

    await expect(fetchOpenRequests(fetcher)).rejects.toMatchObject({
      name: 'RequestFailedError',
      path: '/requests?page=2',
      status: 503
    })
  })

  it('leaves an existing CSV untouched', async () => {
    await writeFile(outputPath, 'id,title\nOLD,Old row\n', 'utf8')
    const fetcher = mockApiWithFailure('/requests?page=2', 503)

    await expect(exportOpenRequests(fetcher, outputPath)).rejects.toBeInstanceOf(
      RequestFailedError
    )
    expect(await readFile(outputPath, 'utf8')).toBe('id,title\nOLD,Old row\n')
  })

  it('does not create a CSV when none existed', async () => {
    const fetcher = mockApiWithFailure('/requests?page=2', 503)

    await expect(exportOpenRequests(fetcher, outputPath)).rejects.toThrow()
    await expect(readFile(outputPath, 'utf8')).rejects.toThrow()
  })
})

describe('malformed responses', () => {
  it('throws a dedicated error with the path when items are missing', async () => {
    const fetcher: Fetcher = () => ({
      status: 200,
      json: { items: null, next: null } as unknown as Page
    })

    await expect(fetchOpenRequests(fetcher)).rejects.toMatchObject({
      name: 'MalformedResponseError',
      path: '/requests'
    })
  })
})

describe('filtering and deduplication', () => {
  const single = (items: unknown[]): Fetcher =>
    () => ({ status: 200, json: { items, next: null } as unknown as Page })

  it('keeps only status exactly open', async () => {
    const rows = await fetchOpenRequests(
      single([
        { id: 'A', title: 'a', status: 'open' },
        { id: 'B', title: 'b', status: 'Open' },
        { id: 'C', title: 'c', status: 'open ' },
        { id: 'D', title: 'd', status: 'closed' }
      ])
    )
    expect(rows).toEqual([{ id: 'A', title: 'a' }])
  })

  it('skips requests with invalid or null ids and titles', async () => {
    const rows = await fetchOpenRequests(
      single([
        { id: 'A', title: 'valid', status: 'open' },
        { id: 42, title: 'numeric id', status: 'open' },
        { id: 'B', title: 42, status: 'open' },
        { id: null, title: 'null id', status: 'open' },
        { id: 'C', title: null, status: 'open' },
        { title: 'missing id', status: 'open' },
        { id: 'D', status: 'open' }
      ])
    )

    expect(rows).toEqual([{ id: 'A', title: 'valid' }])
  })

  it('keeps the first open occurrence of an id', async () => {
    const rows = await fetchOpenRequests(mockApi)
    expect(rows).toContainEqual({ id: 'R1', title: 'Check meter' })
    expect(rows).not.toContainEqual({ id: 'R1', title: 'Updated title' })
  })

  it('does not let a closed record block a later open one with the same id', async () => {
    const rows = await fetchOpenRequests(
      single([
        { id: 'X', title: 'closed first', status: 'closed' },
        { id: 'X', title: 'open later', status: 'open' }
      ])
    )
    expect(rows).toEqual([{ id: 'X', title: 'open later' }])
  })

  it('stops on a pagination loop', async () => {
    const looping: Fetcher = () => ({ status: 200, json: { items: [], next: '/requests' } })
    await expect(fetchOpenRequests(looping)).rejects.toThrow('Pagination loop')
  })
})

describe('csv', () => {
  it('escapes commas, quotes and newlines', () => {
    expect(escapeField('plain')).toBe('plain')
    expect(escapeField('a,b')).toBe('"a,b"')
    expect(escapeField('say "hi"')).toBe('"say ""hi"""')
    expect(escapeField('line1\nline2')).toBe('"line1\nline2"')
  })

  it('writes only the header for no rows', () => {
    expect(toCsv([])).toBe('id,title\n')
  })
})
