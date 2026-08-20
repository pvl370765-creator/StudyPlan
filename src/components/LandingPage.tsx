import React, { useState } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Timer,
  Palette,
  Flame,
  Volume2,
  Sparkles,
  Award,
  Sun,
  Moon,
} from 'lucide-react';
import { useTheme } from '../lib/theme';
import { ThemeColorPicker } from './ThemeColorPicker';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'register') => void;
  onEnterDemo: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuth, onEnterDemo }) => {
  const { theme, toggleTheme, accentOption } = useTheme();
  const [showThemePicker, setShowThemePicker] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col selection:bg-blue-500 selection:text-white transition-colors duration-150">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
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
              <span className="font-extrabold text-xl tracking-tight text-slate-900 dark:text-white">
                StudyPlan
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              onClick={() => setShowThemePicker(true)}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              style={{ color: accentOption.primary }}
              title="Палитра цветов"
            >
              <Palette className="w-4 h-4" />
            </button>

            <button
              onClick={toggleTheme}
              id="landing-theme-toggle"
              className="p-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Сменить тему (день/ночь)"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" style={{ color: accentOption.primary }} />
              )}
            </button>

            <button
              onClick={() => onOpenAuth('login')}
              className="px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 hover:opacity-80 transition-opacity cursor-pointer"
            >
              Войти
            </button>

            <button
              onClick={() => onOpenAuth('register')}
              style={{
                backgroundColor: accentOption.primary,
                boxShadow: `0 4px 14px ${accentOption.glow}`,
              }}
              className="px-4 py-2 hover:brightness-110 text-white rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer"
            >
              Регистрация
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 lg:pt-24 lg:pb-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <div
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-bold mb-6"
              style={{
                backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light,
                borderColor: accentOption.border,
                color: theme === 'dark' ? accentOption.darkText : accentOption.text,
              }}
            >
              <Flame className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span>Фокус-таймер • Личные аккаунты • Темы оформления</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.15] mb-6">
              Учись системно. <br className="hidden sm:inline" />
              <span
                style={{
                  backgroundImage: `linear-gradient(135deg, ${accentOption.from}, ${accentOption.to})`,
                }}
                className="bg-clip-text text-transparent"
              >
                Держи фокус.
              </span>{' '}
              Сдавай вовремя.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 mb-10 leading-relaxed max-w-2xl mx-auto">
              Персональный учебный органайзер с фоновым таймером Pomodoro, настраиваемыми цветовыми темами, учетом дедлайнов и геймификацией.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => onOpenAuth('register')}
                style={{
                  background: `linear-gradient(135deg, ${accentOption.from}, ${accentOption.to})`,
                  boxShadow: `0 8px 24px ${accentOption.glow}`,
                }}
                className="w-full sm:w-auto px-8 py-3.5 hover:brightness-110 text-white font-extrabold rounded-2xl transition-all text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Зарегистрировать аккаунт</span>
                <ArrowRight className="w-5 h-5" />
              </button>

              <button
                onClick={onEnterDemo}
                className="w-full sm:w-auto px-8 py-3.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 font-extrabold rounded-2xl shadow-xs transition-all text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-5 h-5" style={{ color: accentOption.primary }} />
                <span>Быстрый демо-вход</span>
              </button>
            </div>

            <div className="mt-10 flex items-center justify-center gap-6 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
              <div className="flex items-center gap-1.5">
                <Timer className="w-4 h-4" style={{ color: accentOption.primary }} />
                <span>Таймер не сбрасывается при переходе</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Palette className="w-4 h-4" style={{ color: accentOption.primary }} />
                <span>День / Ночь + 6 палитр</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-emerald-500" />
                <span>Звуковые эффекты побед</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Super Highlights */}
      <section className="py-16 bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-3">
              Ключевые возможности
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Создано для максимальной концентрации и комфортной учебы
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Feature 1 */}
            <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
                style={{
                  backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light,
                  color: theme === 'dark' ? accentOption.darkText : accentOption.primary,
                }}
              >
                <Timer className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">
                Фоновый Pomodoro
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Таймер продолжает тикать даже если вы перейдете в ChatGPT, другую вкладку или закроете окно. Синтез коричневого шума для концентрации.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
                style={{
                  backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light,
                  color: theme === 'dark' ? accentOption.darkText : accentOption.primary,
                }}
              >
                <Palette className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">
                Темы и оформление
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Полноценный ночной и светлый режим с выбором акцентных оттенков: индиго, изумруд, пурпур, рубин, янтарь и циан.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">
                Личные аккаунты
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Регистрируйте собственные аккаунты с аватарами. Все задачи, предметы и статистика надежно изолированы.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">
                Геймификация & XP
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Ударный режим дней подряд, прокачка уровней студента, звуковые эффекты наград и конфетти при закрытии дедлайнов.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-bold text-sm"
                style={{ backgroundColor: accentOption.primary }}
              >
                S
              </div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                StudyPlan — Учебный органайзер студента
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs font-semibold text-slate-500">
              <button onClick={() => onOpenAuth('login')} className="hover:text-blue-600 cursor-pointer">
                Вход
              </button>
              <button onClick={() => onOpenAuth('register')} className="hover:text-blue-600 cursor-pointer">
                Регистрация
              </button>
              <button onClick={onEnterDemo} className="hover:text-blue-600 cursor-pointer">
                Демо-режим
              </button>
            </div>
          </div>
        </div>
      </footer>

      <ThemeColorPicker
        isOpen={showThemePicker}
        onClose={() => setShowThemePicker(false)}
      />
    </div>
  );
};
