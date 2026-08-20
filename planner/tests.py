from django.test import TestCase, Client
from django.contrib.auth.models import User
from django.urls import reverse
from django.utils import timezone
from .models import Subject, Task, StudySession, AIConversation
from ai_assistant.ai_service import AIService

class StudyAITestCase(TestCase):
    def setUp(self):
        self.client = Client()
        self.user1 = User.objects.create_user(username='alex', email='alex@example.com', password='password123')
        self.user2 = User.objects.create_user(username='daria', email='daria@example.com', password='password123')
        
        self.subject1 = Subject.objects.create(
            user=self.user1, name='Mathematics', color='#3B82F6', description='Calculus & Linear Algebra'
        )
        self.subject2 = Subject.objects.create(
            user=self.user2, name='History', color='#F59E0B', description='World History'
        )
        
        self.task1 = Task.objects.create(
            user=self.user1,
            subject=self.subject1,
            title='Prepare for exam',
            deadline=timezone.now().date(),
            priority=Task.Priority.HIGH,
            status=Task.Status.TODO,
            estimated_minutes=90
        )
        
        self.task2 = Task.objects.create(
            user=self.user2,
            subject=self.subject2,
            title='Read Chapter 5',
            deadline=timezone.now().date(),
            priority=Task.Priority.MEDIUM,
            status=Task.Status.TODO,
            estimated_minutes=45
        )

    def test_user_authentication(self):
        # Test login
        response = self.client.post(reverse('login'), {'username': 'alex', 'password': 'password123'})
        self.assertEqual(response.status_code, 302)
        
        # Test logout
        response = self.client.get(reverse('logout'))
        self.assertEqual(response.status_code, 302)

    def test_task_crud(self):
        self.client.login(username='alex', password='password123')
        
        # Read
        response = self.client.get(reverse('task_list'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Prepare for exam')
        
        # Create
        response = self.client.post(reverse('task_create'), {
            'title': 'New Physics Problem',
            'subject': self.subject1.id,
            'priority': Task.Priority.HIGH,
            'status': Task.Status.TODO,
            'estimated_minutes': 60,
            'deadline': timezone.now().date(),
        })
        self.assertEqual(response.status_code, 302)
        self.assertTrue(Task.objects.filter(title='New Physics Problem', user=self.user1).exists())
        
        # Update
        response = self.client.post(reverse('task_update', args=[self.task1.id]), {
            'title': 'Prepare for Calculus Exam Updated',
            'subject': self.subject1.id,
            'priority': Task.Priority.HIGH,
            'status': Task.Status.COMPLETED,
            'estimated_minutes': 120,
        })
        self.assertEqual(response.status_code, 302)
        self.task1.refresh_from_db()
        self.assertEqual(self.task1.title, 'Prepare for Calculus Exam Updated')
        self.assertEqual(self.task1.status, Task.Status.COMPLETED)
        
        # Delete
        response = self.client.post(reverse('task_delete', args=[self.task1.id]))
        self.assertEqual(response.status_code, 302)
        self.assertFalse(Task.objects.filter(id=self.task1.id).exists())

    def test_security_isolation_user_a_cannot_access_user_b(self):
        # User 1 logged in
        self.client.login(username='alex', password='password123')
        
        # Try to edit User 2's task -> should be 404
        response = self.client.get(reverse('task_update', args=[self.task2.id]))
        self.assertEqual(response.status_code, 404)
        
        # Try to delete User 2's task -> should be 404
        response = self.client.post(reverse('task_delete', args=[self.task2.id]))
        self.assertEqual(response.status_code, 404)
        
        # User 2's task should not appear in User 1's task list
        response = self.client.get(reverse('task_list'))
        self.assertNotContains(response, 'Read Chapter 5')

    def test_search_and_filters(self):
        self.client.login(username='alex', password='password123')
        
        # Search by keyword
        response = self.client.get(reverse('task_list') + '?q=exam')
        self.assertContains(response, 'Prepare for exam')
        
        # Search for non-existent keyword
        response = self.client.get(reverse('task_list') + '?q=nonexistent123')
        self.assertNotContains(response, 'Prepare for exam')

    def test_statistics_calculation(self):
        self.client.login(username='alex', password='password123')
        response = self.client.get(reverse('statistics'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.context['total_tasks'], 1)
        self.assertEqual(response.context['completed_tasks'], 0)

    def test_ai_service_fallback_handling(self):
        ai_service = AIService()
        recommendation = ai_service.get_recommendation(self.user1)
        self.assertTrue(len(recommendation) > 10)
