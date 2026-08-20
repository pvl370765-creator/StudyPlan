import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  ArrowRight,
  TrendingUp,
  Plus,
  BookOpen,
  Calendar,
  Flame,
  Timer,
  Play,
  Pause,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';
import { useStudyTimer } from '../lib/timerContext';
import { playTaskCompleteSound } from '../lib/sound';
import { getUserGamificationStats } from '../lib/gamification';
import {
  apiGetStats,
  apiGetTasks,
  apiGetSubjects,
  apiToggleTask,
} from '../lib/api';
import { DashboardStats, Task, Subject } from '../types';
import { NavigationTab } from './Sidebar';

interface DashboardProps {
  onNavigate: (tab: NavigationTab) => void;
  onOpenNewTask: () => void;
  onOpenNewSubject: () => void;
  onShowToast: (text: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onNavigate,
  onOpenNewTask,
  onShowToast,
}) => {
  const { user } = useAuth();
  const { theme, accentOption } = useTheme();
  const { isRunning, startTimer, pauseTimer, formatTime } = useStudyTimer();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [upcomingTasks, setUpcomingTasks] = useState<Task[]>([]);
  const [overdueTasks, setOverdueTasks] = useState<Task[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [statsData, tasksData, subjectsData] = await Promise.all([
        apiGetStats(),
        apiGetTasks(),
        apiGetSubjects(),
      ]);

      setStats(statsData);
      setSubjects(subjectsData);

      const todayStr = new Date().toISOString().split('T')[0];

      const overdue = tasksData.filter(
        t => t.status !== 'Completed' && t.deadline && t.deadline < todayStr
      );
      setOverdueTasks(overdue);

      const upcoming = tasksData
        .filter(t => t.status !== 'Completed' && (!t.deadline || t.deadline >= todayStr))
        .sort((a, b) => (a.deadline || '').localeCompare(b.deadline || ''))
        .slice(0, 6);
      setUpcomingTasks(upcoming);
    } catch (e) {
      console.error('Failed to load dashboard data:', e);
      onShowToast('Не удалось загрузить данные дашборда', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [user?.id]);

  const handleToggleTask = async (taskId: string) => {
    try {
      const updated = await apiToggleTask(taskId);
      if (updated.status === 'Completed') {
        playTaskCompleteSound();
        confetti({
          particleCount: 60,
          spread: 60,
          origin: { y: 0.8 },
        });
        onShowToast(`Задание «${updated.title}» выполнено! +35 XP 🎉`, 'success');
      } else {
        onShowToast(`Задание возвращено в работу`, 'info');
      }
      loadDashboardData();
    } catch (e) {
      onShowToast('Ошибка изменения статуса задачи', 'error');
    }
  };

  const subjectMap = new Map(subjects.map(s => [s.id, s]));

  const formatDeadline = (deadline: string) => {
    if (!deadline) return 'Без срока';
    const today = new Date().toISOString().split('T')[0];
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const tomorrow = d.toISOString().split('T')[0];

    if (deadline === today) return 'Сегодня';
    if (deadline === tomorrow) return 'Завтра';
    if (deadline < today) return 'Просрочено';

    const parts = deadline.split('-');
    if (parts.length === 3) {
      return `${parts[2]}.${parts[1]}.${parts[0]}`;
    }
    return deadline;
  };

  const gameStats = getUserGamificationStats(
    stats?.completedTasks || 0,
    stats?.totalStudyMinutes || 0
  );

  return (
    <div className="space-y-6 pb-12">
      {/* Welcome Banner with Gamification Level & Streak */}
      <div
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8 text-white transition-all duration-300"
        style={{
          background: `linear-gradient(135deg, ${accentOption.from}, ${accentOption.to})`,
          boxShadow: `0 12px 30px ${accentOption.glow}`,
        }}
      >
        {/* Decorative background glow */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold text-white flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                <span>Ударный режим: {gameStats.streak} дн. подряд</span>
              </span>

              <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold text-white flex items-center gap-1.5">
                <span>{gameStats.badge}</span>
                <span>Уровень {gameStats.level}: {gameStats.title}</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight mb-2">
              С возвращением, {user?.name || user?.username || 'Студент'}! 👋
            </h1>
            <p className="text-white/90 text-sm max-w-xl">
              {stats?.overdueTasks && stats.overdueTasks > 0
                ? `Внимание: у вас ${stats.overdueTasks} просроченных задач. Рекомендуем начать с них!`
                : 'Все учебные задачи структурированы. Готовы запустить таймер фокуса?'}
            </p>

            {/* Level XP Bar */}
            <div className="mt-4 max-w-md">
              <div className="flex items-center justify-between text-xs text-white/90 font-bold mb-1.5">
                <span>Прогресс уровня {gameStats.level}</span>
                <span>{gameStats.totalXp} XP ({gameStats.levelProgress}%)</span>
              </div>
              <div className="w-full h-2.5 bg-black/20 rounded-full overflow-hidden p-0.5 backdrop-blur-xs">
                <div
                  className="h-full bg-gradient-to-r from-amber-300 to-emerald-300 rounded-full transition-all duration-700"
                  style={{ width: `${Math.max(5, gameStats.levelProgress)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Quick Actions & Live Mini-Timer on Banner */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
            {/* Quick Timer Launcher */}
            <div className="p-3.5 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center text-white font-mono text-sm font-bold">
                  <Timer className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] text-white/80 font-medium">Фокус-таймер</div>
                  <div className="text-sm font-extrabold font-mono text-white">
                    {formatTime()}
                  </div>
                </div>
              </div>
              <button
                onClick={isRunning ? pauseTimer : startTimer}
                style={{ color: accentOption.primary }}
                className="py-1.5 px-3 bg-white hover:bg-white/90 rounded-xl text-xs font-extrabold shadow-sm transition-all cursor-pointer flex items-center gap-1"
              >
                {isRunning ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Пауза</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Старт</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={onOpenNewTask}
                style={{ color: accentOption.primary }}
                className="flex-1 px-4 py-2.5 bg-white hover:bg-white/90 font-bold rounded-xl text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Задание</span>
              </button>
              <button
                onClick={() => onNavigate('sessions')}
                className="px-4 py-2.5 bg-white/20 hover:bg-white/30 backdrop-blur-md text-white font-bold rounded-xl text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Timer className="w-4 h-4" />
                <span>Таймер</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Overdue alert banner if any */}
      {overdueTasks.length > 0 && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Обнаружено {overdueTasks.length} просроченных заданий
              </h4>
              <p className="text-xs text-rose-700 dark:text-rose-400">
                Задания с прошедшим дедлайном требуют скорейшего внимания.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('tasks')}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shrink-0 cursor-pointer shadow-xs"
          >
            Разобрать
          </button>
        </div>
      )}

      {/* 5 Key Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Total Tasks */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Всего задач</span>
            <div
              className="p-2 rounded-xl"
              style={{
                backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light,
                color: theme === 'dark' ? accentOption.darkText : accentOption.primary,
              }}
            >
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {stats?.totalTasks ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            В {subjects.length} предметах
          </p>
        </div>

        {/* Completed */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Выполнено</span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {stats?.completedTasks ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Успешно сдано
          </p>
        </div>

        {/* In Progress */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">В процессе</span>
            <div
              className="p-2 rounded-xl"
              style={{
                backgroundColor: theme === 'dark' ? accentOption.darkLight : accentOption.light,
                color: theme === 'dark' ? accentOption.darkText : accentOption.primary,
              }}
            >
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div
            className="text-2xl sm:text-3xl font-extrabold"
            style={{ color: accentOption.primary }}
          >
            {stats?.inProgressTasks ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            В активной работе
          </p>
        </div>

        {/* Overdue */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Просрочено</span>
            <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-rose-600 dark:text-rose-400">
            {stats?.overdueTasks ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {stats?.overdueTasks ? '🔴 Требует внимания' : 'Нет задолженностей'}
          </p>
        </div>

        {/* Total Focus Time */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Время фокуса</span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Timer className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400">
            {stats?.totalStudyMinutes ?? 0} мин
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Суммарно в таймере
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              Общий прогресс сессии (Study Progress)
            </span>
          </div>
          <span
            className="text-sm font-extrabold"
            style={{ color: accentOption.primary }}
          >
            {stats?.progressPercentage ?? 0}% ({stats?.completedTasks ?? 0} из {stats?.totalTasks ?? 0})
          </span>
        </div>

        <div className="w-full h-3.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-200 dark:border-slate-700">
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{
              width: `${Math.max(stats?.progressPercentage ?? 0, 3)}%`,
              background: `linear-gradient(90deg, ${accentOption.from}, ${accentOption.to})`,
            }}
          />
        </div>
      </div>

      {/* Nearest / Upcoming Tasks Block */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Ближайшие задания
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Задачи, требующие первоочередного внимания
            </p>
          </div>
          <button
            onClick={() => onNavigate('tasks')}
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Все задания ({stats?.totalTasks ?? 0})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {upcomingTasks.length === 0 ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2 opacity-80" />
            <p className="text-base font-bold text-slate-800 dark:text-slate-200">
              Все актуальные задания выполнены!
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
              Самое время добавить новые или отдохнуть.
            </p>
            <button
              onClick={onOpenNewTask}
              style={{
                backgroundColor: accentOption.primary,
                boxShadow: `0 4px 14px ${accentOption.glow}`,
              }}
              className="px-5 py-2.5 hover:brightness-110 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              + Создать задание
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {upcomingTasks.map(task => {
              const subj = subjectMap.get(task.subjectId);
              const isOverdue = task.deadline && task.deadline < new Date().toISOString().split('T')[0];

              let priorityColor = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300';
              if (task.priority === 'High') {
                priorityColor = 'bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800';
              } else if (task.priority === 'Medium') {
                priorityColor = 'bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800';
              }

              return (
                <div
                  key={task.id}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between gap-3 transition-all shadow-2xs"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <button
                      onClick={() => handleToggleTask(task.id)}
                      className="w-6 h-6 rounded-lg border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center transition-colors shrink-0 cursor-pointer bg-white dark:bg-slate-800"
                      title="Отметить выполненным"
                    >
                      {task.status === 'Completed' && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 fill-emerald-500" />
                      )}
                    </button>

                    <div className="truncate">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        {subj && (
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-md text-white shrink-0 shadow-2xs"
                            style={{ backgroundColor: subj.color }}
                          >
                            {subj.name}
                          </span>
                        )}
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${priorityColor}`}>
                          {task.priority}
                        </span>
                        {isOverdue && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-rose-500 text-white">
                            🔴 Просрочено
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {task.title}
                      </h4>
                      {task.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {task.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                      {formatDeadline(task.deadline)}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      ~{task.estimatedMinutes} мин
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
