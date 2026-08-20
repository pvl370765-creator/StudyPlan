from django.shortcuts import render, redirect
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.http import JsonResponse
from planner.models import AIConversation
from .ai_service import AIService

@login_required
def assistant_view(request):
    conversations = AIConversation.objects.filter(user=request.user).order_by('-created_at')[:10]
    
    if request.method == 'POST':
        question = request.POST.get('question', '').strip()
        if question:
            ai_service = AIService()
            answer = ai_service.ask(request.user, question)
            
            AIConversation.objects.create(
                user=request.user,
                question=question,
                answer=answer
            )
            return redirect('ai_assistant')
            
    return render(request, 'ai/assistant.html', {'conversations': conversations})

@login_required
def history_view(request):
    history = AIConversation.objects.filter(user=request.user).order_by('-created_at')
    return render(request, 'ai/history.html', {'history': history})

@login_required
def clear_history(request):
    if request.method == 'POST':
        AIConversation.objects.filter(user=request.user).delete()
        messages.success(request, 'История AI-запросов успешно очищена.')
    return redirect('ai_history')
