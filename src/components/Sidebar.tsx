import React, { useState } from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  BookOpen,
  BarChart3,
  Timer,
  FileCode2,
  User as UserIcon,
  Sun,
  Moon,
  Palette,
  LogOut,
  RotateCcw,
  Plus,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';
import { useStudyTimer } from '../lib/timerContext';
import { ThemeColorPicker } from './ThemeColorPicker';

export type NavigationTab =
  | 'dashboard'
  | 'tasks'
  | 'subjects'
  | 'statistics'
  | 'sessions'
  | 'django'
  | 'profile';

interface SidebarProps {
  currentTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  isOpen: boolean;
  onCloseMobile?: () => void;
  onOpenNewTask?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  isOpen,
  onCloseMobile,
  onOpenNewTask,
}) => {
  const { user, logout, resetDemoData } = useAuth();
  const { theme, toggleTheme, accentOption } = useTheme();
  const { isRunning, formatTime } = useStudyTimer();
  const [showPalette, setShowPalette] = useState(false);

  const navItems: { id: NavigationTab; label: string; icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>; badge?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tasks', label: 'Задания', icon: CheckSquare },
    { id: 'subjects', label: 'Предметы', icon: BookOpen },
    { id: 'statistics', label: 'Статистика', icon: BarChart3 },
    { id: 'sessions', label: 'Таймер учебы', icon: Timer, badge: isRunning ? formatTime() : undefined },
    { id: 'django', label: 'Архитектура Django', icon: FileCode2 },
    { id: 'profile', label: 'Профиль студента', icon: UserIcon },
  ];

  const handleItemClick = (tab: NavigationTab) => {
    onSelectTab(tab);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-md"
              style={{
                background: `linear-gradient(135deg, ${accentOption.from}, ${accentOption.to})`,
                boxShadow: `0 4px 12px ${accentOption.glow}`,
              }}
            >
              S
            </div>
            <div>
              <h1 className="font-extrabold text-lg tracking-tight text-slate-900 dark:text-white">
                StudyPlan
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Учебный органайзер
              </p>
            </div>
          </div>
        </div>

        {/* Quick Action Button */}
        {onOpenNewTask && (
          <div className="p-3">
            <button
              onClick={() => {
                onOpenNewTask();
                if (onCloseMobile) onCloseMobile();
              }}
              style={{
                backgroundColor: accentOption.primary,
                boxShadow: `0 4px 14px ${accentOption.glow}`,
              }}
              className="w-full py-2.5 px-3 hover:brightness-110 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Добавить задание</span>
            </button>
          </div>
        )}

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-item-${item.id}`}
                onClick={() => handleItemClick(item.id)}
                style={
                  isActive
                    ? {
                        backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light,
                        color: theme === 'dark' ? accentOption.darkText : accentOption.text,
                        borderColor: accentOption.border,
                      }
                    : {}
                }
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'font-bold shadow-2xs border'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className="w-5 h-5 shrink-0"
                    style={{
                      color: isActive
                        ? theme === 'dark'
                          ? accentOption.darkText
                          : accentOption.primary
                        : undefined,
                    }}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border"
                    style={{
                      backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light,
                      color: theme === 'dark' ? accentOption.darkText : accentOption.text,
                      borderColor: accentOption.border,
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer & User Profile */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          {/* Theme & Palette & Demo Reset Buttons */}
          <div className="flex items-center gap-1.5 px-1">
            <button
              onClick={toggleTheme}
              id="theme-toggle-btn"
              className="flex-1 flex items-center justify-center gap-2 py-2 px-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title="Переключить тему день/ночь"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span>Светлая</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" style={{ color: accentOption.primary }} />
                  <span>Тёмная</span>
                </>
              )}
            </button>

            <button
              onClick={() => setShowPalette(true)}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              style={{ color: accentOption.primary }}
              title="Цветовая палитра"
            >
              <Palette className="w-4 h-4" />
            </button>

            <button
              onClick={resetDemoData}
              className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Сбросить на демо-данные"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* User info card */}
          {user && (
            <div className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/40">
              <div className="flex items-center gap-2.5 overflow-hidden">
                <img
                  src={user.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.username}`}
                  alt={user.name || user.username}
                  className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-700 object-cover shrink-0"
                />
                <div className="truncate">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {user.name || user.username}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    @{user.username}
                  </p>
                </div>
              </div>
              <button
                onClick={logout}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                title="Выйти из аккаунта"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      <ThemeColorPicker
        isOpen={showPalette}
        onClose={() => setShowPalette(false)}
      />
    </>
  );
};
