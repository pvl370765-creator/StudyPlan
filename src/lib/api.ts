import { User, Subject, Task, AIConversation, StudySession, DashboardStats, AIRecommendationResponse } from '../types';

let currentUserId: string = localStorage.getItem('studyai_user_id') || 'demo-user-123';

export function setApiUserId(id: string) {
  currentUserId = id;
  localStorage.setItem('studyai_user_id', id);
}

export function getApiUserId(): string {
  return currentUserId;
}

function getHeaders(): HeadersInit {
  return {
    'Content-Type': 'application/json',
    'x-user-id': currentUserId,
  };
}

// AUTH API
export async function apiLogin(identifier: string): Promise<{ success: boolean; user: User }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Ошибка входа');
  }
  const data = await res.json();
  setApiUserId(data.user.id);
  return data;
}

export async function apiRegister(username: string, email: string, name?: string): Promise<{ success: boolean; user: User }> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, name }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Ошибка регистрации');
  }
  const data = await res.json();
  setApiUserId(data.user.id);
  return data;
}

export async function apiGetMe(): Promise<User> {
  const res = await fetch('/api/auth/me', {
    headers: getHeaders(),
  });
  if (!res.ok) {
    throw new Error('Не удалось получить данные профиля');
  }
  const data = await res.json();
  return data.user;
}

export async function apiGetUsers(): Promise<User[]> {
  const res = await fetch('/api/auth/users');
  if (!res.ok) return [];
  const data = await res.json();
  return data.users || [];
}

// SUBJECTS API
export async function apiGetSubjects(): Promise<Subject[]> {
  const res = await fetch('/api/subjects', { headers: getHeaders() });
  const data = await res.json();
  return data.subjects || [];
}

export async function apiCreateSubject(name: string, color: string, description: string): Promise<Subject> {
  const res = await fetch('/api/subjects', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ name, color, description }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Ошибка создания предмета');
  }
  const data = await res.json();
  return data.subject;
}

export async function apiUpdateSubject(id: string, updates: Partial<Subject>): Promise<Subject> {
  const res = await fetch(`/api/subjects/${id}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(updates),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Ошибка обновления предмета');
  }
  const data = await res.json();
  return data.subject;
}

export async function apiDeleteSubject(id: string, deleteTasks: boolean = false): Promise<boolean> {
  const res = await fetch(`/api/subjects/${id}?deleteTasks=${deleteTasks}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  return res.ok;
}

// TASKS API
export async function apiGetTasks(params?: {
  subjectId?: string;
  status?: string;
  priority?: string;
  search?: string;
  deadlineFilter?: string;
}): Promise<Task[]> {
  const query = new URLSearchParams();
  if (params?.subjectId) query.set('subjectId', params.subjectId);
  if (params?.status) query.set('status', params.status);
  if (params?.priority) query.set('priority', params.priority);
  if (params?.search) query.set('search', params.search);
  if (params?.deadlineFilter) query.set('deadlineFilter', params.deadlineFilter);

  const res = await fetch(`/api/tasks?${query.toString()}`, { headers: getHeaders() });
  const data = await res.json();
  return data.tasks || [];
}

export async function apiCreateTask(taskData: Partial<Task>): Promise<Task> {
  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(taskData),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Ошибка создания задачи');
  }
  const data = await res.json();
  return data.task;
}

export async function apiUpdateTask(id: string, updates: Partial<Task>): Promise<Task> {
  const res = await fetch(`/api/tasks/${id}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(updates),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Ошибка обновления задачи');
  }
  const data = await res.json();
  return data.task;
}

export async function apiToggleTask(id: string): Promise<Task> {
  const res = await fetch(`/api/tasks/${id}/toggle`, {
    method: 'PATCH',
    headers: getHeaders(),
  });
  if (!res.ok) {
    throw new Error('Ошибка изменения статуса');
  }
  const data = await res.json();
  return data.task;
}

export async function apiDeleteTask(id: string): Promise<boolean> {
  const res = await fetch(`/api/tasks/${id}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  return res.ok;
}

// SESSIONS API
export async function apiGetStudySessions(): Promise<StudySession[]> {
  const res = await fetch('/api/study-sessions', { headers: getHeaders() });
  const data = await res.json();
  return data.sessions || [];
}

export async function apiCreateStudySession(session: Partial<StudySession>): Promise<StudySession> {
  const res = await fetch('/api/study-sessions', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(session),
  });
  if (!res.ok) throw new Error('Ошибка сохранения сессии');
  const data = await res.json();
  return data.session;
}

export async function apiDeleteStudySession(id: string): Promise<boolean> {
  const res = await fetch(`/api/study-sessions/${id}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  return res.ok;
}

// AI API
export async function apiGetAIRecommendation(): Promise<AIRecommendationResponse> {
  const res = await fetch('/api/ai/recommendation', { headers: getHeaders() });
  if (!res.ok) throw new Error('Ошибка получения AI рекомендации');
  return res.json();
}

export async function apiAskAI(question: string): Promise<{ answer: string; isFallback?: boolean }> {
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ question }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Ошибка запроса к AI');
  }
  return res.json();
}

export async function apiGetAIHistory(): Promise<AIConversation[]> {
  const res = await fetch('/api/ai/history', { headers: getHeaders() });
  const data = await res.json();
  return data.history || [];
}

export async function apiClearAIHistory(): Promise<boolean> {
  const res = await fetch('/api/ai/history', {
    method: 'DELETE',
    headers: getHeaders(),
  });
  return res.ok;
}

// STATS API
export async function apiGetStats(): Promise<DashboardStats> {
  const res = await fetch('/api/stats', { headers: getHeaders() });
  if (!res.ok) throw new Error('Ошибка загрузки статистики');
  return res.json();
}

// SEED DATA
export async function apiResetSeed(): Promise<{ success: boolean; message: string }> {
  const res = await fetch('/api/seed', {
    method: 'POST',
    headers: getHeaders(),
  });
  return res.json();
}
