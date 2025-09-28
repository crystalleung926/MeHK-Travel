# Internationalization (i18n) Implementation

This project uses `react-i18next` for internationalization support, allowing users to switch between Traditional Chinese (zh-TW), Simplified Chinese (zh-CN), and English (en).

## Features

- 🌍 Multi-language support (Traditional Chinese, Simplified Chinese, English)
- 🔄 Automatic language detection from browser settings
- 💾 Language preference persistence in localStorage
- 🎨 Language switcher component with flag icons
- 📱 Responsive design for mobile and desktop

## Supported Languages

| Language | Code | Flag | Description |
|----------|------|------|-------------|
| Traditional Chinese | `zh-TW` | 🇭🇰 | Default language for Hong Kong |
| Simplified Chinese | `zh-CN` | 🇨🇳 | Simplified Chinese variant |
| English | `en` | 🇺🇸 | International English |

## File Structure

```
src/i18n/
├── index.ts                 # i18n configuration and initialization
├── locales/
│   ├── zh-TW.json          # Traditional Chinese translations
│   ├── zh-CN.json          # Simplified Chinese translations
│   └── en.json             # English translations
└── README.md               # This documentation
```

## Usage

### Basic Translation

```tsx
import { useTranslation } from 'react-i18next';

const MyComponent = () => {
  const { t } = useTranslation();
  
  return (
    <div>
      <h1>{t('app.title')}</h1>
      <p>{t('common.loading')}</p>
    </div>
  );
};
```

### Using the Custom Hook

```tsx
import { useI18n } from '../hooks/useI18n';

const MyComponent = () => {
  const { t, changeLanguage, getCurrentLanguage } = useI18n();
  
  return (
    <div>
      <h1>{t('app.title')}</h1>
      <button onClick={() => changeLanguage('en')}>
        Switch to English
      </button>
      <p>Current language: {getCurrentLanguage()}</p>
    </div>
  );
};
```

### Language Switcher Component

```tsx
import { LanguageSwitcher } from '../components/LanguageSwitcher';

const App = () => {
  return (
    <div>
      <LanguageSwitcher />
      {/* Your app content */}
    </div>
  );
};
```

## Translation Keys Structure

The translation files are organized hierarchically:

```json
{
  "app": {
    "title": "AI Mega Travel HK",
    "subtitle": "智能旅遊助手"
  },
  "navigation": {
    "discover": "探索活動",
    "search": "搜尋活動",
    "bottomNav": {
      "discover": "探索",
      "search": "搜尋"
    }
  },
  "common": {
    "free": "免費",
    "loading": "載入中...",
    "error": "錯誤"
  }
}
```

## Adding New Translations

1. **Add the key to all language files** (`zh-TW.json`, `zh-CN.json`, `en.json`)
2. **Use the key in your component**:
   ```tsx
   const { t } = useTranslation();
   return <span>{t('your.new.key')}</span>;
   ```

## Best Practices

1. **Consistent Key Naming**: Use dot notation and descriptive names
   - ✅ `navigation.discover`
   - ❌ `navDisc`

2. **Group Related Keys**: Organize keys by feature/page
   - `discover.featured`
   - `discover.filters.startDate`

3. **Reuse Common Keys**: Use shared keys for common elements
   - `common.loading`
   - `common.error`
   - `common.cancel`

4. **Context-Aware Translations**: Consider cultural differences
   - Date formats
   - Number formats
   - Cultural references

## Language Detection

The system automatically detects the user's preferred language in this order:
1. **localStorage**: Previously selected language
2. **navigator**: Browser language settings
3. **htmlTag**: HTML lang attribute
4. **fallback**: Default to Traditional Chinese (`zh-TW`)

## Configuration

The i18n configuration is in `src/i18n/index.ts`:

```typescript
i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'zh-TW',
    debug: process.env.NODE_ENV === 'development',
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
    },
    interpolation: {
      escapeValue: false, // React already does escaping
    },
  });
```

## Troubleshooting

### Translation Not Showing
- Check if the key exists in all language files
- Verify the key path is correct
- Ensure the component is wrapped with the i18n provider

### Language Not Switching
- Check browser console for errors
- Verify localStorage is enabled
- Ensure the language code is valid

### Missing Translations
- Add the missing key to all language files
- Use the fallback language as a reference
- Test with different languages

## Future Enhancements

- [ ] Pluralization support
- [ ] Date/time formatting
- [ ] Number formatting
- [ ] RTL language support
- [ ] Dynamic translation loading
- [ ] Translation management system integration
