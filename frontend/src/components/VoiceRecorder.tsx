import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Play, Pause, Square, Upload } from 'lucide-react';

interface VoiceRecorderProps {
  onVoiceProcessed: (result: any) => void;
  onError: (error: string) => void;
  language?: string;
  userId?: string;
  sessionId?: string;
}

interface VoiceState {
  isRecording: boolean;
  isPlaying: boolean;
  isProcessing: boolean;
  audioBlob: Blob | null;
  audioUrl: string | null;
  duration: number;
}

const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
  onVoiceProcessed,
  onError,
  language = 'auto',
  userId = 'user123',
  sessionId = 'session456'
}) => {
  const [voiceState, setVoiceState] = useState<VoiceState>({
    isRecording: false,
    isPlaying: false,
    isProcessing: false,
    audioBlob: null,
    audioUrl: null,
    duration: 0
  });

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        } 
      });
      
      streamRef.current = stream;
      
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);
        
        setVoiceState(prev => ({
          ...prev,
          audioBlob,
          audioUrl,
          isRecording: false
        }));
      };

      mediaRecorder.start(100); // Collect data every 100ms
      
      setVoiceState(prev => ({
        ...prev,
        isRecording: true,
        duration: 0
      }));

      // Start timer
      timerRef.current = setInterval(() => {
        setVoiceState(prev => ({
          ...prev,
          duration: prev.duration + 0.1
        }));
      }, 100);

    } catch (error) {
      console.error('Error starting recording:', error);
      onError('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && voiceState.isRecording) {
      mediaRecorderRef.current.stop();
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    }
  };

  const playRecording = () => {
    if (voiceState.audioUrl && audioRef.current) {
      audioRef.current.play();
      setVoiceState(prev => ({ ...prev, isPlaying: true }));
    }
  };

  const pauseRecording = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setVoiceState(prev => ({ ...prev, isPlaying: false }));
    }
  };

  const uploadVoice = async () => {
    if (!voiceState.audioBlob) {
      onError('No audio recorded');
      return;
    }

    setVoiceState(prev => ({ ...prev, isProcessing: true }));

    try {
      const formData = new FormData();
      formData.append('voice', voiceState.audioBlob, 'recording.webm');
      formData.append('user_id', userId);
      formData.append('session_id', sessionId);
      formData.append('language', language);

      const response = await fetch('/api/v1/voice/upload', {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (result.success) {
        onVoiceProcessed(result.data);
      } else {
        onError(result.error || 'Voice processing failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      onError('Failed to upload voice recording');
    } finally {
      setVoiceState(prev => ({ ...prev, isProcessing: false }));
    }
  };

  const resetRecording = () => {
    setVoiceState({
      isRecording: false,
      isPlaying: false,
      isProcessing: false,
      audioBlob: null,
      audioUrl: null,
      duration: 0
    });
    
    if (voiceState.audioUrl) {
      URL.revokeObjectURL(voiceState.audioUrl);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="voice-recorder bg-white rounded-lg shadow-lg p-6 max-w-md mx-auto">
      <h3 className="text-lg font-semibold mb-4 text-center">Voice Recorder</h3>
      
      {/* Recording Controls */}
      <div className="flex justify-center space-x-4 mb-4">
        {!voiceState.isRecording ? (
          <button
            onClick={startRecording}
            className="flex items-center space-x-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <Mic className="w-5 h-5" />
            <span>Start Recording</span>
          </button>
        ) : (
          <button
            onClick={stopRecording}
            className="flex items-center space-x-2 bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <Square className="w-5 h-5" />
            <span>Stop Recording</span>
          </button>
        )}
      </div>

      {/* Duration Display */}
      {voiceState.isRecording && (
        <div className="text-center mb-4">
          <div className="text-2xl font-mono text-red-500">
            {formatDuration(voiceState.duration)}
          </div>
          <div className="text-sm text-gray-500">Recording...</div>
        </div>
      )}

      {/* Playback Controls */}
      {voiceState.audioBlob && (
        <div className="space-y-4">
          <div className="flex justify-center space-x-2">
            {!voiceState.isPlaying ? (
              <button
                onClick={playRecording}
                className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <Play className="w-5 h-5" />
                <span>Play</span>
              </button>
            ) : (
              <button
                onClick={pauseRecording}
                className="flex items-center space-x-2 bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <Pause className="w-5 h-5" />
                <span>Pause</span>
              </button>
            )}
          </div>

          <audio
            ref={audioRef}
            src={voiceState.audioUrl || undefined}
            onEnded={() => setVoiceState(prev => ({ ...prev, isPlaying: false }))}
            className="w-full"
          />

          {/* Upload Controls */}
          <div className="flex justify-center space-x-2">
            <button
              onClick={uploadVoice}
              disabled={voiceState.isProcessing}
              className="flex items-center space-x-2 bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Upload className="w-5 h-5" />
              <span>{voiceState.isProcessing ? 'Processing...' : 'Upload & Process'}</span>
            </button>
            
            <button
              onClick={resetRecording}
              className="flex items-center space-x-2 bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <MicOff className="w-5 h-5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      )}

      {/* Language Info */}
      <div className="mt-4 text-center text-sm text-gray-500">
        Language: {language === 'auto' ? 'Auto-detect' : language}
      </div>
    </div>
  );
};

export default VoiceRecorder;
