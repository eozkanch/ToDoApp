import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import tr from './tr.json';

const stored = localStorage.getItem('lang');
const lang = stored ?? (navigator.language.startsWith('tr') ? 'tr' : 'en');

i18n.use(initReactI18next).init({
  resources: { tr: { translation: tr }, en: { translation: en } },
  lng: lang,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  initAsync: false,
});
document.documentElement.lang = i18n.language;

export function setLanguage(next: 'tr' | 'en') {
  localStorage.setItem('lang', next);
  document.documentElement.lang = next;
  i18n.changeLanguage(next);
}

export default i18n;
