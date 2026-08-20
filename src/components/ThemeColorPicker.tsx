import React from 'react';
import { Sun, Moon, Check, Sparkles } from 'lucide-react';
import { useTheme, ACCENT_COLORS, AccentColor } from '../lib/theme';

interface ThemeColorPickerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ThemeColorPicker: React.FC<ThemeColorPickerProps> = ({ isOpen, onClose }) => {
  const { theme, setTheme, accent, setAccent, accentOption } = useTheme();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-3xl shadow-2xl p-6 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-2xl flex items-center justify-center text-white shadow-md"
              style={{
                background: `linear-gradient(135deg, ${accentOption.from}, ${accentOption.to})`,
              }}
            >
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Темы и палитра
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Персонализируйте стиль и цвет интерфейса
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* 1. Light vs Dark Mode */}
        <div className="mb-6">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2.5">
            Режим освещения
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setTheme('light')}
              style={
                theme === 'light'
                  ? {
                      borderColor: accentOption.primary,
                      backgroundColor: accentOption.light,
                      color: accentOption.primary,
                    }
                  : {}
              }
              className={`p-3.5 rounded-2xl border-2 flex items-center gap-3 transition-all cursor-pointer ${
                theme === 'light'
                  ? 'font-bold shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                <Sun className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-sm font-bold">Светлый</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Чистый белый</div>
              </div>
            </button>

            <button
              onClick={() => setTheme('dark')}
              style={
                theme === 'dark'
                  ? {
                      borderColor: accentOption.primary,
                      backgroundColor: accentOption.darkLight,
                      color: accentOption.darkText,
                    }
                  : {}
              }
              className={`p-3.5 rounded-2xl border-2 flex items-center gap-3 transition-all cursor-pointer ${
                theme === 'dark'
                  ? 'font-bold shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <div className="w-8 h-8 rounded-xl bg-indigo-900/60 text-indigo-300 flex items-center justify-center shrink-0">
                <Moon className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-sm font-bold">Ночной</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Глубокий тёмный</div>
              </div>
            </button>
          </div>
        </div>

        {/* 2. Accent Color Palette */}
        <div className="mb-6">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2.5">
            Акцентная палитра
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {(Object.keys(ACCENT_COLORS) as AccentColor[]).map(key => {
              const opt = ACCENT_COLORS[key];
              const isSelected = accent === key;
              return (
                <button
                  key={key}
                  onClick={() => setAccent(key)}
                  style={
                    isSelected
                      ? {
                          borderColor: opt.primary,
                          backgroundColor: theme === 'dark' ? opt.darkLight : opt.light,
                          boxShadow: `0 0 12px ${opt.glow}`,
                        }
                      : {}
                  }
                  className={`p-3 rounded-2xl border-2 flex items-center gap-2.5 transition-all text-left cursor-pointer ${
                    isSelected
                      ? 'font-bold'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-white shadow-xs"
                    style={{ backgroundColor: opt.primary }}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span
                    className="text-xs truncate font-medium"
                    style={{
                      color: isSelected
                        ? theme === 'dark'
                          ? opt.darkText
                          : opt.text
                        : undefined,
                    }}
                  >
                    {opt.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={onClose}
          style={{
            backgroundColor: accentOption.primary,
            boxShadow: `0 8px 20px ${accentOption.glow}`,
          }}
          className="w-full py-3 text-white hover:brightness-110 rounded-2xl text-sm font-bold transition-all cursor-pointer"
        >
          Готово
        </button>
      </div>
    </div>
  );
};
