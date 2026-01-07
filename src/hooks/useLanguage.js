import { useState, useEffect, useCallback } from 'react';
import { translations, LANGUAGES } from '../i18n/translations';

const STORAGE_KEY = 'yugivault_language';

/**
 * Custom hook to manage application language
 */
export function useLanguage() {
  const [language, setLanguageState] = useState('fr');
  const [isLoading, setIsLoading] = useState(true);

  // Load language from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored && translations[stored]) {
        setLanguageState(stored);
      } else {
        // Try to detect browser language
        const browserLang = navigator.language.split('-')[0];
        if (translations[browserLang]) {
          setLanguageState(browserLang);
        }
      }
    } catch (error) {
      console.error('Error loading language:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Save language to localStorage whenever it changes
  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem(STORAGE_KEY, language);
    }
  }, [language, isLoading]);

  /**
   * Set the application language
   * @param {string} lang - Language code (fr, en, de, es, it)
   */
  const setLanguage = useCallback((lang) => {
    if (translations[lang]) {
      setLanguageState(lang);
    }
  }, []);

  /**
   * Get translation for a key
   * @param {string} key - Translation key
   * @param {Object} params - Optional parameters for interpolation
   * @returns {string} Translated string
   */
  const t = useCallback((key, params = {}) => {
    let text = translations[language]?.[key] || translations['en']?.[key] || key;
    
    // Handle parameter interpolation
    Object.entries(params).forEach(([param, value]) => {
      text = text.replace(`{${param}}`, value);
    });
    
    return text;
  }, [language]);

  /**
   * Get current language info
   */
  const getCurrentLanguage = useCallback(() => {
    return LANGUAGES.find(l => l.code === language) || LANGUAGES[0];
  }, [language]);

  return {
    language,
    setLanguage,
    t,
    getCurrentLanguage,
    languages: LANGUAGES,
    isLoading,
  };
}


