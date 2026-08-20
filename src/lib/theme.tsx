import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';
export type AccentColor = 'blue' | 'purple' | 'emerald' | 'rose' | 'amber' | 'cyan';

export interface AccentOption {
  id: AccentColor;
  name: string;
  primary: string;
  hover: string;
  light: string;
  darkLight: string;
  border: string;
  text: string;
  darkText: string;
  from: string;
  to: string;
  glow: string;
}

export const ACCENT_COLORS: Record<AccentColor, AccentOption> = {
  blue: {
    id: 'blue',
    name: 'Кобальт Синий',
    primary: '#2563eb',
    hover: '#1d4ed8',
    light: '#eff6ff',
    darkLight: 'rgba(37, 99, 235, 0.18)',
    border: '#bfdbfe',
    text: '#1d4ed8',
    darkText: '#93c5fd',
    from: '#2563eb',
    to: '#4f46e5',
    glow: 'rgba(37, 99, 235, 0.3)',
  },
  purple: {
    id: 'purple',
    name: 'Неоновый Фиолетовый',
    primary: '#8b5cf6',
    hover: '#7c3aed',
    light: '#f5f3ff',
    darkLight: 'rgba(139, 92, 246, 0.18)',
    border: '#ddd6fe',
    text: '#6d28d9',
    darkText: '#c4b5fd',
    from: '#8b5cf6',
    to: '#a855f7',
    glow: 'rgba(139, 92, 246, 0.3)',
  },
  emerald: {
    id: 'emerald',
    name: 'Изумрудный Лес',
    primary: '#10b981',
    hover: '#059669',
    light: '#ecfdf5',
    darkLight: 'rgba(16, 185, 129, 0.18)',
    border: '#a7f3d0',
    text: '#047857',
    darkText: '#6ee7b7',
    from: '#10b981',
    to: '#0d9488',
    glow: 'rgba(16, 185, 129, 0.3)',
  },
  rose: {
    id: 'rose',
    name: 'Закатный Коралл',
    primary: '#f43f5e',
    hover: '#e11d48',
    light: '#fff1f2',
    darkLight: 'rgba(244, 63, 94, 0.18)',
    border: '#fecdd3',
    text: '#be123c',
    darkText: '#fda4af',
    from: '#f43f5e',
    to: '#ec4899',
    glow: 'rgba(244, 63, 94, 0.3)',
  },
  amber: {
    id: 'amber',
    name: 'Янтарное Золото',
    primary: '#f59e0b',
    hover: '#d97706',
    light: '#fffbeb',
    darkLight: 'rgba(245, 158, 11, 0.18)',
    border: '#fde68a',
    text: '#b45309',
    darkText: '#fcd34d',
    from: '#f59e0b',
    to: '#ea580c',
    glow: 'rgba(245, 158, 11, 0.3)',
  },
  cyan: {
    id: 'cyan',
    name: 'Кибер Аква',
    primary: '#06b6d4',
    hover: '#0891b2',
    light: '#ecfeff',
    darkLight: 'rgba(6, 182, 212, 0.18)',
    border: '#a5f3fc',
    text: '#0e7490',
    darkText: '#67e8f9',
    from: '#06b6d4',
    to: '#2563eb',
    glow: 'rgba(6, 182, 212, 0.3)',
  },
};

interface ThemeContextType {
  theme: ThemeMode;
  accent: AccentColor;
  accentOption: AccentOption;
  toggleTheme: () => void;
  setTheme: (t: ThemeMode) => void;
  setAccent: (a: AccentColor) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  accent: 'blue',
  accentOption: ACCENT_COLORS.blue,
  toggleTheme: () => {},
  setTheme: () => {},
  setAccent: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('study_theme_mode');
    if (saved === 'dark' || saved === 'light') return saved;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  const [accent, setAccentState] = useState<AccentColor>(() => {
    const saved = localStorage.getItem('study_theme_accent') as AccentColor;
    if (saved && ACCENT_COLORS[saved]) return saved;
    return 'blue';
  });

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;

    if (theme === 'dark') {
      root.classList.add('dark');
      body.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      body.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
    }
    localStorage.setItem('study_theme_mode', theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    const opt = ACCENT_COLORS[accent] || ACCENT_COLORS.blue;

    root.style.setProperty('--primary', opt.primary);
    root.style.setProperty('--primary-hover', opt.hover);
    root.style.setProperty('--primary-light', opt.light);
    root.style.setProperty('--primary-dark-light', opt.darkLight);
    root.style.setProperty('--primary-border', opt.border);
    root.style.setProperty('--primary-text', opt.text);
    root.style.setProperty('--primary-dark-text', opt.darkText);
    root.style.setProperty('--accent-from', opt.from);
    root.style.setProperty('--accent-to', opt.to);
    root.style.setProperty('--accent-glow', opt.glow);

    localStorage.setItem('study_theme_accent', accent);
  }, [accent]);

  const toggleTheme = () => {
    setThemeState(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const setTheme = (t: ThemeMode) => {
    setThemeState(t);
  };

  const setAccent = (a: AccentColor) => {
    setAccentState(a);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        accent,
        accentOption: ACCENT_COLORS[accent] || ACCENT_COLORS.blue,
        toggleTheme,
        setTheme,
        setAccent,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
