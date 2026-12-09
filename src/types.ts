export type RequestStatus = 'open' | 'closed'

export interface ServiceRequest {
  id: string
  title: string
  status: RequestStatus
}

export interface Page {
  items: ServiceRequest[]
  next: string | null
}

export interface ApiResponse {
  status: number
  json: Page | null
}

export type Fetcher = (path: string) => ApiResponse | Promise<ApiResponse>

export interface OpenRequest {
  id: string
  title: string
}
