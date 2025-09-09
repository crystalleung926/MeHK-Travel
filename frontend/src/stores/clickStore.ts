import { create } from 'zustand'
import { placeRepository } from '../repositories/placeRepository'

interface ClickState {
  // Click state
  clickedIndex: number
  incrementClick: () => void
  resetClick: () => void
  
  // API state
  isLoading: boolean
  message: string
  error: string
  
  // Actions
  handleClick: () => Promise<void>
  clearMessage: () => void
  clearError: () => void
}

export const useClickStore = create<ClickState>((set, get) => ({
  // Initial state
  clickedIndex: 0,
  isLoading: false,
  message: '',
  error: '',
  
  // Click actions
  incrementClick: () => set((state) => ({ clickedIndex: state.clickedIndex + 1 })),
  resetClick: () => set({ clickedIndex: 0 }),
  
  // API actions
  handleClick: async () => {
    const { incrementClick } = get()
    
    // Increment click count
    incrementClick()
    
    // Set loading state
    set({ isLoading: true, error: '' })
    
    try {
      // Call the backend API
      const data = await placeRepository.getPlace()
      set({ message: data, error: '' })
    } catch (err: any) {
      set({ error: err.message || 'Failed to fetch place data', message: '' })
    } finally {
      set({ isLoading: false })
    }
  },
  
  // Utility actions
  clearMessage: () => set({ message: '' }),
  clearError: () => set({ error: '' }),
}))
