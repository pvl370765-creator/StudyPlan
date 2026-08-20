import os
from django.conf import settings
from django.utils import timezone
from .prompts import SYSTEM_PROMPT, RECOMMENDATION_PROMPT

class AIService:
    """
    Service for interacting with AI (Google Gemini API) with robust fallback handling.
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
        from planner.models import Subject, Task, StudySession
        today = timezone.now().date()
        
        subjects = Subject.objects.filter(user=user)
        tasks = Task.objects.filter(user=user)
        sessions = StudySession.objects.filter(user=user)
        
        completed = tasks.filter(status=Task.Status.COMPLETED)
        overdue = tasks.filter(status__in=[Task.Status.TODO, Task.Status.IN_PROGRESS], deadline__lt=today)
        upcoming = tasks.filter(status__in=[Task.Status.TODO, Task.Status.IN_PROGRESS], deadline__gte=today).order_by('deadline', '-priority')
        
        lines = [f"USER CONTEXT (User: {user.username}):"]
        lines.append(f"Total tasks: {tasks.count()} | Completed: {completed.count()} | Overdue: {overdue.count()}")
        
        lines.append("\nSUBJECTS:")
        for s in subjects:
            lines.append(f"- {s.name} ({s.description or 'No description'})")
            
        if overdue.exists():
            lines.append("\nOVERDUE TASKS:")
            for t in overdue:
                lines.append(f"- [OVERDUE {t.deadline}] {t.subject.name if t.subject else 'General'}: {t.title} (Priority: {t.priority}, Est: {t.estimated_minutes}m)")
                
        lines.append("\nUPCOMING TASKS:")
        for t in upcoming[:10]:
            lines.append(f"- [Deadline: {t.deadline}] {t.subject.name if t.subject else 'General'}: {t.title} (Priority: {t.priority}, Est: {t.estimated_minutes}m)")
            
        return "\n".join(lines)

    def get_recommendation(self, user):
        context = self.build_user_context(user)
        client = self.get_client()
        
        if not client:
            return self._get_smart_local_recommendation(user)
            
        try:
            prompt = f"{RECOMMENDATION_PROMPT}\n\n{context}"
            response = client.models.generate_content(
                model="gemini-3.7-flash",
                contents=prompt,
            )
            if response and response.text:
                return response.text.strip()
        except Exception as e:
            print(f"AI Recommendation error: {e}")
            
        return self._get_smart_local_recommendation(user)

    def ask(self, user, question):
        context = self.build_user_context(user)
        client = self.get_client()
        
        if not client:
            return (
                "### ⚠️ AI-сервис работает в автономном режиме\n"
                "*(Для использования полного Gemini API задайте переменную окружения `GEMINI_API_KEY`)*\n\n"
                f"## Анализ вашего запроса: «{question}»\n"
                f"На основе ваших данных:\n{context}\n\n"
                "## Рекомендация\n"
                "1. Сфокусируйтесь на задачах с высоким приоритетом.\n"
                "2. Используйте таймер Pomodoro: 25 минут работы + 5 минут отдыха."
            )
            
        try:
            prompt = f"Вопрос пользователя:\n{question}\n\nКонтекст пользователя:\n{context}"
            response = client.models.generate_content(
                model="gemini-3.7-flash",
                contents=prompt,
                config={
                    "system_instruction": SYSTEM_PROMPT
                }
            )
            if response and response.text:
                return response.text.strip()
        except Exception as e:
            return f"AI временно недоступен. Проверьте подключение или API-настройки.\n(Ошибка: {e})"
            
        return "Не удалось получить ответ от AI. Пожалуйста, попробуйте еще раз."

    def _get_smart_local_recommendation(self, user):
        from planner.models import Task
        today = timezone.now().date()
        overdue_count = Task.objects.filter(user=user, status__in=[Task.Status.TODO, Task.Status.IN_PROGRESS], deadline__lt=today).count()
        high_priority = Task.objects.filter(user=user, priority=Task.Priority.HIGH, status__in=[Task.Status.TODO, Task.Status.IN_PROGRESS]).first()
        
        if overdue_count > 0:
            return f"У вас есть **{overdue_count} просроченных задач**. Рекомендуется начать день с закрытия задолженностей (30–45 минут). Затем переходите к текущим задачам."
        elif high_priority:
            return f"Главный приоритет на сегодня — задача **«{high_priority.title}»** по предмету {high_priority.subject.name if high_priority.subject else 'Основной курс'}. Выделите на нее 2 блока по 45 минут."
        else:
            return "У вас отличный темп! Все горящие задачи закрыты. Самое время повторить пройденный материал или запланировать цели на следующую неделю."
