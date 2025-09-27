import React from 'react';
import { useAIRouterStore } from '../../stores/aiRouterStore';

interface RecordingIndicatorProps {
  className?: string;
}

const RecordingIndicator: React.FC<RecordingIndicatorProps> = ({
  className = ''
}) => {
  const { isRecording } = useAIRouterStore();

  if (!isRecording) {
    return null;
  }

  return (
    <div className={`${className}`}>
      <div className="bg-red-500 text-white px-4 py-2 rounded-full shadow-lg animate-pulse">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-white rounded-full animate-ping"></div>
          <span className="text-sm font-medium">Listening...</span>
        </div>
      </div>
    </div>
  );
};

export default RecordingIndicator;

