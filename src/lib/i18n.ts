import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { en } from './translations/en';
import { am } from './translations/am';
import { om } from './translations/om';
import { ti } from './translations/ti';

export type LangCode = 'am' | 'om' | 'ti' | 'en';

export const LANG_LIST: Array<{
  code: LangCode;
  nativeLabel: string;
}> = [
  { code: 'am', nativeLabel: 'አማርኛ' },
  { code: 'om', nativeLabel: 'Afaan Oromoo' },
  { code: 'ti', nativeLabel: 'ትግርኛ' },
  { code: 'en', nativeLabel: 'English' },
];

export const resources = {
  en: { translation: en },
  am: { translation: am },
  om: { translation: om },
  ti: { translation: ti },
};

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources,
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
}

export default i18n;
