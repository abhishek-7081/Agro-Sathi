import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export const APP_THEMES = [
  { id: 'green', labelKey: 'theme.green', defaultLabel: 'Green Light' },
  { id: 'dark', labelKey: 'theme.dark', defaultLabel: 'Dark' },
];

const DEFAULT_THEME = 'green';
const STORAGE_KEY = 'app-theme';

function normalizeTheme(value) {
  return value === 'dark' ? 'dark' : DEFAULT_THEME;
}

export const ThemeContext = createContext({
  theme: DEFAULT_THEME,
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
  themes: APP_THEMES,
});

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => {
    try {
      return normalizeTheme(localStorage.getItem(STORAGE_KEY));
    } catch {
      return DEFAULT_THEME;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('theme-green', 'theme-sky', 'theme-dark', 'dark', 'light');
    root.classList.add(`theme-${theme}`, theme === 'dark' ? 'dark' : 'light');
    root.dataset.theme = theme;

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'dark' ? '#07120d' : '#15803d');
    }

    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const setTheme = useCallback((next) => {
    setThemeState(normalizeTheme(next));
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'green' : 'dark'));
  }, []);

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme,
      themes: APP_THEMES,
    }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
