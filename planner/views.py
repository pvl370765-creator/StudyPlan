from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib.auth import login, logout
from django.contrib.auth.forms import UserCreationForm, AuthenticationForm
from django.contrib import messages
from django.db.models import Count, Q, Sum
from django.utils import timezone
from django.http import JsonResponse
from .models import Subject, Task, StudySession
from .forms import SubjectForm, TaskForm, StudySessionForm
from ai_assistant.ai_service import AIService

def home(request):
    if request.user.is_authenticated:
        return redirect('dashboard')
    return render(request, 'home.html')

def user_register(request):
    if request.user.is_authenticated:
        return redirect('dashboard')
    if request.method == 'POST':
        form = UserCreationForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)
            messages.success(request, f'Добро пожаловать в StudyAI, {user.username}!')
            return redirect('dashboard')
        else:
            messages.error(request, 'Пожалуйста, исправьте ошибки при регистрации.')
    else:
        form = UserCreationForm()
    return render(request, 'registration/register.html', {'form': form})

def user_login(request):
    if request.user.is_authenticated:
        return redirect('dashboard')
    if request.method == 'POST':
        form = AuthenticationForm(request, data=request.POST)
        if form.is_valid():
            user = form.get_user()
            login(request, user)
            messages.success(request, f'С возвращением, {user.username}!')
            return redirect('dashboard')
        else:
            messages.error(request, 'Неверное имя пользователя или пароль.')
    else:
        form = AuthenticationForm()
    return render(request, 'registration/login.html', {'form': form})

def user_logout(request):
    logout(request)
    messages.info(request, 'Вы успешно вышли из системы.')
    return redirect('home')

@login_required
def profile(request):
    user_tasks = Task.objects.filter(user=request.user)
    completed_count = user_tasks.filter(status=Task.Status.COMPLETED).count()
    total_count = user_tasks.count()
    total_study_minutes = StudySession.objects.filter(user=request.user).aggregate(total=Sum('duration'))['total'] or 0
    
    return render(request, 'profile.html', {
        'total_tasks': total_count,
        'completed_tasks': completed_count,
        'total_study_minutes': total_study_minutes,
        'subjects_count': Subject.objects.filter(user=request.user).count(),
    })

@login_required
def dashboard(request):
    user = request.user
    today = timezone.now().date()
    
    tasks = Task.objects.filter(user=user)
    total_tasks = tasks.count()
    completed_tasks = tasks.filter(status=Task.Status.COMPLETED).count()
    in_progress_tasks = tasks.filter(status=Task.Status.IN_PROGRESS).count()
    overdue_tasks = tasks.filter(~Q(status=Task.Status.COMPLETED), deadline__lt=today).count()
    
    progress_percentage = int((completed_tasks / total_tasks * 100)) if total_tasks > 0 else 0
    
    upcoming_tasks = tasks.filter(
        ~Q(status=Task.Status.COMPLETED)
    ).order_by('deadline', '-priority')[:5]
    
    # AI Recommendation
    ai_service = AIService()
    ai_recommendation = ai_service.get_recommendation(user)
    
    context = {
        'total_tasks': total_tasks,
        'completed_tasks': completed_tasks,
        'in_progress_tasks': in_progress_tasks,
        'overdue_tasks': overdue_tasks,
        'progress_percentage': progress_percentage,
        'upcoming_tasks': upcoming_tasks,
        'ai_recommendation': ai_recommendation,
    }
    return render(request, 'dashboard.html', context)

@login_required
def task_list(request):
    user = request.user
    today = timezone.now().date()
    tasks = Task.objects.filter(user=user)
    
    # Search
    search_query = request.GET.get('q', '').strip()
    if search_query:
        tasks = tasks.filter(
            Q(title__icontains=search_query) |
            Q(description__icontains=search_query) |
            Q(subject__name__icontains=search_query)
        )
    
    # Filters
    subject_id = request.GET.get('subject')
    if subject_id:
        tasks = tasks.filter(subject_id=subject_id)
        
    status_filter = request.GET.get('status')
    if status_filter:
        tasks = tasks.filter(status=status_filter)
        
    priority_filter = request.GET.get('priority')
    if priority_filter:
        tasks = tasks.filter(priority=priority_filter)
        
    deadline_filter = request.GET.get('deadline')
    if deadline_filter == 'today':
        tasks = tasks.filter(deadline=today)
    elif deadline_filter == 'overdue':
        tasks = tasks.filter(~Q(status=Task.Status.COMPLETED), deadline__lt=today)
    elif deadline_filter == 'upcoming':
        tasks = tasks.filter(deadline__gt=today)

    subjects = Subject.objects.filter(user=user)
    
    return render(request, 'tasks/task_list.html', {
        'tasks': tasks,
        'subjects': subjects,
        'search_query': search_query,
        'current_subject': subject_id,
        'current_status': status_filter,
        'current_priority': priority_filter,
        'current_deadline': deadline_filter,
    })

@login_required
def task_create(request):
    if request.method == 'POST':
        form = TaskForm(request.POST, user=request.user)
        if form.is_valid():
            task = form.save(commit=False)
            task.user = request.user
            task.save()
            messages.success(request, 'Задание успешно создано!')
            return redirect('task_list')
    else:
        form = TaskForm(user=request.user)
    return render(request, 'tasks/task_form.html', {'form': form, 'title': 'Создать задание'})

@login_required
def task_update(request, pk):
    task = get_object_or_404(Task, pk=pk, user=request.user)
    if request.method == 'POST':
        form = TaskForm(request.POST, instance=task, user=request.user)
        if form.is_valid():
            form.save()
            messages.success(request, 'Задание успешно обновлено!')
            return redirect('task_list')
    else:
        form = TaskForm(instance=task, user=request.user)
    return render(request, 'tasks/task_form.html', {'form': form, 'title': 'Редактировать задание', 'task': task})

@login_required
def task_delete(request, pk):
    task = get_object_or_404(Task, pk=pk, user=request.user)
    if request.method == 'POST':
        task.delete()
        messages.success(request, 'Задание успешно удалено.')
        return redirect('task_list')
    return render(request, 'tasks/task_confirm_delete.html', {'task': task})

@login_required
def task_toggle(request, pk):
    task = get_object_or_404(Task, pk=pk, user=request.user)
    if task.status == Task.Status.COMPLETED:
        task.status = Task.Status.TODO
    else:
        task.status = Task.Status.COMPLETED
    task.save()
    messages.success(request, f'Статус задачи «{task.title}» обновлен.')
    return redirect(request.META.get('HTTP_REFERER', 'task_list'))

@login_required
def subject_list(request):
    subjects = Subject.objects.filter(user=request.user).annotate(
        task_count=Count('tasks'),
        completed_count=Count('tasks', filter=Q(tasks__status=Task.Status.COMPLETED))
    )
    return render(request, 'subjects/subject_list.html', {'subjects': subjects})

@login_required
def subject_create(request):
    if request.method == 'POST':
        form = SubjectForm(request.POST)
        if form.is_valid():
            subject = form.save(commit=False)
            subject.user = request.user
            subject.save()
            messages.success(request, 'Предмет успешно добавлен!')
            return redirect('subject_list')
    else:
        form = SubjectForm()
    return render(request, 'subjects/subject_form.html', {'form': form, 'title': 'Добавить предмет'})

@login_required
def subject_update(request, pk):
    subject = get_object_or_404(Subject, pk=pk, user=request.user)
    if request.method == 'POST':
        form = SubjectForm(request.POST, instance=subject)
        if form.is_valid():
            form.save()
            messages.success(request, 'Предмет успешно обновлен!')
            return redirect('subject_list')
    else:
        form = SubjectForm(instance=subject)
    return render(request, 'subjects/subject_form.html', {'form': form, 'title': 'Редактировать предмет', 'subject': subject})

@login_required
def subject_delete(request, pk):
    subject = get_object_or_404(Subject, pk=pk, user=request.user)
    if request.method == 'POST':
        subject.delete()
        messages.success(request, 'Предмет успешно удален.')
        return redirect('subject_list')
    return render(request, 'subjects/subject_confirm_delete.html', {'subject': subject})

@login_required
def statistics(request):
    user = request.user
    today = timezone.now().date()
    tasks = Task.objects.filter(user=user)
    
    total_tasks = tasks.count()
    completed_tasks = tasks.filter(status=Task.Status.COMPLETED).count()
    overdue_tasks = tasks.filter(~Q(status=Task.Status.COMPLETED), deadline__lt=today).count()
    progress_percentage = int((completed_tasks / total_tasks * 100)) if total_tasks > 0 else 0
    total_study_minutes = StudySession.objects.filter(user=user).aggregate(total=Sum('duration'))['total'] or 0
    
    # Priority counts
    priority_counts = {
        'High': tasks.filter(priority=Task.Priority.HIGH).count(),
        'Medium': tasks.filter(priority=Task.Priority.MEDIUM).count(),
        'Low': tasks.filter(priority=Task.Priority.LOW).count(),
    }
    
    # Subject breakdown
    subjects_data = []
    for s in Subject.objects.filter(user=user):
        s_tasks = tasks.filter(subject=s)
        subjects_data.append({
            'name': s.name,
            'color': s.color,
            'total': s_tasks.count(),
            'completed': s_tasks.filter(status=Task.Status.COMPLETED).count()
        })

    context = {
        'total_tasks': total_tasks,
        'completed_tasks': completed_tasks,
        'overdue_tasks': overdue_tasks,
        'progress_percentage': progress_percentage,
        'total_study_minutes': total_study_minutes,
        'priority_counts': priority_counts,
        'subjects_data': subjects_data,
    }
    return render(request, 'statistics.html', context)
