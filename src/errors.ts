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

export class MalformedResponseError extends Error {
  readonly path: string

  constructor(path: string) {
    super(`Malformed response body for ${path}`)
    this.name = 'MalformedResponseError'
    this.path = path
  }
}
