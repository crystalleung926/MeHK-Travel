import { create } from 'zustand';
import { webSearchService } from '../services/webSearchService';
import type { WebSearchResult, WebSearchResponse } from '../services/webSearchService';

interface ExplorationState {
  // Search state
  searchQuery: string;
  searchResults: WebSearchResult[];
  isSearching: boolean;
  searchSuggestions: string[];
  
  // UI state
  isLoaded: boolean;
  heroAnimation: boolean;
  
  // Actions
  setSearchQuery: (query: string) => void;
  setIsLoaded: (loaded: boolean) => void;
  setHeroAnimation: (animated: boolean) => void;
  
  // Search actions
  handleSearch: (query: string) => Promise<void>;
  handleSearchInputChange: (value: string) => Promise<void>;
  clearSearchResults: () => void;
  
  // Animation actions
  initializeAnimations: () => void;
}

export const useExplorationStore = create<ExplorationState>((set) => ({
  // Initial state
  searchQuery: '',
  searchResults: [],
  isSearching: false,
  searchSuggestions: [],
  isLoaded: false,
  heroAnimation: false,

  // Basic setters
  setSearchQuery: (query: string) => set({ searchQuery: query }),
  setIsLoaded: (loaded: boolean) => set({ isLoaded: loaded }),
  setHeroAnimation: (animated: boolean) => set({ heroAnimation: animated }),

  // Search actions
  handleSearch: async (query: string) => {
    if (!query.trim()) return;
    
    console.log('Starting search for:', query);
    set({ isSearching: true });
    
    try {
      const response: WebSearchResponse = await webSearchService.search({
        query,
        location: 'Hong Kong',
        language: 'zh-TW',
        maxResults: 12
      });
      
      console.log('Search response:', response);
      set({ searchResults: response.results });
    } catch (error) {
      console.error('Search failed:', error);
      console.error('Full error object:', error);
      set({ searchResults: [] });
    } finally {
      set({ isSearching: false });
    }
  },

  handleSearchInputChange: async (value: string) => {
    set({ searchQuery: value });
    
    if (value.length > 2) {
      try {
        const suggestions = await webSearchService.getSuggestions(value);
        set({ searchSuggestions: suggestions });
      } catch (error) {
        console.error('Suggestions failed:', error);
        set({ searchSuggestions: [] });
      }
    } else {
      set({ searchSuggestions: [] });
    }
  },

  clearSearchResults: () => set({ searchResults: [] }),

  // Animation actions
  initializeAnimations: () => {
    set({ isLoaded: true });
    setTimeout(() => {
      set({ heroAnimation: true });
    }, 300);
  },
}));

// Individual selectors to avoid object recreation
export const useSearchQuery = () => useExplorationStore((state) => state.searchQuery);
export const useSearchResults = () => useExplorationStore((state) => state.searchResults);
export const useIsSearching = () => useExplorationStore((state) => state.isSearching);
export const useSearchSuggestions = () => useExplorationStore((state) => state.searchSuggestions);

export const useIsLoaded = () => useExplorationStore((state) => state.isLoaded);
export const useHeroAnimation = () => useExplorationStore((state) => state.heroAnimation);

export const useHandleSearch = () => useExplorationStore((state) => state.handleSearch);
export const useHandleSearchInputChange = () => useExplorationStore((state) => state.handleSearchInputChange);
export const useClearSearchResults = () => useExplorationStore((state) => state.clearSearchResults);

export const useSetSearchQuery = () => useExplorationStore((state) => state.setSearchQuery);
export const useSetIsLoaded = () => useExplorationStore((state) => state.setIsLoaded);
export const useSetHeroAnimation = () => useExplorationStore((state) => state.setHeroAnimation);
export const useInitializeAnimations = () => useExplorationStore((state) => state.initializeAnimations);
