import { rename, rm, writeFile } from 'node:fs/promises'
import { toCsv } from './csv'
import { fetchOpenRequests } from './requests'
import type { Fetcher } from './types'

async function writeFileAtomic(filePath: string, content: string): Promise<void> {
  const tempPath = `${filePath}.tmp-${process.pid}`
  try {
    await writeFile(tempPath, content, 'utf8')
    await rename(tempPath, filePath)
  } catch (error) {
    await rm(tempPath, { force: true })
    throw error
  }
}

// Fetches every page first and only writes once all pages succeeded,
// so a failure never touches an existing CSV.
export async function exportOpenRequests(
  fetcher: Fetcher,
  outputPath: string
): Promise<number> {
  const rows = await fetchOpenRequests(fetcher)
  await writeFileAtomic(outputPath, toCsv(rows))
  return rows.length
}
