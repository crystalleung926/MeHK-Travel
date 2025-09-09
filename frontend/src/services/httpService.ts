import { API_CONFIG } from '../config/api'

export interface HttpConfig {
  baseURL: string
  timeout?: number
  headers?: Record<string, string>
}

export interface HttpRequestConfig {
  headers?: Record<string, string>
  timeout?: number
  signal?: AbortSignal
}

export interface HttpResponse<T = any> {
  data: T
  status: number
  statusText: string
  headers: Headers
}

export class HttpError extends Error {
  public status: number
  public statusText: string
  public data?: any

  constructor(
    status: number,
    statusText: string,
    data?: any,
    message?: string
  ) {
    super(message || `HTTP Error ${status}: ${statusText}`)
    this.name = 'HttpError'
    this.status = status
    this.statusText = statusText
    this.data = data
  }
}

export class HttpService {
  private baseURL: string
  private defaultTimeout: number
  private defaultHeaders: Record<string, string>

  constructor(config: HttpConfig) {
    this.baseURL = config.baseURL
    this.defaultTimeout = config.timeout || 10000 // 10 seconds default
    this.defaultHeaders = {
      'Content-Type': 'application/json',
      ...config.headers,
    }
  }

  private async request<T = any>(
    endpoint: string,
    options: RequestInit = {},
    config: HttpRequestConfig = {}
  ): Promise<HttpResponse<T>> {
    const url = `${this.baseURL}${endpoint}`
    const timeout = config.timeout || this.defaultTimeout

    // Create abort controller for timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeout)

    // Merge headers
    const headers = {
      ...this.defaultHeaders,
      ...config.headers,
      ...options.headers,
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: config.signal || controller.signal,
      })

      clearTimeout(timeoutId)

      // Parse response data - always try JSON first
      let data: T
      
      try {
        // Always try to parse as JSON first
        data = await response.json()
      } catch (jsonError) {
        // If JSON parsing fails, fall back to text
        console.warn('Failed to parse JSON, falling back to text:', jsonError)
        data = (await response.text()) as T
      }

      if (!response.ok) {
        throw new HttpError(
          response.status,
          response.statusText,
          data,
          `Request failed with status ${response.status}`
        )
      }

      return {
        data,
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      }
    } catch (error) {
      clearTimeout(timeoutId)
      
      if (error instanceof HttpError) {
        throw error
      }
      
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new HttpError(408, 'Request Timeout', undefined, 'Request timed out')
        }
        throw new HttpError(0, 'Network Error', undefined, error.message)
      }
      
      throw new HttpError(0, 'Unknown Error', undefined, 'An unknown error occurred')
    }
  }

  async get<T = any>(
    endpoint: string,
    config: HttpRequestConfig = {}
  ): Promise<HttpResponse<T>> {
    return this.request<T>(endpoint, { method: 'GET' }, config)
  }

  async post<T = any>(
    endpoint: string,
    data?: any,
    config: HttpRequestConfig = {}
  ): Promise<HttpResponse<T>> {
    return this.request<T>(
      endpoint,
      {
        method: 'POST',
        body: data ? JSON.stringify(data) : undefined,
      },
      config
    )
  }

  async put<T = any>(
    endpoint: string,
    data?: any,
    config: HttpRequestConfig = {}
  ): Promise<HttpResponse<T>> {
    return this.request<T>(
      endpoint,
      {
        method: 'PUT',
        body: data ? JSON.stringify(data) : undefined,
      },
      config
    )
  }

  async patch<T = any>(
    endpoint: string,
    data?: any,
    config: HttpRequestConfig = {}
  ): Promise<HttpResponse<T>> {
    return this.request<T>(
      endpoint,
      {
        method: 'PATCH',
        body: data ? JSON.stringify(data) : undefined,
      },
      config
    )
  }

  async delete<T = any>(
    endpoint: string,
    config: HttpRequestConfig = {}
  ): Promise<HttpResponse<T>> {
    return this.request<T>(endpoint, { method: 'DELETE' }, config)
  }

  // Utility method to set default headers
  setDefaultHeader(key: string, value: string): void {
    this.defaultHeaders[key] = value
  }

  // Utility method to remove default header
  removeDefaultHeader(key: string): void {
    delete this.defaultHeaders[key]
  }

  // Utility method to update base URL
  setBaseURL(baseURL: string): void {
    this.baseURL = baseURL
  }

  // Utility method to get current base URL
  getBaseURL(): string {
    return this.baseURL
  }
}

// Create a default instance
export const httpService = new HttpService({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: API_CONFIG.HEADERS,
})
