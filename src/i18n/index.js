import { createI18n } from 'vue-i18n';
import { computed } from 'vue';
import hr from './locales/hr.json' with { type: 'json' };

export const languages = [
  { code: 'hr', label: 'Hrvatski', format: 'hr-HR', messages: hr },
  { code: 'en', label: 'English', format: 'en-US', load: loadEnglish },
];

const storageKey = 'gamenote.locale';
const fallbackLocale = 'en';
const prerenderLocale = 'hr';

export function resolveLocale(browserLanguage, savedLocale) {
  if (languages.some(language => language.code === savedLocale)) return savedLocale;
  const code = browserLanguage?.toLowerCase().split('-')[0];
  return languages.some(language => language.code === code) ? code : fallbackLocale;
}

/** @returns {import('vue-i18n').I18n<{}, {}, {}, string, false>} */
export function createAppI18n(locale = prerenderLocale) {
  return createI18n({
    legacy: false,
    locale,
    fallbackLocale,
    messages: Object.fromEntries(languages.filter(language => language.messages).map(language => [language.code, language.messages])),
  });
}

export const i18n = createAppI18n();
export const { locale, t } = i18n.global;
export const formatLocale = computed(() => languages.find(language => language.code === locale.value)?.format ?? locale.value);

async function loadEnglish() {
  if (import.meta.env?.SSR !== false) return (await import('./english.js')).default;
  const response = await fetch(new URL('./locales/en.json', import.meta.url));
  if (!response.ok) throw new Error(response.statusText);
  return response.json();
}

export async function loadLocale(code) {
  const language = languages.find(item => item.code === code);
  if (!language || language.messages) return;
  const messages = await language.load();
  i18n.global.setLocaleMessage(code, messages);
  language.messages = messages;
}

export async function initializeLocale() {
  let savedLocale;
  try {
    savedLocale = window.localStorage.getItem(storageKey);
  } catch {
    // Odabir ostaje dostupan bez pohrane.
  }
  const selected = resolveLocale(window.navigator.language, savedLocale);
  await loadLocale(selected);
  locale.value = selected;
  document.documentElement.lang = locale.value;
}

let requestedLocale;
export async function setLocale(value) {
  if (!languages.some(language => language.code === value)) return;
  requestedLocale = value;
  try {
    await loadLocale(value);
  } catch {
    // Zadrži jezik do uspješnog učitavanja.
    return;
  }
  if (requestedLocale !== value) return;
  locale.value = value;
  document.documentElement.lang = value;
  try {
    window.localStorage.setItem(storageKey, value);
  } catch {
    // Jezik vrijedi za otvorenu stranicu.
  }
}

const serviceErrorKeys = new Map(Object.entries(hr.serviceErrors).map(([key, message]) => [message, key]));

export function translateServiceError(message) {
  const key = serviceErrorKeys.get(message);
  return key ? t(`serviceErrors.${key}`) : message;
}
