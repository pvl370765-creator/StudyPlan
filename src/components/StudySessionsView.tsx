import React, { useState, useEffect } from 'react';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  Headphones,
  Flame,
  Volume2,
  VolumeX,
  Plus,
  Trash2,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useTheme } from '../lib/theme';
import { useStudyTimer } from '../lib/timerContext';
import { apiGetStudySessions, apiDeleteStudySession, apiCreateStudySession } from '../lib/api';
import { StudySession } from '../types';

interface StudySessionsViewProps {
  onShowToast: (text: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const StudySessionsView: React.FC<StudySessionsViewProps> = ({ onShowToast }) => {
  const { theme, accentOption } = useTheme();
  const {
    isRunning,
    remainingSeconds,
    totalDurationMinutes,
    mode,
    subjectId,
    notes,
    subjects,
    startTimer,
    pauseTimer,
    resetTimer,
    setDuration,
    setSubjectId,
    setNotes,
    formatTime,
    ambientNoise,
    setAmbientNoise,
    ambientVolume,
    setAmbientVolume,
  } = useStudyTimer();

  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [customMinsInput, setCustomMinsInput] = useState<number>(30);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const data = await apiGetStudySessions();
      setSessions(data);
    } catch (e) {
      onShowToast('Не удалось загрузить историю сессий', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, [isRunning]);

  const handleDeleteSession = async (id: string) => {
    try {
      await apiDeleteStudySession(id);
      onShowToast('Сессия удалена', 'info');
      loadSessions();
    } catch (e) {
      onShowToast('Ошибка удаления сессии', 'error');
    }
  };

  const handleManualAdd = async () => {
    try {
      await apiCreateStudySession({
        subjectId: subjectId || (subjects[0]?.id || undefined),
        duration: totalDurationMinutes,
        date: new Date().toISOString().split('T')[0],
        notes: notes || `Ручная запись (${totalDurationMinutes} мин)`,
      });
      onShowToast(`Записана сессия ${totalDurationMinutes} мин!`, 'success');
      setNotes('');
      loadSessions();
    } catch (e) {
      onShowToast('Ошибка сохранения сессии', 'error');
    }
  };

  const totalTodayMinutes = sessions
    .filter(s => s.date === new Date().toISOString().split('T')[0])
    .reduce((sum, s) => sum + (s.duration || 0), 0);

  const totalAllTimeMinutes = sessions.reduce((sum, s) => sum + (s.duration || 0), 0);

  const progressPercent = Math.min(
    100,
    Math.max(0, ((totalDurationMinutes * 60 - remainingSeconds) / (totalDurationMinutes * 60)) * 100)
  );

  const subjectMap = new Map(subjects.map(s => [s.id, s]));
  const currentSubj = subjectMap.get(subjectId);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <span>Фокус-таймер Pomodoro</span>
            <span
              className="text-xs px-2.5 py-1 rounded-full font-bold"
              style={{
                backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light,
                color: theme === 'dark' ? accentOption.darkText : accentOption.text,
              }}
            >
              Фоновый режим
            </span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Таймер продолжает работать даже если вы перейдете в ChatGPT или закроете вкладку
          </p>
        </div>

        {/* Quick summary pill */}
        <div className="flex items-center gap-3 bg-white dark:bg-slate-900 px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Сегодня в фокусе</div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">{totalTodayMinutes} минут</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Pomodoro Clock Card */}
        <div className="lg:col-span-2 p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center justify-center text-center relative overflow-hidden">
          {/* Subtle glowing ambient background if active */}
          {isRunning && (
            <div
              className="absolute inset-0 pointer-events-none animate-pulse opacity-10"
              style={{
                background: `radial-gradient(circle, ${accentOption.primary} 0%, transparent 70%)`,
              }}
            />
          )}

          {/* Mode Tabs */}
          <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl mb-8 flex-wrap justify-center">
            <button
              onClick={() => setDuration(25, 'pomodoro')}
              style={
                totalDurationMinutes === 25 && mode === 'pomodoro'
                  ? {
                      backgroundColor: theme === 'dark' ? accentOption.darkLight : '#ffffff',
                      color: accentOption.primary,
                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                    }
                  : {}
              }
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                totalDurationMinutes !== 25 || mode !== 'pomodoro'
                  ? 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  : ''
              }`}
            >
              🎯 Помодоро (25м)
            </button>
            <button
              onClick={() => setDuration(50, 'pomodoro')}
              style={
                totalDurationMinutes === 50
                  ? {
                      backgroundColor: theme === 'dark' ? accentOption.darkLight : '#ffffff',
                      color: accentOption.primary,
                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                    }
                  : {}
              }
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                totalDurationMinutes !== 50
                  ? 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  : ''
              }`}
            >
              ⚡ Глубокий фокус (50м)
            </button>
            <button
              onClick={() => setDuration(5, 'shortBreak')}
              style={
                totalDurationMinutes === 5
                  ? {
                      backgroundColor: theme === 'dark' ? 'rgba(16,185,129,0.15)' : '#ffffff',
                      color: '#10b981',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                    }
                  : {}
              }
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                totalDurationMinutes !== 5
                  ? 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  : ''
              }`}
            >
              ☕ Перерыв (5м)
            </button>
            <button
              onClick={() => setDuration(15, 'longBreak')}
              style={
                totalDurationMinutes === 15
                  ? {
                      backgroundColor: theme === 'dark' ? 'rgba(139,92,246,0.15)' : '#ffffff',
                      color: '#8b5cf6',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                    }
                  : {}
              }
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                totalDurationMinutes !== 15
                  ? 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  : ''
              }`}
            >
              🧘 Отдых (15м)
            </button>
          </div>

          {/* Big Circular Clock Display */}
          <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center mb-8">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              {/* Background track */}
              <circle
                cx="50"
                cy="50"
                r="44"
                className="text-slate-100 dark:text-slate-800 stroke-current"
                strokeWidth="5"
                fill="transparent"
              />
              {/* Progress Ring */}
              <circle
                cx="50"
                cy="50"
                r="44"
                style={{
                  color:
                    mode === 'shortBreak'
                      ? '#10b981'
                      : mode === 'longBreak'
                      ? '#8b5cf6'
                      : accentOption.primary,
                }}
                className="transition-all duration-500 ease-linear stroke-current"
                strokeWidth="5.5"
                strokeDasharray="276.46"
                strokeDashoffset={276.46 - (276.46 * progressPercent) / 100}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>

            <div className="absolute flex flex-col items-center">
              <span className="text-5xl sm:text-6xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
                {formatTime()}
              </span>
              <div className="flex items-center gap-2 mt-2">
                {currentSubj ? (
                  <span
                    className="text-xs font-bold px-2.5 py-0.5 rounded-full text-white shadow-xs"
                    style={{ backgroundColor: currentSubj.color }}
                  >
                    {currentSubj.name}
                  </span>
                ) : (
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {mode === 'shortBreak' || mode === 'longBreak' ? 'Отдых' : 'Общая учеба'}
                  </span>
                )}
                <span
                  className={`w-2 h-2 rounded-full ${
                    isRunning ? 'bg-emerald-500 animate-ping' : 'bg-slate-400'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-4 mb-8">
            <button
              onClick={isRunning ? pauseTimer : startTimer}
              style={{
                backgroundColor: isRunning ? '#f59e0b' : accentOption.primary,
                boxShadow: `0 8px 20px ${isRunning ? 'rgba(245,158,11,0.3)' : accentOption.glow}`,
              }}
              className="py-4 px-10 rounded-2xl text-base font-extrabold flex items-center gap-3 text-white transition-all transform active:scale-95 cursor-pointer hover:brightness-110"
            >
              {isRunning ? (
                <>
                  <Pause className="w-5 h-5 fill-current" />
                  <span>Пауза</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" />
                  <span>Запустить таймер</span>
                </>
              )}
            </button>

            <button
              onClick={resetTimer}
              className="p-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-2xl transition-colors cursor-pointer"
              title="Сбросить таймер"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>

          {/* Subject selector and session notes in timer */}
          <div className="w-full max-w-md grid grid-cols-1 sm:grid-cols-2 gap-3 pt-6 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 text-left mb-1">
                Привязать предмет:
              </label>
              <select
                value={subjectId}
                onChange={e => setSubjectId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-hidden"
              >
                <option value="">Без привязки (Общее)</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 text-left mb-1">
                Цель сессии:
              </label>
              <input
                type="text"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Напр., конспект лекции 4..."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-hidden"
              />
            </div>
          </div>
        </div>

        {/* Right Sidebar: Sound Generator & History */}
        <div className="space-y-6">
          {/* Ambient Sound Focus Generator */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-2.5 mb-4">
              <div
                className="p-2 rounded-xl"
                style={{
                  backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light,
                  color: theme === 'dark' ? accentOption.darkText : accentOption.primary,
                }}
              >
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Фоновый шум (Web Audio)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Синтез аудио для глубокой концентрации
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-4">
              {[
                { id: 'off', label: 'Выкл', icon: VolumeX },
                { id: 'brown', label: 'Коричневый шум', icon: Volume2 },
                { id: 'pink', label: 'Розовый шум', icon: Volume2 },
                { id: 'rain', label: 'Шум дождя', icon: Volume2 },
              ].map(noise => {
                const Icon = noise.icon;
                const active = ambientNoise === noise.id;
                return (
                  <button
                    key={noise.id}
                    onClick={() => setAmbientNoise(noise.id as any)}
                    style={
                      active
                        ? {
                            backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light,
                            borderColor: accentOption.border,
                            color: theme === 'dark' ? accentOption.darkText : accentOption.text,
                          }
                        : {}
                    }
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                      active
                        ? 'border-2'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{noise.label}</span>
                  </button>
                );
              })}
            </div>

            {ambientNoise !== 'off' && (
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Громкость:</span>
                  <span>{Math.round(ambientVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="1"
                  step="0.05"
                  value={ambientVolume}
                  onChange={e => setAmbientVolume(parseFloat(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
            )}
          </div>

          {/* Quick Manual Log */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
              Ручная запись сессии
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Учились без таймера? Добавьте запись вручную
            </p>
            <button
              onClick={handleManualAdd}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Записать {totalDurationMinutes} мин в историю</span>
            </button>
          </div>

          {/* Session History */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                История сессий
              </h3>
              <span className="text-xs font-bold text-slate-500">
                Всего: {totalAllTimeMinutes} мин
              </span>
            </div>

            {loading ? (
              <div className="py-6 text-center text-xs text-slate-400">Загрузка...</div>
            ) : sessions.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                История сессий пуста. Завершите первый фокус-сеанс!
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {sessions.slice(0, 10).map(s => {
                  const subj = subjectMap.get(s.subjectId || '');
                  return (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/50 flex items-center justify-between gap-2"
                    >
                      <div className="overflow-hidden">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          {subj ? (
                            <span
                              className="text-[9px] font-bold px-1.5 py-0.5 rounded text-white"
                              style={{ backgroundColor: subj.color }}
                            >
                              {subj.name}
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                              Общая учеба
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400">{s.date}</span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {s.notes || `${s.duration} мин фокуса`}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          +{s.duration}м
                        </span>
                        <button
                          onClick={() => handleDeleteSession(s.id)}
                          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
