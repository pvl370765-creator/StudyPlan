import fs from 'fs';
import path from 'path';
import { User, Subject, Task, AIConversation, StudySession } from '../src/types';

interface DatabaseSchema {
  users: User[];
  subjects: Subject[];
  tasks: Task[];
  aiConversations: AIConversation[];
  studySessions: StudySession[];
}

const DB_FILE = path.join(process.cwd(), 'data_store.json');

const INITIAL_DEMO_USER_ID = 'demo-user-123';

function getInitialData(): DatabaseSchema {
  const now = new Date();
  
  // Calculate relative dates
  const todayStr = now.toISOString().split('T')[0];
  
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const in3Days = new Date(now);
  in3Days.setDate(in3Days.getDate() + 3);
  const in3DaysStr = in3Days.toISOString().split('T')[0];

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  const in5Days = new Date(now);
  in5Days.setDate(in5Days.getDate() + 5);
  const in5DaysStr = in5Days.toISOString().split('T')[0];

  const initialSubjects: Subject[] = [
    {
      id: 'subj-math',
      userId: INITIAL_DEMO_USER_ID,
      name: 'Mathematics',
      color: '#3B82F6', // Blue
      description: 'Высшая математика, математический анализ, линейная алгебра и теория вероятностей',
      createdAt: new Date(now.getTime() - 86400000 * 10).toISOString(),
    },
    {
      id: 'subj-physics',
      userId: INITIAL_DEMO_USER_ID,
      name: 'Physics',
      color: '#8B5CF6', // Purple
      description: 'Общая физика, механика, электродинамика и лабораторные работы',
      createdAt: new Date(now.getTime() - 86400000 * 9).toISOString(),
    },
    {
      id: 'subj-history',
      userId: INITIAL_DEMO_USER_ID,
      name: 'History',
      color: '#F59E0B', // Amber
      description: 'Всемирная история и история науки, подготовка эссе и докладов',
      createdAt: new Date(now.getTime() - 86400000 * 8).toISOString(),
    },
    {
      id: 'subj-prog',
      userId: INITIAL_DEMO_USER_ID,
      name: 'Programming',
      color: '#10B981', // Emerald
      description: 'Python, Django, базы данных, алгоритмы и веб-разработка',
      createdAt: new Date(now.getTime() - 86400000 * 7).toISOString(),
    },
  ];

  const initialTasks: Task[] = [
    {
      id: 'task-1',
      userId: INITIAL_DEMO_USER_ID,
      subjectId: 'subj-math',
      title: 'Экзаменационная подготовка по мат. анализу',
      description: 'Повторить интегралы, дифференциальные уравнения и формулу Тейлора. Решить 10 типовых билетов.',
      deadline: todayStr,
      priority: 'High',
      status: 'In Progress',
      estimatedMinutes: 90,
      createdAt: new Date(now.getTime() - 86400000 * 3).toISOString(),
      updatedAt: new Date(now.getTime() - 86400000 * 1).toISOString(),
      completedAt: null,
    },
    {
      id: 'task-2',
      userId: INITIAL_DEMO_USER_ID,
      subjectId: 'subj-physics',
      title: 'Решить задачи по квантовой механике',
      description: 'Задачник Иродова, глава 4, номера 4.12 - 4.25 с подробным выводом формул.',
      deadline: tomorrowStr,
      priority: 'Medium',
      status: 'Todo',
      estimatedMinutes: 60,
      createdAt: new Date(now.getTime() - 86400000 * 2).toISOString(),
      updatedAt: new Date(now.getTime() - 86400000 * 2).toISOString(),
      completedAt: null,
    },
    {
      id: 'task-3',
      userId: INITIAL_DEMO_USER_ID,
      subjectId: 'subj-prog',
      title: 'Разработать REST API и AI-сервис в Django',
      description: 'Настроить сериализаторы, permissions, интеграцию с Gemini AI и написать unit-тесты.',
      deadline: in3DaysStr,
      priority: 'High',
      status: 'In Progress',
      estimatedMinutes: 120,
      createdAt: new Date(now.getTime() - 86400000 * 4).toISOString(),
      updatedAt: new Date(now.getTime() - 86400000 * 1).toISOString(),
      completedAt: null,
    },
    {
      id: 'task-4',
      userId: INITIAL_DEMO_USER_ID,
      subjectId: 'subj-history',
      title: 'Прочитать главу 5 и составить конспект',
      description: 'Эпоха Просвещения и ключевые философские концепции XVIII века.',
      deadline: yesterdayStr, // Overdue intentionally for demonstration
      priority: 'Medium',
      status: 'Todo',
      estimatedMinutes: 45,
      createdAt: new Date(now.getTime() - 86400000 * 5).toISOString(),
      updatedAt: new Date(now.getTime() - 86400000 * 5).toISOString(),
      completedAt: null,
    },
    {
      id: 'task-5',
      userId: INITIAL_DEMO_USER_ID,
      subjectId: 'subj-math',
      title: 'Решить расчетно-графическую работу №2',
      description: 'Исследование функции и построение асимптот графиков.',
      deadline: yesterdayStr,
      priority: 'High',
      status: 'Completed',
      estimatedMinutes: 80,
      createdAt: new Date(now.getTime() - 86400000 * 6).toISOString(),
      updatedAt: new Date(now.getTime() - 86400000 * 1).toISOString(),
      completedAt: new Date(now.getTime() - 86400000 * 1).toISOString(),
    },
    {
      id: 'task-6',
      userId: INITIAL_DEMO_USER_ID,
      subjectId: 'subj-prog',
      title: 'Настроить схему SQLite и модели данных',
      description: 'Создать модели Subject, Task, StudySession и AIConversation с внешними ключами.',
      deadline: yesterdayStr,
      priority: 'Medium',
      status: 'Completed',
      estimatedMinutes: 50,
      createdAt: new Date(now.getTime() - 86400000 * 7).toISOString(),
      updatedAt: new Date(now.getTime() - 86400000 * 2).toISOString(),
      completedAt: new Date(now.getTime() - 86400000 * 2).toISOString(),
    },
    {
      id: 'task-7',
      userId: INITIAL_DEMO_USER_ID,
      subjectId: 'subj-history',
      title: 'Подготовить доклад о промышленной революции',
      description: 'Слайды презентации + тезисы для выступления на 7 минут.',
      deadline: in5DaysStr,
      priority: 'Low',
      status: 'Todo',
      estimatedMinutes: 40,
      createdAt: new Date(now.getTime() - 86400000 * 2).toISOString(),
      updatedAt: new Date(now.getTime() - 86400000 * 2).toISOString(),
      completedAt: null,
    },
    {
      id: 'task-8',
      userId: INITIAL_DEMO_USER_ID,
      subjectId: 'subj-physics',
      title: 'Лабораторная работа по интерференции света',
      description: 'Обработать результаты измерений колец Ньютона и рассчитать погрешности.',
      deadline: new Date(now.getTime() - 86400000 * 2).toISOString().split('T')[0],
      priority: 'Low',
      status: 'Completed',
      estimatedMinutes: 60,
      createdAt: new Date(now.getTime() - 86400000 * 8).toISOString(),
      updatedAt: new Date(now.getTime() - 86400000 * 3).toISOString(),
      completedAt: new Date(now.getTime() - 86400000 * 3).toISOString(),
    }
  ];

  const initialSessions: StudySession[] = [
    {
      id: 'sess-1',
      userId: INITIAL_DEMO_USER_ID,
      subjectId: 'subj-math',
      duration: 60,
      date: todayStr,
      notes: 'Повторил теорию пределов и первые 5 задач билетов',
      createdAt: new Date(now.getTime() - 3600000 * 3).toISOString(),
    },
    {
      id: 'sess-2',
      userId: INITIAL_DEMO_USER_ID,
      subjectId: 'subj-prog',
      duration: 90,
      date: yesterdayStr,
      notes: 'Реализовал логику авторизации и CRUD операций для задач',
      createdAt: new Date(now.getTime() - 86400000 - 3600000 * 2).toISOString(),
    },
    {
      id: 'sess-3',
      userId: INITIAL_DEMO_USER_ID,
      subjectId: 'subj-physics',
      duration: 45,
      date: new Date(now.getTime() - 86400000 * 2).toISOString().split('T')[0],
      notes: 'Разобрал уравнения Шредингера для одномерной потенциальной ямы',
      createdAt: new Date(now.getTime() - 86400000 * 2).toISOString(),
    }
  ];

  const initialAiConversations: AIConversation[] = [
    {
      id: 'conv-1',
      userId: INITIAL_DEMO_USER_ID,
      question: 'У меня завтра дедлайн по задачам физики и подготовка к экзамену по математике. Как лучше распределить 3 часа времени?',
      answer: `## Анализ текущей ситуации
У вас запланирована важная задача по **Mathematics** (*Экзаменационная подготовка*, статус *В процессе*, высокий приоритет) и задача по **Physics** (*Решить задачи*, дедлайн завтра, средний приоритет). Также есть 1 просроченная задача по истории.

## Рекомендуемый план на 3 часа (180 минут)

1. **Блок 1 (0–75 мин) — Математический анализ (Высший приоритет)**
   - 50 мин: Решение типовых экзаменационных билетов №1–5.
   - 10 мин: Короткий перерыв (техника Помодоро).
   - 15 мин: Разбор ошибок и закрепление сложных формул.

2. **Блок 2 (80–140 мин) — Задачи по физике (Дедлайн завтра)**
   - 45 мин: Решение ключевых номеров 4.12–4.18 из задачника Иродова.
   - 15 мин: Финальная проверка оформления и формул.

3. **Блок 3 (145–180 мин) — Быстрый спринт по истории**
   - 25 мин: Чтение главы 5 и тезисный конспект для закрытия задолженности.
   - 10 мин: Подведение итогов дня и планирование следующего шага.

## Совет
Сохраняйте ритм: 25 минут интенсивного фокуса без отвлечения на смартфон и 5 минут отдыха между сессиями. Это повысит усвоение формул на 40%!`,
      createdAt: new Date(now.getTime() - 86400000 * 1).toISOString(),
    }
  ];

  return {
    users: [
      {
        id: INITIAL_DEMO_USER_ID,
        username: 'student_alex',
        email: 'demo@example.com',
        name: 'Алексей Смирнов',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        createdAt: new Date(now.getTime() - 86400000 * 30).toISOString(),
      },
    ],
    subjects: initialSubjects,
    tasks: initialTasks,
    aiConversations: initialAiConversations,
    studySessions: initialSessions,
  };
}

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed.users && parsed.tasks && parsed.subjects) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Could not read existing database file, initializing defaults:', e);
    }
    const initial = getInitialData();
    this.saveDirect(initial);
    return initial;
  }

  private saveDirect(data: DatabaseSchema) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to write database file:', e);
    }
  }

  public save() {
    this.saveDirect(this.data);
  }

  public resetToDemoData(userId?: string) {
    const fresh = getInitialData();
    if (!userId || userId === INITIAL_DEMO_USER_ID) {
      this.data = fresh;
    } else {
      // Re-seed for specific user
      const user = this.data.users.find(u => u.id === userId);
      const userTasks = fresh.tasks.map(t => ({ ...t, id: 't-' + Math.random().toString(36).substring(2, 9), userId }));
      const userSubjs = fresh.subjects.map(s => ({ ...s, id: 's-' + Math.random().toString(36).substring(2, 9), userId }));
      // map subject IDs
      const subjMap = new Map();
      fresh.subjects.forEach((s, idx) => {
        subjMap.set(s.id, userSubjs[idx].id);
      });
      userTasks.forEach(t => {
        if (subjMap.has(t.subjectId)) {
          t.subjectId = subjMap.get(t.subjectId);
        }
      });
      const userSess = fresh.studySessions.map(s => ({
        ...s,
        id: 'sess-' + Math.random().toString(36).substring(2, 9),
        userId,
        subjectId: subjMap.get(s.subjectId) || userSubjs[0].id
      }));

      this.data.subjects = this.data.subjects.filter(s => s.userId !== userId).concat(userSubjs);
      this.data.tasks = this.data.tasks.filter(t => t.userId !== userId).concat(userTasks);
      this.data.studySessions = this.data.studySessions.filter(s => s.userId !== userId).concat(userSess);
    }
    this.save();
    return this.data;
  }

  // Users
  public getUsers(): User[] {
    return this.data.users;
  }

  public getUserById(id: string): User | undefined {
    return this.data.users.find(u => u.id === id);
  }

  public getUserByEmailOrUsername(identifier: string): User | undefined {
    const lower = identifier.toLowerCase().trim();
    return this.data.users.find(u => u.email.toLowerCase() === lower || u.username.toLowerCase() === lower);
  }

  public createUser(user: User): User {
    this.data.users.push(user);
    this.save();
    return user;
  }

  // Subjects
  public getSubjects(userId: string): Subject[] {
    return this.data.subjects.filter(s => s.userId === userId);
  }

  public getSubjectById(id: string, userId: string): Subject | undefined {
    return this.data.subjects.find(s => s.id === id && s.userId === userId);
  }

  public createSubject(subject: Subject): Subject {
    this.data.subjects.push(subject);
    this.save();
    return subject;
  }

  public updateSubject(id: string, userId: string, updates: Partial<Subject>): Subject | null {
    const idx = this.data.subjects.findIndex(s => s.id === id && s.userId === userId);
    if (idx === -1) return null;
    this.data.subjects[idx] = { ...this.data.subjects[idx], ...updates };
    this.save();
    return this.data.subjects[idx];
  }

  public deleteSubject(id: string, userId: string, deleteRelatedTasks: boolean = false): boolean {
    const initialLen = this.data.subjects.length;
    this.data.subjects = this.data.subjects.filter(s => !(s.id === id && s.userId === userId));
    if (this.data.subjects.length === initialLen) return false;

    if (deleteRelatedTasks) {
      this.data.tasks = this.data.tasks.filter(t => !(t.subjectId === id && t.userId === userId));
    } else {
      // Reassign to another subject or general
      const remaining = this.data.subjects.find(s => s.userId === userId);
      const fallbackId = remaining ? remaining.id : '';
      this.data.tasks.forEach(t => {
        if (t.subjectId === id && t.userId === userId) {
          t.subjectId = fallbackId;
        }
      });
    }
    this.save();
    return true;
  }

  // Tasks
  public getTasks(userId: string): Task[] {
    return this.data.tasks.filter(t => t.userId === userId);
  }

  public getTaskById(id: string, userId: string): Task | undefined {
    return this.data.tasks.find(t => t.id === id && t.userId === userId);
  }

  public createTask(task: Task): Task {
    this.data.tasks.push(task);
    this.save();
    return task;
  }

  public updateTask(id: string, userId: string, updates: Partial<Task>): Task | null {
    const idx = this.data.tasks.findIndex(t => t.id === id && t.userId === userId);
    if (idx === -1) return null;
    
    const current = this.data.tasks[idx];
    const newStatus = updates.status !== undefined ? updates.status : current.status;
    let completedAt = current.completedAt;
    
    if (newStatus === 'Completed' && current.status !== 'Completed') {
      completedAt = new Date().toISOString();
    } else if (newStatus !== 'Completed') {
      completedAt = null;
    }

    this.data.tasks[idx] = {
      ...current,
      ...updates,
      completedAt,
      updatedAt: new Date().toISOString(),
    };
    this.save();
    return this.data.tasks[idx];
  }

  public deleteTask(id: string, userId: string): boolean {
    const initialLen = this.data.tasks.length;
    this.data.tasks = this.data.tasks.filter(t => !(t.id === id && t.userId === userId));
    const deleted = this.data.tasks.length < initialLen;
    if (deleted) this.save();
    return deleted;
  }

  // Study Sessions
  public getStudySessions(userId: string): StudySession[] {
    return this.data.studySessions.filter(s => s.userId === userId);
  }

  public createStudySession(session: StudySession): StudySession {
    this.data.studySessions.push(session);
    this.save();
    return session;
  }

  public deleteStudySession(id: string, userId: string): boolean {
    const initialLen = this.data.studySessions.length;
    this.data.studySessions = this.data.studySessions.filter(s => !(s.id === id && s.userId === userId));
    const deleted = this.data.studySessions.length < initialLen;
    if (deleted) this.save();
    return deleted;
  }

  // AI Conversations
  public getAIConversations(userId: string): AIConversation[] {
    return this.data.aiConversations
      .filter(c => c.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public createAIConversation(conv: AIConversation): AIConversation {
    this.data.aiConversations.push(conv);
    this.save();
    return conv;
  }

  public clearAIConversations(userId: string): void {
    this.data.aiConversations = this.data.aiConversations.filter(c => c.userId !== userId);
    this.save();
  }
}

export const db = new Database();
