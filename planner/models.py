from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone

class Subject(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='subjects')
    name = models.CharField(max_length=120, verbose_name="Название предмета")
    color = models.CharField(max_length=20, default='#3B82F6', verbose_name="Цвет")
    description = models.TextField(blank=True, verbose_name="Описание")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Дата создания")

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
    subject = models.ForeignKey(
        Subject, on_delete=models.SET_NULL, null=True, blank=True, related_name='tasks', verbose_name="Предмет"
    )
    title = models.CharField(max_length=255, verbose_name="Название задания")
    description = models.TextField(blank=True, verbose_name="Описание задания")
    deadline = models.DateField(null=True, blank=True, verbose_name="Дедлайн")
    priority = models.CharField(
        max_length=20, choices=Priority.choices, default=Priority.MEDIUM, verbose_name="Приоритет"
    )
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.TODO, verbose_name="Статус"
    )
    estimated_minutes = models.PositiveIntegerField(default=30, verbose_name="Примерное время (мин)")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Создано")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="Обновлено")
    completed_at = models.DateTimeField(null=True, blank=True, verbose_name="Выполнено в")

    class Meta:
        verbose_name = "Задание"
        verbose_name_plural = "Задания"
        ordering = ['deadline', '-priority', '-created_at']

    def __str__(self):
        return self.title

    @property
    def is_overdue(self):
        if self.status != self.Status.COMPLETED and self.deadline:
            return self.deadline < timezone.now().date()
        return False

    def save(self, *args, **kwargs):
        if self.status == self.Status.COMPLETED and not self.completed_at:
            self.completed_at = timezone.now()
        elif self.status != self.Status.COMPLETED:
            self.completed_at = None
        super().save(*args, **kwargs)


class StudySession(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='study_sessions')
    subject = models.ForeignKey(
        Subject, on_delete=models.SET_NULL, null=True, blank=True, related_name='study_sessions', verbose_name="Предмет"
    )
    duration = models.PositiveIntegerField(default=25, verbose_name="Длительность (мин)")
    date = models.DateField(default=timezone.now, verbose_name="Дата сессии")
    notes = models.TextField(blank=True, verbose_name="Заметки")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Записано")

    class Meta:
        verbose_name = "Учебная сессия"
        verbose_name_plural = "Учебные сессии"
        ordering = ['-date', '-created_at']

    def __str__(self):
        return f"{self.subject.name if self.subject else 'Общее'} ({self.duration} мин)"


class AIConversation(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='ai_conversations')
    question = models.TextField(verbose_name="Вопрос пользователя")
    answer = models.TextField(verbose_name="Ответ AI")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Дата запроса")

    class Meta:
        verbose_name = "Диалог с AI"
        verbose_name_plural = "История AI"
        ordering = ['-created_at']

    def __str__(self):
        return f"AI: {self.question[:40]}..."
