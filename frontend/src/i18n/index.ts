import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Import translation files
import zhTW from './locales/zh-TW.json';
import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

const resources = {
  'zh-TW': {
    translation: zhTW
  },
  'en': {
    translation: en
  },
  'zh-CN': {
    translation: zhCN
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'zh-TW', // Default language
    debug: process.env.NODE_ENV === 'development',
    
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
      lookupLocalStorage: 'i18nextLng',
    },

    interpolation: {
      escapeValue: false, // React already does escaping
    },

    // Ensure language is properly set on initialization
    initImmediate: false,
  });

// Ensure the language is properly set after initialization
i18n.on('initialized', () => {
  console.log('i18n initialized with language:', i18n.language);
});

export default i18n;
