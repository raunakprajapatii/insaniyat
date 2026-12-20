import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Language = 'en' | 'hi';
const LanguageContext = createContext<{ language: Language; setLanguage: (value: Language) => void }>({ language: 'en', setLanguage: () => {} });
const storageKey = 'insaaniyat.language';
let currentLanguage: Language = 'en';
export function getCurrentLanguage() { return currentLanguage; }

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, update] = useState<Language>('en');
  const [ready, setReady] = useState(false);
  useEffect(() => { AsyncStorage.getItem(storageKey).then(value => { if (value === 'en' || value === 'hi') { currentLanguage = value; update(value); } }).catch(() => {}).finally(() => setReady(true)); }, []);
  function setLanguage(value: Language) { currentLanguage = value; update(value); AsyncStorage.setItem(storageKey, value).catch(() => {}); }
  if (!ready) return null;
  return <LanguageContext.Provider value={{ language, setLanguage }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() { return useContext(LanguageContext); }
