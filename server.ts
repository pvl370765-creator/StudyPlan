import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { db } from './server/db';
import { generateAIRecommendation, askAIAssistant } from './server/ai_service';
import { Task, Subject, StudySession, User } from './src/types';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Simple token/session extraction from Authorization header or query/header
  // In dev / preview, we support 'x-user-id' header or fallback to demo user
  const getUserId = (req: express.Request): string => {
    const authHeader = req.headers['x-user-id'] || req.headers['authorization'];
    if (typeof authHeader === 'string' && authHeader.trim()) {
      const clean = authHeader.replace(/^Bearer\s+/i, '').trim();
      if (clean) return clean;
    }
    // Fallback to first user in database
    const users = db.getUsers();
    return users[0]?.id || 'demo-user-123';
  };

  // ----------------------------------------------------
  // AUTH API
  // ----------------------------------------------------
  app.post('/api/auth/register', (req, res) => {
    try {
      const { username, email, name, password } = req.body;
      if (!username || !email) {
        return res.status(400).json({ error: 'Имя пользователя и Email обязательны' });
      }

      const existing = db.getUserByEmailOrUsername(username) || db.getUserByEmailOrUsername(email);
      if (existing) {
        return res.status(400).json({ error: 'Пользователь с таким именем или email уже существует' });
      }

      const newUser: User = {
        id: 'user-' + Math.random().toString(36).substring(2, 9),
        username: username.trim(),
        email: email.trim(),
        name: name?.trim() || username.trim(),
        avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(username)}`,
        createdAt: new Date().toISOString(),
      };

      db.createUser(newUser);
      // seed initial subjects for new user
      db.resetToDemoData(newUser.id);

      res.json({ success: true, user: newUser });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    try {
      const { identifier } = req.body;
      if (!identifier) {
        return res.status(400).json({ error: 'Введите имя пользователя или Email' });
      }

      const user = db.getUserByEmailOrUsername(identifier);
      if (!user) {
        return res.status(404).json({ error: 'Пользователь не найден. Проверьте данные или зарегистрируйтесь' });
      }

      res.json({ success: true, user });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/api/auth/me', (req, res) => {
    try {
      const userId = getUserId(req);
      const user = db.getUserById(userId) || db.getUsers()[0];
      if (!user) {
        return res.status(404).json({ error: 'Пользователь не найден' });
      }
      res.json({ user });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/api/auth/users', (req, res) => {
    res.json({ users: db.getUsers() });
  });

  // ----------------------------------------------------
  // SUBJECTS CRUD
  // ----------------------------------------------------
  app.get('/api/subjects', (req, res) => {
    const userId = getUserId(req);
    const subjects = db.getSubjects(userId);
    res.json({ subjects });
  });

  app.post('/api/subjects', (req, res) => {
    try {
      const userId = getUserId(req);
      const { name, color, description } = req.body;
      if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Название предмета обязательно' });
      }

      const newSubject: Subject = {
        id: 'subj-' + Math.random().toString(36).substring(2, 9),
        userId,
        name: name.trim(),
        color: color?.trim() || '#3B82F6',
        description: description?.trim() || '',
        createdAt: new Date().toISOString(),
      };

      db.createSubject(newSubject);
      res.status(201).json({ subject: newSubject });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put('/api/subjects/:id', (req, res) => {
    try {
      const userId = getUserId(req);
      const { id } = req.params;
      const { name, color, description } = req.body;

      const updated = db.updateSubject(id, userId, {
        ...(name !== undefined && { name: name.trim() }),
        ...(color !== undefined && { color: color.trim() }),
        ...(description !== undefined && { description: description.trim() }),
      });

      if (!updated) {
        return res.status(404).json({ error: 'Предмет не найден' });
      }

      res.json({ subject: updated });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete('/api/subjects/:id', (req, res) => {
    try {
      const userId = getUserId(req);
      const { id } = req.params;
      const { deleteTasks } = req.query;

      const deleted = db.deleteSubject(id, userId, deleteTasks === 'true');
      if (!deleted) {
        return res.status(404).json({ error: 'Предмет не найден' });
      }

      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ----------------------------------------------------
  // TASKS CRUD
  // ----------------------------------------------------
  app.get('/api/tasks', (req, res) => {
    try {
      const userId = getUserId(req);
      let tasks = db.getTasks(userId);

      const { subjectId, status, priority, search, deadlineFilter } = req.query;

      if (subjectId && typeof subjectId === 'string') {
        tasks = tasks.filter(t => t.subjectId === subjectId);
      }
      if (status && typeof status === 'string') {
        tasks = tasks.filter(t => t.status === status);
      }
      if (priority && typeof priority === 'string') {
        tasks = tasks.filter(t => t.priority === priority);
      }
      if (search && typeof search === 'string') {
        const q = search.toLowerCase().trim();
        const subjects = db.getSubjects(userId);
        const subjMap = new Map(subjects.map(s => [s.id, s.name.toLowerCase()]));

        tasks = tasks.filter(t => {
          const matchTitle = t.title.toLowerCase().includes(q);
          const matchDesc = (t.description || '').toLowerCase().includes(q);
          const matchSubj = (subjMap.get(t.subjectId) || '').includes(q);
          return matchTitle || matchDesc || matchSubj;
        });
      }

      const todayStr = new Date().toISOString().split('T')[0];
      if (deadlineFilter === 'today') {
        tasks = tasks.filter(t => t.deadline === todayStr);
      } else if (deadlineFilter === 'overdue') {
        tasks = tasks.filter(t => t.status !== 'Completed' && t.deadline && t.deadline < todayStr);
      } else if (deadlineFilter === 'upcoming') {
        tasks = tasks.filter(t => t.deadline && t.deadline > todayStr);
      }

      res.json({ tasks });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/api/tasks/:id', (req, res) => {
    try {
      const userId = getUserId(req);
      const { id } = req.params;
      const task = db.getTaskById(id, userId);
      if (!task) {
        return res.status(404).json({ error: 'Задача не найдена' });
      }
      res.json({ task });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/tasks', (req, res) => {
    try {
      const userId = getUserId(req);
      const { title, description, subjectId, deadline, priority, estimatedMinutes, status } = req.body;

      if (!title || !title.trim()) {
        return res.status(400).json({ error: 'Название задачи обязательно' });
      }

      const now = new Date().toISOString();
      const newTask: Task = {
        id: 'task-' + Math.random().toString(36).substring(2, 9),
        userId,
        subjectId: subjectId || '',
        title: title.trim(),
        description: description?.trim() || '',
        deadline: deadline || '',
        priority: priority || 'Medium',
        status: status || 'Todo',
        estimatedMinutes: Number(estimatedMinutes) || 30,
        createdAt: now,
        updatedAt: now,
        completedAt: status === 'Completed' ? now : null,
      };

      db.createTask(newTask);
      res.status(201).json({ task: newTask });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put('/api/tasks/:id', (req, res) => {
    try {
      const userId = getUserId(req);
      const { id } = req.params;
      const { title, description, subjectId, deadline, priority, estimatedMinutes, status } = req.body;

      const updated = db.updateTask(id, userId, {
        ...(title !== undefined && { title: title.trim() }),
        ...(description !== undefined && { description: description.trim() }),
        ...(subjectId !== undefined && { subjectId }),
        ...(deadline !== undefined && { deadline }),
        ...(priority !== undefined && { priority }),
        ...(estimatedMinutes !== undefined && { estimatedMinutes: Number(estimatedMinutes) }),
        ...(status !== undefined && { status }),
      });

      if (!updated) {
        return res.status(404).json({ error: 'Задача не найдена' });
      }

      res.json({ task: updated });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.patch('/api/tasks/:id/toggle', (req, res) => {
    try {
      const userId = getUserId(req);
      const { id } = req.params;
      const current = db.getTaskById(id, userId);
      if (!current) {
        return res.status(404).json({ error: 'Задача не найдена' });
      }

      const nextStatus = current.status === 'Completed' ? 'Todo' : 'Completed';
      const updated = db.updateTask(id, userId, { status: nextStatus });
      res.json({ task: updated });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete('/api/tasks/:id', (req, res) => {
    try {
      const userId = getUserId(req);
      const { id } = req.params;
      const deleted = db.deleteTask(id, userId);
      if (!deleted) {
        return res.status(404).json({ error: 'Задача не найдена' });
      }
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ----------------------------------------------------
  // STUDY SESSIONS API
  // ----------------------------------------------------
  app.get('/api/study-sessions', (req, res) => {
    const userId = getUserId(req);
    const sessions = db.getStudySessions(userId);
    res.json({ sessions });
  });

  app.post('/api/study-sessions', (req, res) => {
    try {
      const userId = getUserId(req);
      const { subjectId, duration, date, notes } = req.body;

      const newSession: StudySession = {
        id: 'sess-' + Math.random().toString(36).substring(2, 9),
        userId,
        subjectId: subjectId || '',
        duration: Number(duration) || 25,
        date: date || new Date().toISOString().split('T')[0],
        notes: notes?.trim() || '',
        createdAt: new Date().toISOString(),
      };

      db.createStudySession(newSession);
      res.status(201).json({ session: newSession });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete('/api/study-sessions/:id', (req, res) => {
    const userId = getUserId(req);
    const { id } = req.params;
    const deleted = db.deleteStudySession(id, userId);
    res.json({ success: deleted });
  });

  // ----------------------------------------------------
  // AI API
  // ----------------------------------------------------
  app.get('/api/ai/recommendation', async (req, res) => {
    try {
      const userId = getUserId(req);
      const result = await generateAIRecommendation(userId);
      res.json({
        ...result,
        generatedAt: new Date().toISOString(),
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const userId = getUserId(req);
      const { question } = req.body;
      if (!question || !question.trim()) {
        return res.status(400).json({ error: 'Вопрос не может быть пустым' });
      }

      const result = await askAIAssistant(userId, question.trim());
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/api/ai/history', (req, res) => {
    const userId = getUserId(req);
    const history = db.getAIConversations(userId);
    res.json({ history });
  });

  app.delete('/api/ai/history', (req, res) => {
    const userId = getUserId(req);
    db.clearAIConversations(userId);
    res.json({ success: true });
  });

  // ----------------------------------------------------
  // REAL STATS API (from SQLite/DataStore)
  // ----------------------------------------------------
  app.get('/api/stats', (req, res) => {
    try {
      const userId = getUserId(req);
      const tasks = db.getTasks(userId);
      const subjects = db.getSubjects(userId);
      const sessions = db.getStudySessions(userId);

      const todayStr = new Date().toISOString().split('T')[0];

      const totalTasks = tasks.length;
      const completedTasks = tasks.filter(t => t.status === 'Completed').length;
      const inProgressTasks = tasks.filter(t => t.status === 'In Progress').length;
      const overdueTasks = tasks.filter(t => t.status !== 'Completed' && t.deadline && t.deadline < todayStr).length;

      const progressPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
      const totalStudyMinutes = sessions.reduce((sum, s) => sum + (s.duration || 0), 0);

      const priorityCounts = {
        High: tasks.filter(t => t.priority === 'High').length,
        Medium: tasks.filter(t => t.priority === 'Medium').length,
        Low: tasks.filter(t => t.priority === 'Low').length,
      };

      const subjectStats = subjects.map(s => {
        const sTasks = tasks.filter(t => t.subjectId === s.id);
        const sCompleted = sTasks.filter(t => t.status === 'Completed').length;
        const sInProgress = sTasks.filter(t => t.status === 'In Progress').length;
        const sOverdue = sTasks.filter(t => t.status !== 'Completed' && t.deadline && t.deadline < todayStr).length;
        return {
          subjectId: s.id,
          subjectName: s.name,
          color: s.color,
          total: sTasks.length,
          completed: sCompleted,
          inProgress: sInProgress,
          overdue: sOverdue,
        };
      });

      // Daily completions over the last 7 days
      const dailyCompletions = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        
        const count = tasks.filter(t => t.completedAt && t.completedAt.startsWith(dateStr)).length;
        const sMinutes = sessions.filter(s => s.date === dateStr).reduce((sum, s) => sum + (s.duration || 0), 0);
        
        dailyCompletions.push({
          date: dateStr,
          count,
          studyMinutes: sMinutes,
        });
      }

      res.json({
        totalTasks,
        completedTasks,
        inProgressTasks,
        overdueTasks,
        progressPercentage,
        totalStudyMinutes,
        priorityCounts,
        subjectStats,
        dailyCompletions,
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ----------------------------------------------------
  // SEED & RESET API
  // ----------------------------------------------------
  app.post('/api/seed', (req, res) => {
    try {
      const userId = getUserId(req);
      db.resetToDemoData(userId);
      res.json({ success: true, message: 'Демо-данные успешно обновлены' });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ----------------------------------------------------
  // VITE MIDDLEWARE / STATIC ASSETS
  // ----------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudyAI Server is running on http://localhost:${PORT}`);
  });
}

startServer();
