import { httpService } from './httpService';

export interface WebSearchResult {
  title: string;
  description: string;
  url: string;
  image?: string;
  source: string;
  publishedDate?: string;
  category?: string;
}

export interface WebSearchResponse {
  results: WebSearchResult[];
  totalResults: number;
  searchTime: number;
  suggestions?: string[];
}

export interface WebSearchParams {
  query: string;
  category?: string;
  location?: string;
  language?: string;
  maxResults?: number;
}

class WebSearchService {
  private readonly baseEndpoint = '/api/v1/search';

  /**
   * Perform web search using custom search engine
   */
  async search(params: WebSearchParams): Promise<WebSearchResponse> {
    try {
      console.log('Making search request to:', `${this.baseEndpoint}/web`);
      console.log('Search params:', params);
      console.log('Full URL:', `${httpService.getBaseURL()}${this.baseEndpoint}/web`);
      
      const response = await httpService.post<WebSearchResponse>(
        `${this.baseEndpoint}/web`,
        {
          query: params.query,
          category: params.category || 'general',
          location: params.location || 'Hong Kong',
          language: params.language || 'zh-CN',
          maxResults: params.maxResults || 10
        }
      );

      console.log('Search response received:', response);
      return response.data;
    } catch (error) {
      console.error('Web search failed:', error);
      console.error('Error details:', error);
      // Don't fall back to mock data - let the error propagate so we can see what's wrong
      throw error;
    }
  }

  /**
   * Search for images related to the query
   */
  async searchImages(params: WebSearchParams): Promise<WebSearchResponse> {
    try {
      const response = await httpService.post<WebSearchResponse>(
        `${this.baseEndpoint}/images`,
        {
          query: params.query,
          location: params.location || 'Hong Kong',
          language: params.language || 'zh-CN',
          maxResults: params.maxResults || 20
        }
      );

      return response.data;
    } catch (error) {
      console.error('Image search failed:', error);
      throw error;
    }
  }

  /**
   * Get search suggestions based on partial query
   */
  async getSuggestions(query: string): Promise<string[]> {
    try {
      const response = await httpService.get<string[]>(
        `${this.baseEndpoint}/suggestions?q=${encodeURIComponent(query)}`
      );

      return response.data;
    } catch (error) {
      console.error('Search suggestions failed:', error);
      throw error;
    }
  }

  /**
   * Search for local Hong Kong attractions and activities
   */
  async searchLocalAttractions(params: WebSearchParams): Promise<WebSearchResponse> {
    try {
      const response = await httpService.post<WebSearchResponse>(
        `${this.baseEndpoint}/local`,
        {
          query: params.query,
          location: 'Hong Kong',
          category: params.category || 'attractions',
          language: 'zh-CN',
          maxResults: params.maxResults || 15
        }
      );

      return response.data;
    } catch (error) {
      console.error('Local attractions search failed:', error);
      throw error;
    }
  }




}

// Export singleton instance
export const webSearchService = new WebSearchService();
