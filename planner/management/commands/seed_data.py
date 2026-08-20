from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
from planner.models import Subject, Task, StudySession, AIConversation

class Command(BaseCommand):
    help = 'Заполняет базу данных демонстрационными данными для StudyAI'

    def handle(self, *args, **options):
        self.stdout.write('Загрузка демонстрационных данных StudyAI...')
        
        user, created = User.objects.get_or_create(
            username='student_alex',
            defaults={
                'email': 'demo@example.com',
                'first_name': 'Алексей',
                'last_name': 'Смирнов',
            }
        )
        if created:
            user.set_password('demo12345')
            user.save()
            self.stdout.write(self.style.SUCCESS(f'Создан пользователь: demo@example.com / demo12345'))
        else:
            self.stdout.write(f'Пользователь {user.username} уже существует, дополняем данные...')

        # Subjects
        subjects_data = [
            {'name': 'Mathematics', 'color': '#3B82F6', 'description': 'Высшая математика, матанализ и линейная алгебра'},
            {'name': 'Physics', 'color': '#8B5CF6', 'description': 'Общая физика, механика, оптика и лабораторные работы'},
            {'name': 'History', 'color': '#F59E0B', 'description': 'Всемирная история и история науки'},
            {'name': 'Programming', 'color': '#10B981', 'description': 'Python, Django, базы данных и алгоритмы'},
        ]

        subj_map = {}
        for s_data in subjects_data:
            s, _ = Subject.objects.get_or_create(user=user, name=s_data['name'], defaults=s_data)
            subj_map[s.name] = s

        today = timezone.now().date()

        # Tasks
        tasks_data = [
            {
                'title': 'Экзаменационная подготовка по мат. анализу',
                'subject': subj_map['Mathematics'],
                'description': 'Повторить интегралы, дифференциальные уравнения и формулу Тейлора. Решить 10 типовых билетов.',
                'deadline': today,
                'priority': Task.Priority.HIGH,
                'status': Task.Status.IN_PROGRESS,
                'estimated_minutes': 90,
            },
            {
                'title': 'Решить задачи по квантовой механике',
                'subject': subj_map['Physics'],
                'description': 'Задачник Иродова, глава 4, номера 4.12 - 4.25 с подробным выводом формул.',
                'deadline': today + timedelta(days=1),
                'priority': Task.Priority.MEDIUM,
                'status': Task.Status.TODO,
                'estimated_minutes': 60,
            },
            {
                'title': 'Разработать REST API и AI-сервис в Django',
                'subject': subj_map['Programming'],
                'description': 'Настроить сериализаторы, permissions, интеграцию с Gemini AI и написать unit-тесты.',
                'deadline': today + timedelta(days=3),
                'priority': Task.Priority.HIGH,
                'status': Task.Status.IN_PROGRESS,
                'estimated_minutes': 120,
            },
            {
                'title': 'Прочитать главу 5 и составить конспект',
                'subject': subj_map['History'],
                'description': 'Эпоха Просвещения и ключевые философские концепции XVIII века.',
                'deadline': today - timedelta(days=1), # Overdue
                'priority': Task.Priority.MEDIUM,
                'status': Task.Status.TODO,
                'estimated_minutes': 45,
            },
            {
                'title': 'Решить расчетно-графическую работу №2',
                'subject': subj_map['Mathematics'],
                'description': 'Исследование функции и построение асимптот графиков.',
                'deadline': today - timedelta(days=1),
                'priority': Task.Priority.HIGH,
                'status': Task.Status.COMPLETED,
                'estimated_minutes': 80,
            },
            {
                'title': 'Настроить схему SQLite и модели данных',
                'subject': subj_map['Programming'],
                'description': 'Создать модели Subject, Task, StudySession и AIConversation с внешними ключами.',
                'deadline': today - timedelta(days=2),
                'priority': Task.Priority.MEDIUM,
                'status': Task.Status.COMPLETED,
                'estimated_minutes': 50,
            },
        ]

        for t_data in tasks_data:
            Task.objects.get_or_create(user=user, title=t_data['title'], defaults=t_data)

        # Study sessions
        StudySession.objects.get_or_create(
            user=user,
            subject=subj_map['Mathematics'],
            duration=60,
            date=today,
            defaults={'notes': 'Повторил теорию пределов и первые 5 задач билетов'}
        )
        StudySession.objects.get_or_create(
            user=user,
            subject=subj_map['Programming'],
            duration=90,
            date=today - timedelta(days=1),
            defaults={'notes': 'Реализовал логику авторизации и CRUD операций для задач'}
        )

        self.stdout.write(self.style.SUCCESS('Демонстрационные данные успешно созданы!'))
