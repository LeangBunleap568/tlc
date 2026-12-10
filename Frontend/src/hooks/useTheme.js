import useApp from './useApp';

const THEME_KEYS = ['ad', 'isDark', 'tabAppear', 'theme', 'themeAria', 'toggleTheme', 'tplCards', 'uiCls'];

export default function useTheme() {
  const app = useApp();
  const picked = Object.fromEntries(THEME_KEYS.map((key) => [key, app[key]]));
  return picked;
}
