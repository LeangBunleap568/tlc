import useApp from './useApp';

const TRANSLATION_KEYS = ['enOn', 'isEn', 'isKm', 'khOn', 'lang', 'setEn', 'setKm', 'toggleLang', 'ui'];

export default function useTranslation() {
  const app = useApp();
  const picked = Object.fromEntries(TRANSLATION_KEYS.map((key) => [key, app[key]]));
  const t = app.ui;
  return { ...picked, t };
}
