export const API_CONFIG = {
  BASE_URL: 'http://localhost:5001', // Backend API URL
  TIMEOUT: 10000, // 10 seconds
  ENDPOINTS: {
    PLACE: '/api/v1/place',
    SEARCH: '/api/v1/search',
  },
  HEADERS: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
} as const

export const getApiUrl = (endpoint: string): string => {
  return `${API_CONFIG.BASE_URL}${endpoint}`
}
