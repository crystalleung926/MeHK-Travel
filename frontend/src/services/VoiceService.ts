/**
 * Voice Service
 * Handles voice input/output with automatic language detection based on i18n
 */

import { getVoiceLanguageConfig, getSpeechRecognitionLanguage, getTextToSpeechLanguage } from '../utils/voiceLanguageMapping';

export interface VoiceServiceOptions {
  onTranscript?: (transcript: string) => void;
  onError?: (error: string) => void;
  onStart?: () => void;
  onEnd?: () => void;
}

export class VoiceService {
  private currentLanguage: string = 'en';
  private isRecording: boolean = false;
  private recognition: any = null;
  private options: VoiceServiceOptions;

  constructor(options: VoiceServiceOptions = {}) {
    this.options = options;
    this.initializeSpeechRecognition();
  }

  /**
   * Update the current language (called when i18n language changes)
   */
  updateLanguage(i18nLanguage: string) {
    this.currentLanguage = i18nLanguage;
    this.initializeSpeechRecognition();
  }

  /**
   * Get current voice language configuration
   */
  getCurrentVoiceConfig() {
    return getVoiceLanguageConfig(this.currentLanguage);
  }

  /**
   * Start voice recording
   */
  startRecording() {
    if (!this.recognition) {
      this.options.onError?.('Speech recognition not supported');
      return;
    }

    try {
      this.recognition.start();
      this.isRecording = true;
      this.options.onStart?.();
    } catch (error) {
      this.options.onError?.(`Failed to start recording: ${error}`);
    }
  }

  /**
   * Stop voice recording
   */
  stopRecording() {
    if (this.recognition && this.isRecording) {
      this.recognition.stop();
    }
  }

  /**
   * Speak text using text-to-speech
   */
  speakText(text: string) {
    if (!('speechSynthesis' in window)) {
      this.options.onError?.('Text-to-speech not supported');
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = getTextToSpeechLanguage(this.currentLanguage);
    
    // Find appropriate voice
    const voices = window.speechSynthesis.getVoices();
    const languagePrefix = getTextToSpeechLanguage(this.currentLanguage).split('-')[0];
    
    const preferredVoice = voices.find(voice => {
      const voiceLangPrefix = voice.lang.split('-')[0];
      return voiceLangPrefix === languagePrefix && (
        voice.name.includes('Female') || 
        voice.name.includes('Wavenet') ||
        voice.name.includes('Standard')
      );
    }) || voices.find(voice => voice.lang.startsWith(languagePrefix));

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.onstart = () => {
      console.log(`🔊 Speaking in ${getTextToSpeechLanguage(this.currentLanguage)}:`, text.substring(0, 50) + '...');
    };

    utterance.onerror = (event) => {
      this.options.onError?.(`Speech synthesis error: ${event.error}`);
    };

    window.speechSynthesis.speak(utterance);
  }

  /**
   * Send text to backend for TTS processing
   */
  async sendToBackendTTS(text: string): Promise<Blob | null> {
    try {
      const response = await fetch('/api/v1/ai-router/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: text,
          language_code: getTextToSpeechLanguage(this.currentLanguage)
        }),
      });

      if (!response.ok) {
        throw new Error(`TTS request failed: ${response.status}`);
      }

      return await response.blob();
    } catch (error) {
      this.options.onError?.(`Backend TTS error: ${error}`);
      return null;
    }
  }

  /**
   * Initialize speech recognition with current language
   */
  private initializeSpeechRecognition() {
    const SpeechRecognition = 
      (window as any).SpeechRecognition || 
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      this.options.onError?.('Speech recognition not supported');
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = false;
    this.recognition.lang = getSpeechRecognitionLanguage(this.currentLanguage);

    this.recognition.onstart = () => {
      console.log(`🎤 Speech recognition started in ${getSpeechRecognitionLanguage(this.currentLanguage)}`);
      this.isRecording = true;
    };

    this.recognition.onresult = (event: any) => {
      const transcript = event.results[event.results.length - 1][0].transcript;
      console.log(`🎤 Speech recognition result:`, transcript);
      this.options.onTranscript?.(transcript);
    };

    this.recognition.onerror = (event: any) => {
      console.error('🎤 Speech recognition error:', event.error);
      this.options.onError?.(`Speech recognition error: ${event.error}`);
      this.isRecording = false;
    };

    this.recognition.onend = () => {
      console.log('🎤 Speech recognition ended');
      this.isRecording = false;
      this.options.onEnd?.();
    };
  }

  /**
   * Check if voice features are supported
   */
  isSupported(): boolean {
    return !!(window as any).SpeechRecognition || !!(window as any).webkitSpeechRecognition;
  }

  /**
   * Get current recording status
   */
  getRecordingStatus(): boolean {
    return this.isRecording;
  }
}
