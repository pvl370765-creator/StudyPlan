from django.contrib import admin
from .models import Subject, Task, StudySession, AIConversation

@admin.register(Subject)
class SubjectAdmin(admin.ModelAdmin):
    list_display = ('name', 'user', 'color', 'created_at')
    list_filter = ('user', 'created_at')
    search_fields = ('name', 'description', 'user__username')
    ordering = ('name',)

@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'subject', 'deadline', 'priority', 'status', 'estimated_minutes', 'completed_at')
    list_filter = ('status', 'priority', 'subject', 'user', 'deadline')
    search_fields = ('title', 'description', 'subject__name', 'user__username')
    ordering = ('deadline', '-priority')

@admin.register(StudySession)
class StudySessionAdmin(admin.ModelAdmin):
    list_display = ('subject', 'user', 'duration', 'date', 'created_at')
    list_filter = ('date', 'subject', 'user')
    search_fields = ('notes', 'subject__name', 'user__username')
    ordering = ('-date',)

@admin.register(AIConversation)
class AIConversationAdmin(admin.ModelAdmin):
    list_display = ('user', 'question_preview', 'created_at')
    list_filter = ('user', 'created_at')
    search_fields = ('question', 'answer', 'user__username')
    ordering = ('-created_at',)

    def question_preview(self, obj):
        return obj.question[:50] + '...' if len(obj.question) > 50 else obj.question
    question_preview.short_description = "Вопрос"
