import { httpService, HttpService } from '../services/httpService'
import { API_CONFIG } from '../config/api'

// Simple response interface for the current backend
interface SimpleResponse {
  message: string
}

class PlaceRepository {
  private httpService: HttpService

  constructor(httpClient: HttpService = httpService) {
    this.httpService = httpClient
  }

  async getPlace(): Promise<string> {
    try {
      const response = await this.httpService.get<SimpleResponse>(API_CONFIG.ENDPOINTS.PLACE)
      console.log('🔍 Repository: response.data:', response.data)
      console.log('🔍 Repository: message:', response.data.message)
      return response.data.message
    } catch (error) {
      console.error('Error fetching place data:', error)
      throw error
    }
  }

}

export const placeRepository = new PlaceRepository()
