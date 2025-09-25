import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle } from 'lucide-react';

interface DraggableChatButtonProps {
  onClick: () => void;
  className?: string;
}

const DraggableChatButton: React.FC<DraggableChatButtonProps> = ({
  onClick,
  className = ""
}) => {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const isDraggingRef = useRef(false);

  // Initialize position on mount
  useEffect(() => {
    const updatePosition = () => {
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      
      // Position higher up to overlay on navigation bar
      // For mobile, position it above the navigation bar
      const initialX = viewportWidth - 80; // 80px from right edge
      const initialY = viewportHeight - 140; // 140px from bottom (above nav bar)
      
      setPosition({ x: initialX, y: initialY });
    };

    updatePosition();
    // Show button with animation after a short delay
    setTimeout(() => setIsVisible(true), 100);
    
    window.addEventListener('resize', updatePosition);
    
    return () => window.removeEventListener('resize', updatePosition);
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
    }
    
    setIsDragging(true);
    isDraggingRef.current = true;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top
      });
    }
    
    setIsDragging(true);
    isDraggingRef.current = true;
  };

  const handleMove = (clientX: number, clientY: number) => {
    if (!isDraggingRef.current) return;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const buttonSize = 56; // 14 * 4 (p-4) + icon size

    // Calculate new position
    let newX = clientX - dragOffset.x;
    let newY = clientY - dragOffset.y;

    // Constrain to viewport bounds
    newX = Math.max(0, Math.min(newX, viewportWidth - buttonSize));
    newY = Math.max(0, Math.min(newY, viewportHeight - buttonSize));

    setPosition({ x: newX, y: newY });
  };

  const handleEnd = () => {
    if (!isDraggingRef.current) return;
    
    setIsDragging(false);
    isDraggingRef.current = false;
  };

  // Global mouse/touch event handlers
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      handleMove(e.clientX, e.clientY);
    };

    const handleGlobalMouseUp = () => {
      handleEnd();
    };

    const handleGlobalTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const handleGlobalTouchEnd = () => {
      handleEnd();
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleGlobalMouseMove);
      document.addEventListener('mouseup', handleGlobalMouseUp);
      document.addEventListener('touchmove', handleGlobalTouchMove, { passive: false });
      document.addEventListener('touchend', handleGlobalTouchEnd);
      
      return () => {
        document.removeEventListener('mousemove', handleGlobalMouseMove);
        document.removeEventListener('mouseup', handleGlobalMouseUp);
        document.removeEventListener('touchmove', handleGlobalTouchMove);
        document.removeEventListener('touchend', handleGlobalTouchEnd);
      };
    }
  }, [isDragging, dragOffset]);

  const handleClick = () => {
    // Only trigger onClick if it wasn't a drag
    if (!isDraggingRef.current) {
      onClick();
    }
  };

  return (
    <button
      ref={buttonRef}
      onClick={handleClick}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      className={`fixed p-4 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-full shadow-lg hover:from-pink-600 hover:to-purple-700 transition-all duration-200 z-40 select-none ${
        isDragging ? 'cursor-grabbing scale-110 shadow-2xl ring-4 ring-pink-200 ring-opacity-50' : 'cursor-grab hover:scale-105'
      } ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'} ${className}`}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: isDragging ? 'scale(1.1)' : 'scale(1)',
      }}
    >
      <MessageCircle className="w-6 h-6" />
    </button>
  );
};

export default DraggableChatButton;
