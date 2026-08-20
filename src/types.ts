export type Priority = 'Low' | 'Medium' | 'High';
export type TaskStatus = 'Todo' | 'In Progress' | 'Completed';
export type Status = TaskStatus;

export interface User {
  id: string;
  username: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt: string;
}

export interface Subject {
  id: string;
  userId: string;
  name: string;
  color: string;
  description: string;
  createdAt: string;
}

export interface Task {
  id: string;
  userId: string;
  subjectId: string;
  title: string;
  description: string;
  deadline: string; // ISO string YYYY-MM-DD or YYYY-MM-DDTHH:mm
  priority: Priority;
  status: TaskStatus;
  estimatedMinutes: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string | null;
}

export interface AIConversation {
  id: string;
  userId: string;
  question: string;
  answer: string;
  createdAt: string;
}

export interface StudySession {
  id: string;
  userId: string;
  subjectId: string;
  duration: number; // in minutes
  date: string; // YYYY-MM-DD
  notes: string;
  createdAt: string;
}

export interface DashboardStats {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  progressPercentage: number;
  totalStudyMinutes: number;
  priorityCounts: {
    High: number;
    Medium: number;
    Low: number;
  };
  subjectStats: {
    subjectId: string;
    subjectName: string;
    color: string;
    total: number;
    completed: number;
    inProgress: number;
    overdue: number;
  }[];
  dailyCompletions: {
    date: string;
    count: number;
    studyMinutes: number;
  }[];
}

export interface AIRecommendationResponse {
  recommendation: string;
  focusSubject?: string;
  suggestedAction?: string;
  generatedAt: string;
  isFallback?: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  text: string;
}
