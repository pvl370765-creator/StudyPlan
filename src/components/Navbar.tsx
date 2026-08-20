import React, { useState } from 'react';
import {
  Menu,
  Plus,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Palette,
  Timer,
  Play,
  Pause,
  AlertTriangle,
} from 'lucide-react';
import { useTheme } from '../lib/theme';
import { useStudyTimer } from '../lib/timerContext';
import { getSoundEnabled, setSoundEnabled } from '../lib/sound';
import { ThemeColorPicker } from './ThemeColorPicker';
import { NavigationTab } from './Sidebar';

interface NavbarProps {
  currentTab: NavigationTab;
  onOpenMobileMenu: () => void;
  onOpenNewTask: () => void;
  onNavigate: (tab: NavigationTab) => void;
  overdueCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onOpenMobileMenu,
  onOpenNewTask,
  onNavigate,
  overdueCount = 0,
}) => {
  const { theme, toggleTheme, accentOption } = useTheme();
  const { isRunning, startTimer, pauseTimer, formatTime } = useStudyTimer();
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [soundOn, setSoundOn] = useState(getSoundEnabled());

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
  };

  const getTitle = () => {
    switch (currentTab) {
      case 'dashboard':
        return 'Главная панель (Dashboard)';
      case 'tasks':
        return 'Управление заданиями';
      case 'subjects':
        return 'Учебные предметы';
      case 'statistics':
        return 'Статистика и аналитика';
      case 'sessions':
        return 'Фокус-таймер Pomodoro';
      case 'django':
        return 'Архитектура Django & Код проекта';
      case 'profile':
        return 'Профиль студента';
      default:
        return 'StudyPlan';
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 py-3 flex items-center justify-between transition-colors">
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileMenu}
            className="p-2 -ml-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
            aria-label="Открыть меню"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div>
            <h2 className="text-base lg:text-lg font-extrabold text-slate-900 dark:text-white leading-tight">
              {getTitle()}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
              Учебный планировщик задач, дедлайнов и фокуса
            </p>
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Global Mini-Timer Pill (Always visible across all tabs) */}
          <div
            onClick={() => onNavigate('sessions')}
            style={
              isRunning
                ? {
                    backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light,
                    borderColor: accentOption.border,
                    color: theme === 'dark' ? accentOption.darkText : accentOption.text,
                    boxShadow: `0 0 10px ${accentOption.glow}`,
                  }
                : {}
            }
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-mono font-bold transition-all cursor-pointer shadow-2xs ${
              !isRunning
                ? 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                : ''
            }`}
            title="Открыть таймер фокуса"
          >
            <Timer
              className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : 'text-slate-400'}`}
              style={{ color: isRunning ? accentOption.primary : undefined }}
            />
            <span>{formatTime()}</span>
            <button
              onClick={e => {
                e.stopPropagation();
                if (isRunning) pauseTimer();
                else startTimer();
              }}
              className="p-1 hover:bg-white/80 dark:hover:bg-slate-700 rounded-full transition-colors cursor-pointer"
            >
              {isRunning ? <Pause className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
            </button>
          </div>

          {/* Overdue Badge if any */}
          {overdueCount > 0 && (
            <div className="hidden xl:flex items-center gap-1.5 px-3 py-1 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-full text-xs font-bold">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Просрочено: {overdueCount}</span>
            </div>
          )}

          {/* Theme & Palette Modal Toggle */}
          <button
            onClick={() => setShowThemePicker(true)}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            style={{ color: accentOption.primary }}
            title="Выбрать тему и цвет оформления"
          >
            <Palette className="w-4 h-4" />
          </button>

          {/* Light / Dark Mode Toggle */}
          <button
            onClick={toggleTheme}
            id="btn-navbar-theme-toggle"
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Сменить тему (день/ночь)"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4" style={{ color: accentOption.primary }} />
            )}
          </button>

          {/* Sound FX toggle */}
          <button
            onClick={toggleSound}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer hidden sm:block"
            title={soundOn ? 'Выключить звуковые эффекты' : 'Включить звуковые эффекты'}
          >
            {soundOn ? (
              <Volume2 className="w-4 h-4 text-emerald-500" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {/* Add Task Button */}
          <button
            onClick={onOpenNewTask}
            id="btn-navbar-add-task"
            style={{
              backgroundColor: accentOption.primary,
              boxShadow: `0 4px 14px ${accentOption.glow}`,
            }}
            className="py-2 px-3 sm:px-4 hover:brightness-110 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden xs:inline">Задание</span>
          </button>
        </div>
      </header>

      {/* Theme Color Picker Modal */}
      <ThemeColorPicker
        isOpen={showThemePicker}
        onClose={() => setShowThemePicker(false)}
      />
    </>
  );
};
