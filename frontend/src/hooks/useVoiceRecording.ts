/**
 * Custom hook for voice recording and speech recognition
 * Handles Web Speech API and Google Text-to-Speech
 * Automatically adapts to current i18n language
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { getVoiceLanguageConfig, getSpeechRecognitionLanguage, getTextToSpeechLanguage } from '../utils/voiceLanguageMapping';

interface VoiceRecordingOptions {
  language?: string;
  continuous?: boolean;
  interimResults?: boolean;
}

interface VoiceRecordingReturn {
  isRecording: boolean;
  transcript: string;
  isSupported: boolean;
  startRecording: () => void;
  stopRecording: () => void;
  speakText: (text: string, options?: SpeechSynthesisUtteranceOptions) => void;
  clearTranscript: () => void;
  error: string | null;
}

interface SpeechSynthesisUtteranceOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  voice?: SpeechSynthesisVoice;
}

export const useVoiceRecording = (
  options: VoiceRecordingOptions = {},
  onTranscript?: (transcript: string) => void
): VoiceRecordingReturn => {
  const { i18n } = useTranslation();
  const {
    language, // This will be overridden by i18n language
    continuous = false,
    interimResults = false
  } = options;

  // Get voice language configuration based on current i18n language
  const voiceConfig = getVoiceLanguageConfig(i18n.language);
  const speechRecognitionLanguage = getSpeechRecognitionLanguage(i18n.language);
  const textToSpeechLanguage = getTextToSpeechLanguage(i18n.language);

  // State
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Refs
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isInitializedRef = useRef(false);

  // Initialize speech recognition
  useEffect(() => {
    if (isInitializedRef.current) return;

    const SpeechRecognition = 
      (window as any).SpeechRecognition || 
      (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      setIsSupported(true);
      
      const recognition = new SpeechRecognition();
      recognition.continuous = continuous;
      recognition.interimResults = interimResults;
      recognition.lang = speechRecognitionLanguage; // Use i18n-based language

      recognition.onstart = () => {
        console.log('🎤 Speech recognition started');
        setIsRecording(true);
        setError(null);
      };

      recognition.onresult = (event: any) => {
        const currentTranscript = event.results[event.results.length - 1][0].transcript;
        console.log('🎤 Speech recognition result:', currentTranscript);
        
        setTranscript(currentTranscript);
        
        if (onTranscript) {
          onTranscript(currentTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('🎤 Speech recognition error:', event.error);
        setError(`Speech recognition error: ${event.error}`);
        setIsRecording(false);
      };

      recognition.onend = () => {
        console.log('🎤 Speech recognition ended');
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      isInitializedRef.current = true;
    } else {
      setIsSupported(false);
      setError('Speech recognition not supported in this browser');
      console.warn('🎤 Speech recognition not supported');
    }

    // Load voices for text-to-speech
    if ('speechSynthesis' in window) {
      // Load voices
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        console.log(`🔊 Available voices for ${textToSpeechLanguage}:`, 
          voices.filter(v => v.lang.startsWith(textToSpeechLanguage.split('-')[0])));
      };

      // Voices might not be loaded immediately
      if (window.speechSynthesis.getVoices().length > 0) {
        loadVoices();
      } else {
        window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      }
    }
  }, [speechRecognitionLanguage, textToSpeechLanguage, continuous, interimResults, onTranscript]);

  // Start recording
  const startRecording = useCallback(() => {
    if (!recognitionRef.current || !isSupported) {
      setError('Speech recognition not available');
      return;
    }

    try {
      setTranscript('');
      setError(null);
      recognitionRef.current.start();
    } catch (err) {
      console.error('🎤 Error starting recognition:', err);
      setError('Failed to start recording');
    }
  }, [isSupported]);

  // Stop recording
  const stopRecording = useCallback(() => {
    if (recognitionRef.current && isRecording) {
      recognitionRef.current.stop();
    }
  }, [isRecording]);

  // Text-to-speech
  const speakText = useCallback((
    text: string, 
    options: SpeechSynthesisUtteranceOptions = {}
  ) => {
    if (!('speechSynthesis' in window)) {
      console.warn('🔊 Text-to-speech not supported');
      return;
    }

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Apply options
    utterance.rate = options.rate ?? 0.9;
    utterance.pitch = options.pitch ?? 1;
    utterance.volume = options.volume ?? 0.8;
    utterance.lang = textToSpeechLanguage; // Use i18n-based language

    // Try to use a preferred voice for the current language
    if (options.voice) {
      utterance.voice = options.voice;
    } else {
      const voices = window.speechSynthesis.getVoices();
      
      // Find the best voice for the current language
      const languagePrefix = textToSpeechLanguage.split('-')[0];
      const preferredVoice = voices.find(voice => {
        const voiceLangPrefix = voice.lang.split('-')[0];
        return voiceLangPrefix === languagePrefix && (
          voice.name.includes('Female') || 
          voice.name.includes('Samantha') ||
          voice.name.includes('Karen') ||
          voice.name.includes('Moira') ||
          voice.name.includes('Google') ||
          voice.name.includes('Wavenet') ||
          voice.name.includes('Standard')
        );
      }) || voices.find(voice => voice.lang.startsWith(languagePrefix));

      if (preferredVoice) {
        utterance.voice = preferredVoice;
        console.log(`🔊 Using voice: ${preferredVoice.name} (${preferredVoice.lang})`);
      }
    }

    utterance.onstart = () => {
      console.log('🔊 Started speaking:', text.substring(0, 50) + '...');
    };

    utterance.onend = () => {
      console.log('🔊 Finished speaking');
    };

    utterance.onerror = (event) => {
      console.error('🔊 Speech synthesis error:', event.error);
    };

    window.speechSynthesis.speak(utterance);
  }, []);

  // Clear transcript
  const clearTranscript = useCallback(() => {
    setTranscript('');
    setError(null);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current && isRecording) {
        recognitionRef.current.stop();
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isRecording]);

  return {
    isRecording,
    transcript,
    isSupported,
    startRecording,
    stopRecording,
    speakText,
    clearTranscript,
    error
  };
};

export default useVoiceRecording;

