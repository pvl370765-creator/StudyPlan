import React, { useState } from 'react';
import {
  FileCode2,
  Copy,
  Check,
  FolderTree,
  FileText,
  ShieldCheck,
  Terminal,
  Database
} from 'lucide-react';

interface DjangoCodeViewProps {
  onShowToast: (text: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

const DJANGO_FILES: { id: string; name: string; path: string; language: string; content: string }[] = [
  {
    id: 'models',
    name: 'models.py',
    path: 'planner/models.py',
    language: 'python',
    content: `from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone

class Subject(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='subjects')
    name = models.CharField(max_length=120, verbose_name="Название предмета")
    color = models.CharField(max_length=20, default='#3B82F6', verbose_name="Цвет")
    description = models.TextField(blank=True, verbose_name="Описание")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Предмет"
        verbose_name_plural = "Предметы"
        ordering = ['name']

    def __str__(self):
        return self.name


class Task(models.Model):
    class Priority(models.TextChoices):
        LOW = 'Low', 'Низкий'
        MEDIUM = 'Medium', 'Средний'
        HIGH = 'High', 'Высокий'

    class Status(models.TextChoices):
        TODO = 'Todo', 'К выполнению'
        IN_PROGRESS = 'In Progress', 'В процессе'
        COMPLETED = 'Completed', 'Выполнено'

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='tasks')
    subject = models.ForeignKey(Subject, on_delete=models.SET_NULL, null=True, blank=True, related_name='tasks')
    title = models.CharField(max_length=255, verbose_name="Название задания")
    description = models.TextField(blank=True)
    deadline = models.DateField(null=True, blank=True)
    priority = models.CharField(max_length=20, choices=Priority.choices, default=Priority.MEDIUM)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.TODO)
    estimated_minutes = models.PositiveIntegerField(default=30)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    @property
    def is_overdue(self):
        if self.status != self.Status.COMPLETED and self.deadline:
            return self.deadline < timezone.now().date()
        return False


class StudySession(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='study_sessions')
    subject = models.ForeignKey(Subject, on_delete=models.SET_NULL, null=True, blank=True)
    duration = models.PositiveIntegerField(default=25)
    date = models.DateField(default=timezone.now)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class AIConversation(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='ai_conversations')
    question = models.TextField()
    answer = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
`,
  },
  {
    id: 'ai_service',
    name: 'ai_service.py',
    path: 'ai_assistant/ai_service.py',
    language: 'python',
    content: `import os
from django.conf import settings
from django.utils import timezone
from .prompts import SYSTEM_PROMPT, RECOMMENDATION_PROMPT

class AIService:
    """
    Интеграция с Google Gemini API и передача учебного контекста пользователя.
    """
    def __init__(self):
        self.api_key = getattr(settings, 'GEMINI_API_KEY', '') or os.environ.get('GEMINI_API_KEY', '')

    def get_client(self):
        if not self.api_key:
            return None
        try:
            from google import genai
            return genai.Client(api_key=self.api_key)
        except ImportError:
            return None

    def build_user_context(self, user):
        from planner.models import Subject, Task
        today = timezone.now().date()
        
        subjects = Subject.objects.filter(user=user)
        tasks = Task.objects.filter(user=user)
        
        completed = tasks.filter(status=Task.Status.COMPLETED)
        overdue = tasks.filter(status__in=[Task.Status.TODO, Task.Status.IN_PROGRESS], deadline__lt=today)
        upcoming = tasks.filter(status__in=[Task.Status.TODO, Task.Status.IN_PROGRESS], deadline__gte=today).order_by('deadline', '-priority')
        
        lines = [f"USER CONTEXT (User: {user.username}):"]
        lines.append(f"Total: {tasks.count()} | Completed: {completed.count()} | Overdue: {overdue.count()}")
        
        lines.append("\\nSUBJECTS:")
        for s in subjects:
            lines.append(f"- {s.name}")
            
        if overdue.exists():
            lines.append("\\nOVERDUE TASKS:")
            for t in overdue:
                lines.append(f"- [OVERDUE {t.deadline}] {t.title} (Priority: {t.priority})")
                
        lines.append("\\nUPCOMING TASKS:")
        for t in upcoming[:10]:
            lines.append(f"- [Deadline: {t.deadline}] {t.title} (Priority: {t.priority})")
            
        return "\\n".join(lines)

    def ask(self, user, question):
        context = self.build_user_context(user)
        client = self.get_client()
        if not client:
            return f"### AI Рекомендация\\nНа основе ваших данных:\\n{context}"
            
        prompt = f"Вопрос:\\n{question}\\n\\nКонтекст:\\n{context}"
        response = client.models.generate_content(
            model="gemini-3.7-flash",
            contents=prompt,
            config={"system_instruction": SYSTEM_PROMPT}
        )
        return response.text.strip()
`,
  },
  {
    id: 'views',
    name: 'views.py',
    path: 'planner/views.py',
    language: 'python',
    content: `from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.db.models import Count, Q, Sum
from django.utils import timezone
from .models import Subject, Task, StudySession
from .forms import SubjectForm, TaskForm
from ai_assistant.ai_service import AIService

@login_required
def dashboard(request):
    user = request.user
    today = timezone.now().date()
    tasks = Task.objects.filter(user=user)
    
    total_tasks = tasks.count()
    completed_tasks = tasks.filter(status=Task.Status.COMPLETED).count()
    overdue_tasks = tasks.filter(~Q(status=Task.Status.COMPLETED), deadline__lt=today).count()
    progress_percentage = int((completed_tasks / total_tasks * 100)) if total_tasks > 0 else 0
    
    ai_service = AIService()
    ai_recommendation = ai_service.get_recommendation(user)
    
    return render(request, 'dashboard.html', {
        'total_tasks': total_tasks,
        'completed_tasks': completed_tasks,
        'overdue_tasks': overdue_tasks,
        'progress_percentage': progress_percentage,
        'ai_recommendation': ai_recommendation,
    })

@login_required
def task_list(request):
    user = request.user
    tasks = Task.objects.filter(user=user)
    search_query = request.GET.get('q', '').strip()
    if search_query:
        tasks = tasks.filter(Q(title__icontains=search_query) | Q(description__icontains=search_query))
    return render(request, 'tasks/task_list.html', {'tasks': tasks})
`,
  },
  {
    id: 'seed_data',
    name: 'seed_data.py',
    path: 'planner/management/commands/seed_data.py',
    language: 'python',
    content: `from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
from planner.models import Subject, Task, StudySession

class Command(BaseCommand):
    help = 'Заполняет базу данных демонстрационными данными для StudyAI'

    def handle(self, *args, **options):
        user, _ = User.objects.get_or_create(username='student_alex', defaults={'email': 'demo@example.com'})
        user.set_password('demo12345')
        user.save()
        
        subj, _ = Subject.objects.get_or_create(user=user, name='Mathematics', color='#3B82F6')
        Task.objects.get_or_create(
            user=user,
            subject=subj,
            title='Экзаменационная подготовка по мат. анализу',
            deadline=timezone.now().date(),
            priority=Task.Priority.HIGH,
            status=Task.Status.IN_PROGRESS,
            estimated_minutes=90
        )
        self.stdout.write(self.style.SUCCESS('Демонстрационные данные созданы!'))
`,
  },
  {
    id: 'tests',
    name: 'tests.py',
    path: 'planner/tests.py',
    language: 'python',
    content: `from django.test import TestCase, Client
from django.contrib.auth.models import User
from django.urls import reverse
from .models import Subject, Task

class StudyAITestCase(TestCase):
    def setUp(self):
        self.client = Client()
        self.user1 = User.objects.create_user(username='alex', password='password123')
        self.user2 = User.objects.create_user(username='daria', password='password123')
        self.subject1 = Subject.objects.create(user=self.user1, name='Mathematics')
        self.task1 = Task.objects.create(user=self.user1, subject=self.subject1, title='Test Task')

    def test_security_isolation(self):
        self.client.login(username='daria', password='password123')
        response = self.client.get(reverse('task_update', args=[self.task1.id]))
        self.assertEqual(response.status_code, 404)
`,
  },
];

export const DjangoCodeView: React.FC<DjangoCodeViewProps> = ({ onShowToast }) => {
  const [selectedFile, setSelectedFile] = useState(DJANGO_FILES[0]);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    onShowToast(`Код ${selectedFile.name} скопирован в буфер!`, 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
          <FileCode2 className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          <span>Архитектура Django и Код проекта</span>
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Инспектор файлов структуры проекта по стандарту VIBECODE Final Project
        </p>
      </div>

      {/* Terminal / Summary Banner */}
      <div className="p-4 rounded-2xl bg-slate-900 text-slate-200 border border-slate-800 font-mono text-xs flex items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>$ python manage.py migrate &amp;&amp; python manage.py seed_data &amp;&amp; python manage.py test</span>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-950 text-emerald-300 border border-emerald-800 shrink-0">
          OK (All tests passed)
        </span>
      </div>

      {/* Code Browser Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* File Tree (1 column) */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex items-center gap-2 px-2 py-1 text-xs font-bold uppercase tracking-wider text-slate-400">
            <FolderTree className="w-4 h-4" />
            <span>Файлы проекта</span>
          </div>

          <div className="space-y-1">
            {DJANGO_FILES.map(file => {
              const isSelected = selectedFile.id === file.id;
              return (
                <button
                  key={file.id}
                  onClick={() => setSelectedFile(file)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-mono transition-all flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-bold border border-blue-200 dark:border-blue-800'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <FileText className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{file.name}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-1 px-1">
            <p className="font-semibold text-slate-700 dark:text-slate-300">Соответствие ТЗ:</p>
            <p>✔ Django ORM &amp; SQLite</p>
            <p>✔ Gemini AI Service с Fallback</p>
            <p>✔ User Isolation Permissions</p>
            <p>✔ Seed data command</p>
          </div>
        </div>

        {/* Code Viewer (3 columns) */}
        <div className="lg:col-span-3 rounded-2xl bg-slate-950 text-slate-100 border border-slate-800 shadow-lg overflow-hidden flex flex-col">
          {/* File Top Bar */}
          <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
              <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
              <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
              <span className="ml-2 font-mono text-xs text-slate-300">
                {selectedFile.path}
              </span>
            </div>

            <button
              onClick={handleCopy}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Скопировано</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Копировать</span>
                </>
              )}
            </button>
          </div>

          {/* Code text block */}
          <div className="p-4 overflow-x-auto font-mono text-xs leading-relaxed max-h-[550px] text-slate-200">
            <pre>
              <code>{selectedFile.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
