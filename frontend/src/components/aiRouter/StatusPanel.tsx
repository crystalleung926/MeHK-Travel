import React from 'react';
import { useAIRouterStore } from '../../stores/aiRouterStore';

interface StatusPanelProps {
  className?: string;
}

const StatusPanel: React.FC<StatusPanelProps> = ({
  className = ''
}) => {
  const {
    transcript,
    isProcessing,
    aiResponse
  } = useAIRouterStore();

  return (
    <div className={`${className} bg-white rounded-lg shadow-lg p-4 max-w-md`}>
      {/* Transcript */}
      {transcript && (
        <div className="mb-3">
          <div className="text-xs font-medium text-gray-500 mb-1">You said:</div>
          <div className="text-sm text-gray-800 bg-gray-50 p-2 rounded">{transcript}</div>
        </div>
      )}
      
      {/* Processing indicator */}
      {isProcessing && (
        <div className="flex items-center space-x-2 text-blue-600 mb-2">
          <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm">Processing your request...</span>
        </div>
      )}
      
      {/* AI Response */}
      {aiResponse && (
        <div>
          <div className="text-xs font-medium text-gray-500 mb-1">AI Router:</div>
          <div className="text-sm text-gray-800 bg-blue-50 p-3 rounded-lg max-h-32 overflow-y-auto">
            {aiResponse}
          </div>
        </div>
      )}
    </div>
  );
};

export default StatusPanel;
