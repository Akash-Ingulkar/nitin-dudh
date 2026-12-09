import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import mr from './locales/mr.json'

const STORAGE_KEY = 'nitin_lang'
const stored = (() => {
  try { return localStorage.getItem(STORAGE_KEY) } catch { return null }
})()

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      mr: { translation: mr },
    },
    lng: stored === 'mr' ? 'mr' : 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  })

export function setLanguage(lang) {
  i18n.changeLanguage(lang)
  try { localStorage.setItem(STORAGE_KEY, lang) } catch { /* ignore */ }
}

export default i18n
