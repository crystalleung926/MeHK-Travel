/**
 * useVoiceWithI18n Hook
 * Automatically syncs voice language with i18n language changes
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { VoiceService } from '../services/VoiceService';
import type { VoiceServiceOptions } from '../services/VoiceService';
import { getVoiceLanguageConfig } from '../utils/voiceLanguageMapping';

export interface UseVoiceWithI18nReturn {
  isRecording: boolean;
  transcript: string;
  isSupported: boolean;
  currentVoiceLanguage: string;
  startRecording: () => void;
  stopRecording: () => void;
  speakText: (text: string) => void;
  sendToBackendTTS: (text: string) => Promise<Blob | null>;
  clearTranscript: () => void;
  error: string | null;
}

export const useVoiceWithI18n = (
  options: VoiceServiceOptions = {}
): UseVoiceWithI18nReturn => {
  const { i18n } = useTranslation();
  const voiceServiceRef = useRef<VoiceService | null>(null);
  
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(false);

  // Initialize voice service
  useEffect(() => {
    const voiceService = new VoiceService({
      onTranscript: (newTranscript) => {
        setTranscript(newTranscript);
        options.onTranscript?.(newTranscript);
      },
      onError: (errorMessage) => {
        setError(errorMessage);
        options.onError?.(errorMessage);
      },
      onStart: () => {
        setIsRecording(true);
        options.onStart?.();
      },
      onEnd: () => {
        setIsRecording(false);
        options.onEnd?.();
      }
    });

    voiceServiceRef.current = voiceService;
    setIsSupported(voiceService.isSupported());

    return () => {
      voiceService.stopRecording();
    };
  }, []);

  // Update voice language when i18n language changes
  useEffect(() => {
    if (voiceServiceRef.current) {
      voiceServiceRef.current.updateLanguage(i18n.language);
      console.log(`🌐 Voice language updated to: ${i18n.language}`);
    }
  }, [i18n.language]);

  const startRecording = () => {
    voiceServiceRef.current?.startRecording();
  };

  const stopRecording = () => {
    voiceServiceRef.current?.stopRecording();
  };

  const speakText = (text: string) => {
    voiceServiceRef.current?.speakText(text);
  };

  const sendToBackendTTS = async (text: string): Promise<Blob | null> => {
    return await voiceServiceRef.current?.sendToBackendTTS(text) || null;
  };

  const clearTranscript = () => {
    setTranscript('');
    setError(null);
  };

  const currentVoiceLanguage = getVoiceLanguageConfig(i18n.language).displayName;

  return {
    isRecording,
    transcript,
    isSupported,
    currentVoiceLanguage,
    startRecording,
    stopRecording,
    speakText,
    sendToBackendTTS,
    clearTranscript,
    error
  };
};

export default useVoiceWithI18n;
