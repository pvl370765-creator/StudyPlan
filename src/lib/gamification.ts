// Gamification, XP, Streaks and Leveling system

export interface UserLevel {
  level: number;
  title: string;
  minXp: number;
  maxXp: number;
  badge: string;
}

export const LEVELS: UserLevel[] = [
  { level: 1, title: 'Абитуриент', minXp: 0, maxXp: 150, badge: '🌱' },
  { level: 2, title: 'Студент-новичок', minXp: 150, maxXp: 350, badge: '📘' },
  { level: 3, title: 'Практикант', minXp: 350, maxXp: 650, badge: '⚡' },
  { level: 4, title: 'Мастер фокуса', minXp: 650, maxXp: 1100, badge: '🎯' },
  { level: 5, title: 'Бакалавр продуктивности', minXp: 1100, maxXp: 1700, badge: '🎓' },
  { level: 6, title: 'Магистр концентрации', minXp: 1700, maxXp: 2500, badge: '🏆' },
  { level: 7, title: 'Академический титан', minXp: 2500, maxXp: 3600, badge: '👑' },
  { level: 8, title: 'Архимаг знаний', minXp: 3600, maxXp: 5000, badge: '🔮' },
];

export function getUserGamificationStats(completedTasksCount: number, studyMinutes: number) {
  // Base XP: 35 XP per completed task + 2 XP per study minute + bonus from localStorage
  const extraBonusXp = parseInt(localStorage.getItem('study_user_xp') || '0', 10);
  const totalXp = completedTasksCount * 35 + studyMinutes * 2 + extraBonusXp;

  // Determine level
  let currentLevel = LEVELS[0];
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (totalXp >= LEVELS[i].minXp) {
      currentLevel = LEVELS[i];
      break;
    }
  }

  const levelProgress = Math.min(
    100,
    Math.max(0, Math.round(((totalXp - currentLevel.minXp) / (currentLevel.maxXp - currentLevel.minXp)) * 100))
  );

  // Daily Streak
  const lastActiveDate = localStorage.getItem('study_last_active_date');
  let currentStreak = parseInt(localStorage.getItem('study_current_streak') || '1', 10);
  const today = new Date().toISOString().split('T')[0];

  if (!lastActiveDate) {
    localStorage.setItem('study_last_active_date', today);
    localStorage.setItem('study_current_streak', '1');
    currentStreak = 1;
  } else if (lastActiveDate !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (lastActiveDate === yesterdayStr) {
      currentStreak += 1;
    } else {
      currentStreak = 1;
    }
    localStorage.setItem('study_last_active_date', today);
    localStorage.setItem('study_current_streak', currentStreak.toString());
  }

  return {
    totalXp,
    level: currentLevel.level,
    title: currentLevel.title,
    badge: currentLevel.badge,
    minXp: currentLevel.minXp,
    maxXp: currentLevel.maxXp,
    levelProgress,
    streak: Math.max(1, currentStreak),
  };
}
