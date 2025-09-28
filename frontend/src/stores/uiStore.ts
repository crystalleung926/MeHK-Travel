import { create } from 'zustand';

interface UIState {
  // Mobile detection
  isMobile: boolean;
  
  // Chat UI state
  isChatOpen: boolean;
  isChatMinimized: boolean;
  
  // Bottom sheet for mobile
  isBottomSheetOpen: boolean;
  
  // Event modal
  isEventModalOpen: boolean;
  
  // Actions
  setMobile: (isMobile: boolean) => void;
  toggleChat: () => void;
  toggleChatMinimize: () => void;
  setChatMinimized: (minimized: boolean) => void;
  toggleBottomSheet: () => void;
  setEventModalOpen: (open: boolean) => void;
  
  // Mobile detection
  initializeMobileDetection: () => () => void; // Returns cleanup function
  
  // Cleanup
  cleanup: () => void;
}

export const useUIStore = create<UIState>((set, get) => ({
  // Initial state
  isMobile: false,
  isChatOpen: false,
  isChatMinimized: false, // Desktop chat starts visible
  isBottomSheetOpen: false, // Mobile bottom sheet starts closed
  isEventModalOpen: false,
  
  // Actions
  setMobile: (isMobile: boolean) => {
    set({ 
      isMobile,
      isChatMinimized: isMobile // Desktop: chat visible, Mobile: chat hidden
    });
  },
  
  toggleChat: () => {
    set((state) => ({ 
      isChatOpen: !state.isChatOpen,
      isChatMinimized: false // Reset minimized state when opening
    }));
  },
  
  toggleChatMinimize: () => {
    console.log('🔄 toggleChatMinimize function called');
    set((state) => {
      const newMinimized = !state.isChatMinimized;
      console.log('📱 Chat minimized state changed to:', newMinimized);
      return { isChatMinimized: newMinimized };
    });
  },
  
  setChatMinimized: (minimized: boolean) => {
    set({ isChatMinimized: minimized });
  },
  
  toggleBottomSheet: () => {
    set((state) => ({ isBottomSheetOpen: !state.isBottomSheetOpen }));
  },
  
  setEventModalOpen: (open: boolean) => {
    set({ isEventModalOpen: open });
  },
  
  // Mobile detection
  initializeMobileDetection: () => {
    const checkMobile = () => {
      const isMobile = window.innerWidth < 768;
      get().setMobile(isMobile);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    // Return cleanup function
    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  },
  
  cleanup: () => {
    // Cleanup any resources if needed
    set({
      isChatOpen: false,
      isChatMinimized: false,
      isBottomSheetOpen: false,
      isEventModalOpen: false
    });
  },
}));
