import { GoogleGenAI } from '@google/genai';
import { db } from './db';
import { Task, Subject, StudySession } from '../src/types';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function buildUserContext(userId: string): {
  userContextText: string;
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  inProgressTasks: number;
  subjects: Subject[];
  upcomingTasks: Task[];
  overdueList: Task[];
} {
  const subjects = db.getSubjects(userId);
  const tasks = db.getTasks(userId);
  const sessions = db.getStudySessions(userId);

  const subjectMap = new Map(subjects.map(s => [s.id, s.name]));

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  const completed = tasks.filter(t => t.status === 'Completed');
  const inProgress = tasks.filter(t => t.status === 'In Progress');
  const todo = tasks.filter(t => t.status === 'Todo');
  
  const overdueList = tasks.filter(t => {
    if (t.status === 'Completed') return false;
    if (!t.deadline) return false;
    return t.deadline < todayStr;
  });

  const upcomingList = tasks
    .filter(t => t.status !== 'Completed' && (!t.deadline || t.deadline >= todayStr))
    .sort((a, b) => (a.deadline || '').localeCompare(b.deadline || ''));

  const totalStudyMinutes = sessions.reduce((acc, s) => acc + (s.duration || 0), 0);

  const progressPct = tasks.length > 0 ? Math.round((completed.length / tasks.length) * 100) : 0;

  const lines: string[] = [];
  lines.push(`USER ACADEMIC PROFILE & CURRENT CONTEXT:`);
  lines.push(`Total Tasks: ${tasks.length} | Completed: ${completed.length} (${progressPct}%) | In Progress: ${inProgress.length} | Overdue: ${overdueList.length}`);
  lines.push(`Total Logged Study Time: ${totalStudyMinutes} minutes (${Math.round(totalStudyMinutes / 60 * 10) / 10} hours)`);
  lines.push(`\nSUBJECTS (${subjects.length}):`);
  subjects.forEach(s => {
    const subTasks = tasks.filter(t => t.subjectId === s.id);
    const subCompleted = subTasks.filter(t => t.status === 'Completed').length;
    lines.push(`- ${s.name}: ${subTasks.length} tasks (${subCompleted} completed), Desc: "${s.description || 'нет описания'}"`);
  });

  if (overdueList.length > 0) {
    lines.push(`\n⚠️ OVERDUE TASKS (${overdueList.length}):`);
    overdueList.forEach(t => {
      const subj = subjectMap.get(t.subjectId) || 'General';
      lines.push(`- [OVERDUE: ${t.deadline}] Subject: ${subj} | "${t.title}" | Priority: ${t.priority} | Est: ${t.estimatedMinutes}m | Status: ${t.status}`);
    });
  }

  lines.push(`\nUPCOMING & ACTIVE TASKS (${upcomingList.length}):`);
  upcomingList.slice(0, 10).forEach(t => {
    const subj = subjectMap.get(t.subjectId) || 'General';
    lines.push(`- [Deadline: ${t.deadline || 'None'}] Subject: ${subj} | "${t.title}" | Priority: ${t.priority} | Est: ${t.estimatedMinutes}m | Status: ${t.status}`);
  });

  if (completed.length > 0) {
    lines.push(`\nRECENTLY COMPLETED TASKS (${completed.length}):`);
    completed.slice(0, 5).forEach(t => {
      const subj = subjectMap.get(t.subjectId) || 'General';
      lines.push(`- Subject: ${subj} | "${t.title}"`);
    });
  }

  return {
    userContextText: lines.join('\n'),
    totalTasks: tasks.length,
    completedTasks: completed.length,
    overdueTasks: overdueList.length,
    inProgressTasks: inProgress.length,
    subjects,
    upcomingTasks: upcomingList,
    overdueList,
  };
}

export const SYSTEM_STUDY_PROMPT = `
Ты — StudyAI, высококвалифицированный персональный AI-консультант по учебе и академический ментор (VIBECODE Study Assistant).
Твоя главная цель — помогать студенту эффективно планировать время, расставлять приоритеты, готовиться к экзаменам и не выгорать.

КЛЮЧЕВЫЕ ПРАВИЛА:
1. ВСЕГДА опирайся на реальный контекст задач, предметов, дедлайнов и прогресса пользователя, переданный в запросе.
2. Не давай абстрактных бессмысленных советов вроде "просто учись усерднее". Давай конкретные, реалистичные шаги с таймингом (метод Pomodoro, блоки времени, декомпозиция).
3. Учитывай приоритеты (High, Medium, Low) и срочность (дедлайны, просроченные задания).
4. Если есть просроченные задачи, предложи как их закрыть без стресса.
5. Форматируй ответы красиво и четко с использованием Markdown заголовков (##), списков, жирного шрифта.
6. Отвечай на русском языке вежливо, ободряюще и конструктивно.
`;

export async function generateAIRecommendation(userId: string): Promise<{
  recommendation: string;
  focusSubject?: string;
  suggestedAction?: string;
  isFallback?: boolean;
}> {
  const context = buildUserContext(userId);
  const ai = getGeminiClient();

  if (!ai) {
    // Return structured intelligent analysis based on real database state even if key is not configured
    return generateSmartLocalRecommendation(context);
  }

  const prompt = `
Проанализируй текущий срез учебных данных пользователя и составь краткую, но максимально емкую и персонализированную рекомендацию для карточки на главном дашборде (Dashboard).

${context.userContextText}

ФОРМАТ ОТВЕТА:
Дай 2-3 четких абзаца:
1. Краткая оценка текущей нагрузки (какие предметы горят, сколько задач в фокусе).
2. Конкретное действие на сегодня (какую задачу взять первой, сколько минут выделить).
3. Мотивирующий совет по продуктивности.
`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_STUDY_PROMPT,
        temperature: 0.7,
      },
    });

    const text = response.text || '';
    if (text.trim()) {
      return {
        recommendation: text.trim(),
        focusSubject: context.upcomingTasks[0]?.subjectId || '',
        suggestedAction: 'Фокус на главных дедлайнах',
        isFallback: false,
      };
    }
  } catch (error) {
    console.error('Gemini API recommendation error:', error);
  }

  return generateSmartLocalRecommendation(context);
}

function generateSmartLocalRecommendation(context: ReturnType<typeof buildUserContext>): {
  recommendation: string;
  focusSubject?: string;
  suggestedAction?: string;
  isFallback: boolean;
} {
  const highPriorityUpcoming = context.upcomingTasks.filter(t => t.priority === 'High');
  const topTask = highPriorityUpcoming[0] || context.upcomingTasks[0];

  let text = '';

  if (context.overdueTasks > 0) {
    text = `У тебя обнаружено **${context.overdueTasks} просроченных задач**. Рекомендуется начать учебный день с их оперативной ликвидации (30–45 минут), чтобы освободить ментальный ресурс. После этого переключись на приоритетную задачу: *${topTask ? topTask.title : 'текущие занятия'}*.`;
  } else if (highPriorityUpcoming.length > 0) {
    text = `Сейчас в фокусе **${highPriorityUpcoming.length} задач с высоким приоритетом**. Главная задача на сегодня — *«${topTask.title}»* (расчетное время: ~${topTask.estimatedMinutes} мин). Посвяти ей 2 сфокусированных блока по 45 минут с 10-минутным перерывом.`;
  } else if (context.upcomingTasks.length > 0) {
    text = `Твой учебный процесс идет стабильно: выполнено **${context.completedTasks} из ${context.totalTasks} задач**. Ближайшая цель: *«${topTask.title}»*. Запланируй время для спокойного повторения материала.`;
  } else {
    text = `Все текущие задачи выполнены на 100%! Отличная работа. Самое время запланировать новые цели или провести глубокую сессию по профильному предмету.`;
  }

  return {
    recommendation: text,
    focusSubject: topTask?.subjectId,
    suggestedAction: topTask ? `Выполнить: ${topTask.title}` : 'Планирование',
    isFallback: true,
  };
}

export async function askAIAssistant(
  userId: string,
  userQuestion: string
): Promise<{ answer: string; isFallback?: boolean }> {
  const context = buildUserContext(userId);
  const ai = getGeminiClient();

  if (!ai) {
    // Inform user cleanly if key is absent or provide full contextual advice
    const localAnswer = `### ⚠️ AI-функция работает в автономном режиме
*(Для подключения полной генерации Gemini API убедитесь, что в переменных окружения настроен \`GEMINI_API_KEY\`)*

---

## Анализ вашего учебного плана
На основе сохраненных в SQLite данных:
- **Всего предметов:** ${context.subjects.length}
- **Активных задач:** ${context.upcomingTasks.length}
- **Просрочено:** ${context.overdueTasks}
- **Общий прогресс:** ${context.totalTasks > 0 ? Math.round((context.completedTasks / context.totalTasks) * 100) : 0}%

## Что сделать в первую очередь:
${
  context.overdueTasks > 0
    ? `1. Закрыть задолженность по задаче: **${context.overdueList[0]?.title}**.`
    : ''
}
${
  context.upcomingTasks.slice(0, 3).map((t, idx) => 
    `${idx + 1}. **${t.title}** (Приоритет: ${t.priority}, Дедлайн: ${t.deadline || 'не указан'}, ~${t.estimatedMinutes} мин)`
  ).join('\n') || '1. Добавьте новые задачи в планировщик, чтобы сформировать детальный график.'
}

## Совет по вашему запросу: «${userQuestion}»
Разбивайте крупные темы на 25-минутные блоки концентрации. Сосредоточьтесь сначала на предметах с наивысшим приоритетом, делая регулярные перерывы для лучшего закрепления в памяти.`;

    // Save to conversation history
    db.createAIConversation({
      id: 'conv-' + Math.random().toString(36).substring(2, 9),
      userId,
      question: userQuestion,
      answer: localAnswer,
      createdAt: new Date().toISOString(),
    });

    return { answer: localAnswer, isFallback: true };
  }

  const prompt = `
ВОПРОС СТУДЕНТА:
"${userQuestion}"

ДАННЫЕ И ТЕКУЩИЙ УЧЕБНЫЙ КОНТЕКСТ СТУДЕНТА:
${context.userContextText}

Ответь студенту структурированно, опираясь на его реальные задачи, дедлайны и предметы.
Используй четкие разделы:
## Анализ
## Что сделать сегодня / План действий
## Совет по продуктивности
`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_STUDY_PROMPT,
        temperature: 0.7,
      },
    });

    const answer = response.text || 'Извините, не удалось сформировать ответ. Пожалуйста, попробуйте еще раз.';

    // Save to conversation history
    db.createAIConversation({
      id: 'conv-' + Math.random().toString(36).substring(2, 9),
      userId,
      question: userQuestion,
      answer: answer,
      createdAt: new Date().toISOString(),
    });

    return { answer, isFallback: false };
  } catch (error: any) {
    console.error('Gemini Assistant Error:', error);
    const errorMessage = `AI временно недоступен. Проверьте подключение или API-настройки.\n\nТехнические детали: ${error?.message || 'Неизвестная ошибка'}`;
    return { answer: errorMessage, isFallback: true };
  }
}
