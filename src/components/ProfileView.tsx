import React, { useState } from 'react';
import {
  Mail,
  RotateCcw,
  Download,
  Users,
  Palette,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Flame,
  Award,
  UserPlus,
  Check,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useTheme, ACCENT_COLORS, AccentColor } from '../lib/theme';
import { getSoundEnabled, setSoundEnabled } from '../lib/sound';
import { getUserGamificationStats } from '../lib/gamification';
import { AuthModal } from './AuthModal';

interface ProfileViewProps {
  onShowToast: (text: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ onShowToast }) => {
  const { user, allUsers, switchUser, resetDemoData } = useAuth();
  const { theme, setTheme, accent, setAccent, accentOption } = useTheme();
  const [soundOn, setSoundOn] = useState(getSoundEnabled());
  const [showRegModal, setShowRegModal] = useState(false);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    onShowToast(next ? 'Звуковые эффекты включены 🔊' : 'Звуковые эффекты выключены 🔇', 'info');
  };

  const handleReset = async () => {
    try {
      await resetDemoData();
      onShowToast('Демо-данные успешно сброшены и перезагружены!', 'success');
    } catch (e) {
      onShowToast('Ошибка сброса данных', 'error');
    }
  };

  const handleExportData = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(
      JSON.stringify({
        exportedAt: new Date().toISOString(),
        user,
        app: 'StudyPlan - Учебный планировщик',
      }, null, 2)
    );
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `studyplan_export_${user?.username || 'user'}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    onShowToast('Данные успешно экспортированы в JSON', 'success');
  };

  const gameStats = getUserGamificationStats(12, 180);

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Профиль студента и настройки
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Управление вашим аккаунтом, оформлением, темами и звуковыми эффектами
        </p>
      </div>

      {/* Main Profile Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <img
          src={user?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${user?.username || 'alex'}`}
          alt={user?.name || user?.username}
          className="w-24 h-24 rounded-2xl shadow-md object-cover"
          style={{ backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light }}
        />

        <div className="flex-1 text-center sm:text-left space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {user?.name || user?.username}
            </h2>
            <span
              className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold"
              style={{
                backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light,
                color: theme === 'dark' ? accentOption.darkText : accentOption.text,
              }}
            >
              Студент (Активен)
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center sm:justify-start gap-1.5">
            <Mail className="w-3.5 h-3.5" />
            <span>{user?.email}</span>
          </p>

          <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">
            Логин:{' '}
            <code
              className="font-mono font-bold"
              style={{ color: accentOption.primary }}
            >
              @{user?.username}
            </code>
          </p>

          {/* Gamification tags */}
          <div className="flex items-center gap-2 pt-2 justify-center sm:justify-start flex-wrap">
            <span className="px-3 py-1 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 rounded-full text-xs font-bold flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>{gameStats.streak} дня ударного режима</span>
            </span>

            <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300 rounded-full text-xs font-bold flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-indigo-500" />
              <span>Уровень {gameStats.level}: {gameStats.title}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Theme and Color Customizer */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
        <div className="flex items-center gap-2.5">
          <Palette
            className="w-5 h-5"
            style={{ color: accentOption.primary }}
          />
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Настройка цветовой схемы и тем
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Переключайте ночной или белый режим и выбирайте любимый акцентный цвет
            </p>
          </div>
        </div>

        {/* Day / Night switch */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setTheme('light')}
            style={
              theme === 'light'
                ? {
                    borderColor: accentOption.primary,
                    backgroundColor: accentOption.light,
                    color: accentOption.text,
                  }
                : {}
            }
            className={`p-3.5 rounded-2xl border-2 flex items-center gap-3 transition-all cursor-pointer ${
              theme === 'light'
                ? 'shadow-sm font-bold'
                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <Sun className="w-5 h-5" />
            </div>
            <div className="text-left">
              <div className="text-sm font-bold">Светлый режим</div>
              <div className="text-[11px] text-slate-500">Чистый белый стиль</div>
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
                ? 'shadow-sm font-bold'
                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <div className="w-8 h-8 rounded-xl bg-indigo-900/60 text-indigo-300 flex items-center justify-center shrink-0">
              <Moon className="w-5 h-5" />
            </div>
            <div className="text-left">
              <div className="text-sm font-bold">Ночной режим</div>
              <div className="text-[11px] text-slate-500">Глубокий тёмный стиль</div>
            </div>
          </button>
        </div>

        {/* Accent Colors Palette */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2.5">
            Акцентные цвета палитры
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
                          boxShadow: `0 4px 12px ${opt.glow}`,
                        }
                      : {}
                  }
                  className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-2.5 transition-all text-left cursor-pointer ${
                    isSelected
                      ? 'font-bold'
                      : 'border-slate-200 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <span
                      className="w-5 h-5 rounded-full shrink-0 shadow-xs"
                      style={{ backgroundColor: opt.primary }}
                    />
                    <span className="text-xs text-slate-800 dark:text-slate-200 truncate">
                      {opt.name}
                    </span>
                  </div>
                  {isSelected && (
                    <Check className="w-4 h-4 shrink-0" style={{ color: opt.primary }} />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sound FX Toggle in Profile */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {soundOn ? <Volume2 className="w-5 h-5 text-emerald-500" /> : <VolumeX className="w-5 h-5 text-slate-400" />}
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">Звуковые эффекты (Web Audio)</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">Звук при выполнении задач и завершении таймера</p>
            </div>
          </div>
          <button
            onClick={toggleSound}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              soundOn
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {soundOn ? 'Включены' : 'Выключены'}
          </button>
        </div>
      </div>

      {/* Account Switcher and Registration */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <Users
              className="w-5 h-5"
              style={{ color: accentOption.primary }}
            />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Зарегистрированные профили
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Каждый профиль имеет полностью изолированные задачи и статистику
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowRegModal(true)}
            style={{
              backgroundColor: accentOption.primary,
              boxShadow: `0 4px 14px ${accentOption.glow}`,
            }}
            className="px-3.5 py-2 hover:brightness-110 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Создать новый аккаунт</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {allUsers.map(u => {
            const isCurrent = user?.id === u.id;
            return (
              <button
                key={u.id}
                onClick={() => {
                  switchUser(u.id);
                  onShowToast(`Переключено на пользователя @${u.username}`, 'info');
                }}
                style={
                  isCurrent
                    ? {
                        borderColor: accentOption.primary,
                        backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light,
                      }
                    : {}
                }
                className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                  isCurrent
                    ? 'ring-2 font-bold'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <img
                  src={u.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${u.username}`}
                  alt={u.username}
                  className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800"
                />
                <div className="overflow-hidden">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {u.name || u.username} {isCurrent && '(Вы)'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    @{u.username} • {u.email}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Actions: Seed Reset & JSON Export */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Резервные копии и сброс данных
        </h3>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={handleReset}
            className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Сбросить данные (seed_data)</span>
          </button>

          <button
            onClick={handleExportData}
            style={{
              backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light,
              borderColor: accentOption.border,
              color: theme === 'dark' ? accentOption.darkText : accentOption.text,
            }}
            className="w-full sm:w-auto px-4 py-2.5 border font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Экспорт данных в JSON</span>
          </button>
        </div>
      </div>

      <AuthModal
        isOpen={showRegModal}
        initialMode="register"
        onClose={() => setShowRegModal(false)}
        onSuccess={() => onShowToast('Новый аккаунт создан и активирован!', 'success')}
      />
    </div>
  );
};
