import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, X, MessageSquare, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAIRouterStore } from '../../stores/aiRouterStore';
import RecommendationCards from './RecommendationCards';
import PlaceCards from './PlaceCards';
import RouteCards from './RouteCards';
import LocationRequestCard from './LocationRequestCard.tsx';

interface MessageDrawerProps {
  className?: string;
  defaultOpen?: boolean;
}

const MessageDrawer: React.FC<MessageDrawerProps> = ({
  className = '',
  defaultOpen = true
}) => {
  const { t } = useTranslation();
  const {
    transcript,
    isProcessing,
    aiResponse,
    isRecording,
    suggestedPlaces,
    suggestedRoutes,
    currentLocation,
   
  } = useAIRouterStore();

  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  
  // Detect mobile screen size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768); // md breakpoint
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  
  // Check if there's any content to show
  const hasContent = transcript || aiResponse || isProcessing || 
    (suggestedPlaces && suggestedPlaces.length > 0) || 
    (suggestedRoutes && suggestedRoutes.length > 0);
  
  // If no content, show quick help cards
  const showQuickHelp = !hasContent && !isRecording;

  const toggleDrawer = () => {
    if (isMinimized) {
      setIsMinimized(false);
      setIsOpen(true);
    
    } else {
      const newOpenState = !isOpen;
      setIsOpen(newOpenState);
    
    }
  };

  const minimizeDrawer = () => {
    setIsMinimized(true);
    setIsOpen(false);
   
  };

  // Mobile Bottom Sheet
  if (isMobile) {
    return (
      <>
        {/* Backdrop */}
        {isOpen && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={() => setIsOpen(false)}
          />
        )}
        
        {/* Bottom Sheet */}
        <div className={`fixed bottom-20 left-0 right-0 z-50 transition-transform duration-300 ${
          isOpen ? 'translate-y-0' : 'translate-y-full'
        }`}>
          <div className="bg-white rounded-t-2xl shadow-2xl h-[calc(100vh-120px)] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex justify-between items-center px-4 py-3 border-b border-gray-200 flex-shrink-0">
              <h2 className="text-lg font-semibold text-gray-800">{t('aiRouter.title')}</h2>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <ChevronDown className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            {/* Content - Scrollable */}
            <div className="flex-1 overflow-y-auto p-4">
              {showQuickHelp ? (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-800 text-center">
                    {t('aiRouter.howCanIHelp')}
                  </h3>
                  <RecommendationCards />
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Transcript */}
                  {transcript && (
                    <div>
                      <div className="text-xs font-medium text-gray-500 mb-1">You said:</div>
                      <div className="text-sm text-gray-800 bg-gray-50 p-3 rounded-lg">
                        {transcript}
                      </div>
                    </div>
                  )}
                  
                  {/* Processing indicator */}
                  {isProcessing && (
                    <div className="flex items-center space-x-2 text-pink-600">
                      <div className="w-4 h-4 border-2 border-pink-600 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-sm">Processing your request...</span>
                    </div>
                  )}
                  
                  {/* AI Response */}
                  {aiResponse && (
                    <div>
                      <div className="text-xs font-medium text-gray-500 mb-1">AI Router:</div>
                      <div className="text-sm text-gray-800 bg-gradient-to-r from-pink-50 to-purple-50 p-3 rounded-lg break-words overflow-wrap-anywhere">
                        {aiResponse}
                      </div>
                    </div>
                  )}

                  {/* Location Request Card */}
                  {!currentLocation && (
                    <LocationRequestCard />
                  )}

                  {/* Place Cards */}
                  <PlaceCards places={suggestedPlaces || []} />
                  
                  {/* Route Cards */}
                  <RouteCards routes={suggestedRoutes || []} />
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-gray-200 bg-gradient-to-r from-pink-50 to-purple-50 flex-shrink-0">
              <div className="text-xs text-gray-500 text-center">
                {t('aiRouter.voicePrompt')}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  // Desktop Drawer
  return (
    <div className={`${className} fixed left-0 top-16 h-[calc(100%-4rem)] z-20 flex`}>
      {/* Left Side Button - Only visible when drawer is closed */}
      {!isOpen && (
        <div className="flex flex-col justify-center">
          <button
            onClick={toggleDrawer}
            className="bg-gradient-to-r from-pink-500 to-purple-500 rounded-r-xl px-4 py-8 shadow-xl hover:from-pink-600 hover:to-purple-600 transition-all duration-300 transform hover:scale-105"
          >
            <div className="flex flex-col items-center space-y-2">
              <MessageSquare className="w-6 h-6 text-white" />
              
            </div>
          </button>
        </div>
      )}

      {/* Drawer Content - Full Height */}
      {isOpen && (
        <div className="bg-white border-r border-t border-b border-gray-200 shadow-2xl w-80 h-full overflow-hidden">
          <div className="h-full flex flex-col">
            {/* Header with Right Side Close Button */}
            <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-gradient-to-r from-pink-50 to-purple-50">
              <h2 className="text-lg font-semibold text-gray-800">{t('aiRouter.title')}</h2>
              <button
                onClick={minimizeDrawer}
                className="bg-gradient-to-r from-pink-500 to-purple-500 p-2 hover:from-pink-600 hover:to-purple-600 rounded-full transition-all duration-300 transform hover:scale-110 shadow-lg"
              >
                <ChevronLeft className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Content - Scrollable */}
            <div className="flex-1 overflow-y-auto p-4">
              {showQuickHelp ? (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-800 text-center">
                    {t('aiRouter.howCanIHelp')}
                  </h3>
                  <RecommendationCards />
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Transcript */}
                  {transcript && (
                    <div>
                      <div className="text-xs font-medium text-gray-500 mb-1">You said:</div>
                      <div className="text-sm text-gray-800 bg-gray-50 p-3 rounded-lg">
                        {transcript}
                      </div>
                    </div>
                  )}
                  
                  {/* Processing indicator */}
                  {isProcessing && (
                    <div className="flex items-center space-x-2 text-pink-600">
                      <div className="w-4 h-4 border-2 border-pink-600 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-sm">Processing your request...</span>
                    </div>
                  )}
                  
                  {/* AI Response */}
                  {aiResponse && (
                    <div>
                      <div className="text-xs font-medium text-gray-500 mb-1">AI Router:</div>
                      <div className="text-sm text-gray-800 bg-gradient-to-r from-pink-50 to-purple-50 p-3 rounded-lg break-words overflow-wrap-anywhere">
                        {aiResponse}
                      </div>
                    </div>
                  )}

                  {/* Location Request Card */}
                  {!currentLocation && (
                    <LocationRequestCard />
                  )}

                  {/* Place Cards */}
                  <PlaceCards places={suggestedPlaces || []} />
                  
                  {/* Route Cards */}
                  <RouteCards routes={suggestedRoutes || []} />
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-200 bg-gradient-to-r from-pink-50 to-purple-50">
              <div className="text-xs text-gray-500 text-center">
                {t('aiRouter.voicePrompt')}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MessageDrawer;
