from django.urls import path
from . import views

urlpatterns = [
    path('', views.assistant_view, name='ai_assistant'),
    path('history/', views.history_view, name='ai_history'),
    path('history/clear/', views.clear_history, name='ai_clear_history'),
]
