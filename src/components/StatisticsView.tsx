import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Clock,
  BookOpen,
  Calendar,
  Layers,
  Award
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { DashboardStats, Subject, Task, StudySession } from '../types';
import { apiGetStats, apiGetSubjects, apiGetTasks, apiGetStudySessions } from '../lib/api';
import { useTheme } from '../lib/theme';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
);

interface StatisticsViewProps {
  onShowToast: (text: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const StatisticsView: React.FC<StatisticsViewProps> = ({ onShowToast }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        setLoading(true);
        const [statsData, subjectsData, tasksData, sessionsData] = await Promise.all([
          apiGetStats(),
          apiGetSubjects(),
          apiGetTasks(),
          apiGetStudySessions(),
        ]);
        setStats(statsData);
        setSubjects(subjectsData);
        setTasks(tasksData);
        setSessions(sessionsData);
      } catch (e) {
        onShowToast('Не удалось загрузить статистику', 'error');
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  const textColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#334155' : '#E2E8F0';

  // 1. Subject Breakdown Chart Data
  const subjectNames = subjects.map(s => s.name);
  const subjectTotalTasks = subjects.map(s => tasks.filter(t => t.subjectId === s.id).length);
  const subjectCompletedTasks = subjects.map(
    s => tasks.filter(t => t.subjectId === s.id && t.status === 'Completed').length
  );

  const subjectChartData = {
    labels: subjectNames.length > 0 ? subjectNames : ['Нет предметов'],
    datasets: [
      {
        label: 'Всего задач',
        data: subjectTotalTasks.length > 0 ? subjectTotalTasks : [0],
        backgroundColor: '#93C5FD',
        borderRadius: 8,
      },
      {
        label: 'Выполнено',
        data: subjectCompletedTasks.length > 0 ? subjectCompletedTasks : [0],
        backgroundColor: '#3B82F6',
        borderRadius: 8,
      },
    ],
  };

  // 2. Priority Distribution Doughnut Chart Data
  const highPriority = tasks.filter(t => t.priority === 'High').length;
  const mediumPriority = tasks.filter(t => t.priority === 'Medium').length;
  const lowPriority = tasks.filter(t => t.priority === 'Low').length;

  const priorityChartData = {
    labels: ['Высокий (High)', 'Средний (Medium)', 'Низкий (Low)'],
    datasets: [
      {
        data: [highPriority, mediumPriority, lowPriority],
        backgroundColor: ['#EF4444', '#F59E0B', '#10B981'],
        borderWidth: 0,
      },
    ],
  };

  // 3. Weekly Activity / Completion trend by day
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split('T')[0];
  });

  const completionByDay = last7Days.map(day => {
    return tasks.filter(t => t.status === 'Completed' && t.completedAt?.startsWith(day)).length;
  });

  const dayLabels = last7Days.map(day => {
    const parts = day.split('-');
    return `${parts[2]}.${parts[1]}`;
  });

  const activityChartData = {
    labels: dayLabels,
    datasets: [
      {
        label: 'Задач выполнено',
        data: completionByDay,
        borderColor: '#6366F1',
        backgroundColor: 'rgba(99, 102, 241, 0.15)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#6366F1',
        pointRadius: 4,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: textColor,
          font: { size: 12 },
        },
      },
    },
    scales: {
      x: {
        ticks: { color: textColor },
        grid: { color: gridColor },
      },
      y: {
        ticks: { color: textColor, stepSize: 1 },
        grid: { color: gridColor },
      },
    },
  };

  const totalStudyHours = stats?.totalStudyMinutes
    ? (stats.totalStudyMinutes / 60).toFixed(1)
    : '0';

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Статистика и аналитика
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Наглядная аналитика учебной продуктивности, баланса предметов и динамики выполнения
        </p>
      </div>

      {/* Top 4 Stat Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Процент успеха</span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-blue-600 dark:text-blue-400">
            {stats?.progressPercentage ?? 0}%
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {stats?.completedTasks ?? 0} из {stats?.totalTasks ?? 0} закрыто
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Время учебы</span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {totalStudyHours} ч
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {stats?.totalStudyMinutes ?? 0} минут в фокусе
          </p>
        </div>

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
            {stats?.overdueTasks ? '🔴 Требуют закрытия' : 'Все дедлайны соблюдены'}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Дисциплины</span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
            {subjects.length}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Активных курсов
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Tasks by Subject */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Задачи по предметам
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Соотношение общего числа задач и выполненных
              </p>
            </div>
          </div>
          <div className="h-64">
            <Bar data={subjectChartData} options={chartOptions} />
          </div>
        </div>

        {/* Chart 2: Priority Breakdown */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Распределение по приоритетам
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Доля High, Medium и Low заданий
              </p>
            </div>
          </div>
          <div className="h-64 flex items-center justify-center">
            {tasks.length > 0 ? (
              <Doughnut
                data={priorityChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: { color: textColor },
                    },
                  },
                }}
              />
            ) : (
              <p className="text-xs text-slate-400">Нет данных о задачах</p>
            )}
          </div>
        </div>

        {/* Chart 3: Weekly Activity (Full width on large screens) */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Динамика выполнения за 7 дней
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Количество закрытых заданий по дням
              </p>
            </div>
          </div>
          <div className="h-64">
            <Line data={activityChartData} options={chartOptions} />
          </div>
        </div>
      </div>
    </div>
  );
};
