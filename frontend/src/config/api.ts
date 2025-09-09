export const API_CONFIG = {
  BASE_URL: '', // Use relative URLs to go through Nginx proxy
  TIMEOUT: 10000, // 10 seconds
  ENDPOINTS: {
    PLACE: '/api/v1/place',
    
  },
  HEADERS: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
} as const

export const getApiUrl = (endpoint: string): string => {
  return `${API_CONFIG.BASE_URL}${endpoint}`
}
