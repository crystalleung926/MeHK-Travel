import { useTranslation } from 'react-i18next';

export const useI18n = () => {
  const { t, i18n } = useTranslation();
  
  const changeLanguage = (languageCode: string) => {
    i18n.changeLanguage(languageCode);
  };

  const getCurrentLanguage = () => {
    return i18n.language;
  };

  const getAvailableLanguages = () => {
    return [
      { code: 'zh-TW', name: t('language.traditionalChinese'), flag: '🇭🇰' },
      { code: 'zh-CN', name: t('language.simplifiedChinese'), flag: '🇨🇳' },
      { code: 'en', name: t('language.english'), flag: '🇺🇸' }
    ];
  };

  return {
    t,
    changeLanguage,
    getCurrentLanguage,
    getAvailableLanguages,
    isReady: i18n.isInitialized
  };
};
