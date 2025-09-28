import React, { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Loader2 } from 'lucide-react';
import { useAIRouterStore } from '../../stores/aiRouterStore';

interface NavigationToastsProps {
  className?: string;
  durationMs?: number;
}

const NavigationToasts: React.FC<NavigationToastsProps> = ({ 
  className = '', 
  durationMs = 5000 
}) => {
  const { navMessages } = useAIRouterStore();
  const [visibleMessages, setVisibleMessages] = useState<Array<{ id: string; text: string; timestamp: number }>>([]);

  // Add timestamps to messages and manage visibility
  useEffect(() => {
    const now = Date.now();
    const newMessages = navMessages.map(msg => ({
      ...msg,
      timestamp: now
    }));
    
    setVisibleMessages(prev => {
      // Merge new messages with existing ones, avoiding duplicates
      const merged = [...prev];
      newMessages.forEach(newMsg => {
        const existingIndex = merged.findIndex(m => m.id === newMsg.id);
        if (existingIndex === -1) {
          merged.push(newMsg);
        }
      });
      return merged;
    });
  }, [navMessages]);

  // Auto-dismiss messages after specified duration
  useEffect(() => {
    if (visibleMessages.length === 0) return;

    const timer = setInterval(() => {
      const now = Date.now();
      setVisibleMessages(prev => 
        prev.filter(msg => now - msg.timestamp < durationMs)
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [visibleMessages, durationMs]);

  const messages = useMemo(() => visibleMessages, [visibleMessages]);

  return (
    <div className={`fixed left-4 bottom-20 md:bottom-16 z-40 flex flex-col-reverse gap-3 ${className}`}>
      {messages.map((m) => {
        const isThinking = m.text.includes('🤔') || m.text.includes('Thinking');
        const timeLeft = durationMs - (Date.now() - m.timestamp);
        const isExpiring = timeLeft < 1000; // Last 1 second
        
        return (
          <div
            key={m.id}
            className={`max-w-[320px] shadow-lg rounded-xl border backdrop-blur p-3 flex items-start gap-2 transition-all duration-500 ${
              isThinking 
                ? 'border-blue-200 bg-blue-50/95' 
                : 'border-purple-200 bg-white/95'
            } ${
              isExpiring 
                ? 'animate-fade-out opacity-0 transform translate-x-2' 
                : 'animate-fade-in-up opacity-100'
            }`}
          >
            <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
              isThinking ? 'bg-blue-100' : 'bg-purple-100'
            }`}>
              {isThinking ? (
                <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
              ) : (
                <MessageSquare className="w-4 h-4 text-purple-600" />
              )}
            </div>
            <div className={`text-sm leading-relaxed ${
              isThinking ? 'text-blue-800' : 'text-gray-800'
            }`}>
              {m.text}
            </div>
          </div>
        );
      })}

      <style>{`
        @keyframes fadeInUp {
          0% { opacity: 0; transform: translateY(8px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeOut {
          0% { opacity: 1; transform: translateX(0); }
          100% { opacity: 0; transform: translateX(8px); }
        }
        .animate-fade-in-up { animation: fadeInUp 250ms ease-out; }
        .animate-fade-out { animation: fadeOut 500ms ease-in; }
      `}</style>
    </div>
  );
};

export default NavigationToasts;
