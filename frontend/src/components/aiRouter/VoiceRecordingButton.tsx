import React from 'react';
import { Mic, MicOff } from 'lucide-react';
import { useAIRouterStore } from '../../stores/aiRouterStore';
import { usePermissionsStore } from '../../stores/permissionsStore';
import { checkPermissionStatus } from '../../utils/permissionUtils';

interface VoiceRecordingButtonProps {
  className?: string;
}

const VoiceRecordingButton: React.FC<VoiceRecordingButtonProps> = ({
  className = ''
}) => {
  const {
    isRecording,
    isProcessing,
    isVoiceSupported,
    voiceError,
    isSpeaking,
    startRecording,
    stopRecording
  } = useAIRouterStore();
  const { openDialog } = usePermissionsStore();

  const handleClick = async () => {
    if (isRecording) {
      stopRecording();
      return;
    }
    // Check mic permission before starting
    const status = await checkPermissionStatus('microphone');
    if (status.state === 'denied') {
      openDialog('microphone', { pending: 'start_voice', title: 'Microphone permission is required' });
      return;
    }
    if (status.state === 'prompt' || status.state === 'unsupported') {
      openDialog('microphone', { pending: 'start_voice', title: 'Enable microphone for voice commands' });
      return;
    }
    startRecording();
  };

  if (!isVoiceSupported) {
    return (
      <div className={`${className} flex flex-col items-center`}>
        <button
          disabled
          className="w-20 h-20 rounded-full bg-gray-400 cursor-not-allowed shadow-2xl flex items-center justify-center border-4 border-white"
        >
          <MicOff className="w-10 h-10 text-white" />
        </button>
        <p className="text-sm text-red-600 mt-3 text-center max-w-xs font-medium">
          Voice not supported in this browser
        </p>
      </div>
    );
  }

  return (
    <div className={`${className} relative flex flex-col items-center`}>
      {/* Animated Wave Rings - Only show when AI is speaking */}
      {isSpeaking && (
        <>
          <div className="absolute w-20 h-20 rounded-full border-2 border-blue-400 animate-ping opacity-75"></div>
          <div className="absolute w-24 h-24 rounded-full border-2 border-blue-300 animate-ping opacity-50" style={{ animationDelay: '0.2s' }}></div>
          <div className="absolute w-28 h-28 rounded-full border-2 border-blue-200 animate-ping opacity-25" style={{ animationDelay: '0.4s' }}></div>
          <div className="absolute w-32 h-32 rounded-full border-2 border-blue-100 animate-ping opacity-10" style={{ animationDelay: '0.6s' }}></div>
        </>
      )}
      
      {/* Main Recording Button */}
      <button
        onClick={handleClick}
        disabled={isProcessing || isSpeaking}
        className={`w-20 h-20 rounded-full shadow-2xl transition-all duration-300 flex items-center justify-center border-4 border-white relative z-10 ${
          isRecording 
            ? 'bg-red-500 hover:bg-red-600 scale-110 shadow-red-500/50' 
            : isSpeaking
            ? 'bg-purple-500 shadow-purple-500/50'
            : 'bg-blue-500 hover:bg-blue-600 shadow-blue-500/50'
        } ${(isProcessing || isSpeaking) ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'}`}
      >
        {isRecording ? (
          <MicOff className="w-10 h-10 text-white" />
        ) : isSpeaking ? (
          <div className="w-10 h-10 flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-white rounded-full animate-pulse"></div>
          </div>
        ) : (
          <Mic className="w-10 h-10 text-white" />
        )}
      </button>
      
      {/* Recording indicator */}
      {isRecording && (
        <div className="absolute -top-3 -right-3 w-8 h-8 bg-red-500 rounded-full animate-pulse border-2 border-white">
          <div className="w-full h-full bg-red-400 rounded-full animate-ping"></div>
        </div>
      )}
      
      {/* Error message */}
      {voiceError && (
        <div className="absolute top-full mt-3 left-1/2 transform -translate-x-1/2 bg-red-100 text-red-800 text-sm px-4 py-2 rounded-lg shadow-lg max-w-xs text-center font-medium">
          {voiceError}
        </div>
      )}
      
      {/* Help text */}
      <p className="text-white text-sm font-medium mt-3 text-center bg-black/50 px-3 py-1 rounded-full">
        {isRecording ? 'Tap to stop' : isSpeaking ? 'AI is speaking...' : 'Tap to speak'}
      </p>
    </div>
  );
};

export default VoiceRecordingButton;
