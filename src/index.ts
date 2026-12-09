import { exportOpenRequests } from './exportOpenRequests'
import { mockApi, mockApiWithFailure } from './mockApi'
import { RequestFailedError } from './requests'

const OUTPUT_PATH = 'open_requests.csv'

async function main(): Promise<void> {
  const simulateFailure = process.argv.includes('--fail-page2')
  const fetcher = simulateFailure ? mockApiWithFailure('/requests?page=2') : mockApi

  try {
    const count = await exportOpenRequests(fetcher, OUTPUT_PATH)
    console.log(`Wrote ${count} open requests to ${OUTPUT_PATH}`)
  } catch (error) {
    if (error instanceof RequestFailedError) {
      console.error(`${error.message} (path: ${error.path}, status: ${error.status})`)
    } else {
      console.error(error instanceof Error ? error.message : String(error))
    }
    process.exitCode = 1
  }
}

void main()
