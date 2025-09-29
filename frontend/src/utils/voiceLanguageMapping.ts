/**
 * Voice Language Mapping Utility
 * Maps i18n language codes to appropriate voice recognition and synthesis language codes
 */

export interface VoiceLanguageConfig {
  speechRecognition: string;
  textToSpeech: string;
  displayName: string;
}

export const VOICE_LANGUAGE_MAP: Record<string, VoiceLanguageConfig> = {
  'en': {
    speechRecognition: 'en-US',
    textToSpeech: 'en-US',
    displayName: 'English'
  },
  'zh-CN': {
    speechRecognition: 'zh-CN',
    textToSpeech: 'zh-CN',
    displayName: '简体中文'
  },
  'zh-TW': {
    speechRecognition: 'zh-TW',
    textToSpeech: 'zh-TW',
    displayName: '繁體中文'
  },
  'yue-HK': {
    speechRecognition: 'yue-HK',
    textToSpeech: 'yue-HK',
    displayName: '粵語'
  }
};

/**
 * Get voice language configuration based on i18n language
 * @param i18nLanguage - The current i18n language code (e.g., 'en', 'zh-CN', 'zh-TW')
 * @returns Voice language configuration
 */
export const getVoiceLanguageConfig = (i18nLanguage: string): VoiceLanguageConfig => {
  return VOICE_LANGUAGE_MAP[i18nLanguage] || VOICE_LANGUAGE_MAP['en'];
};

/**
 * Get speech recognition language code for current i18n language
 * @param i18nLanguage - The current i18n language code
 * @returns Speech recognition language code
 */
export const getSpeechRecognitionLanguage = (i18nLanguage: string): string => {
  return getVoiceLanguageConfig(i18nLanguage).speechRecognition;
};

/**
 * Get text-to-speech language code for current i18n language
 * @param i18nLanguage - The current i18n language code
 * @returns Text-to-speech language code
 */
export const getTextToSpeechLanguage = (i18nLanguage: string): string => {
  return getVoiceLanguageConfig(i18nLanguage).textToSpeech;
};

/**
 * Check if voice features are supported for the current language
 * @param i18nLanguage - The current i18n language code
 * @returns Object with support status for speech recognition and TTS
 */
export const getVoiceSupportStatus = (i18nLanguage: string) => {
  const config = getVoiceLanguageConfig(i18nLanguage);
  
  return {
    speechRecognition: {
      supported: true, // Most languages are supported by Web Speech API
      language: config.speechRecognition
    },
    textToSpeech: {
      supported: true, // Most languages are supported by Web Speech API
      language: config.textToSpeech
    }
  };
};
