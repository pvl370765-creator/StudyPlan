import React, { useState } from 'react';
import { ThemeProvider } from './lib/theme';
import { AuthProvider, useAuth } from './lib/auth';
import { TimerProvider } from './lib/timerContext';
import { Navbar } from './components/Navbar';
import { Sidebar, NavigationTab } from './components/Sidebar';
import { LandingPage } from './components/LandingPage';
import { Dashboard } from './components/Dashboard';
import { TasksView } from './components/TasksView';
import { SubjectsView } from './components/SubjectsView';
import { StatisticsView } from './components/StatisticsView';
import { StudySessionsView } from './components/StudySessionsView';
import { DjangoCodeView } from './components/DjangoCodeView';
import { ProfileView } from './components/ProfileView';
import { AuthModal } from './components/AuthModal';
import { ToastContainer } from './components/Toast';
import { ToastMessage } from './types';

const MainLayout: React.FC = () => {
  const { user, isLoading, login } = useAuth();
  const [currentTab, setCurrentTab] = useState<NavigationTab>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [newTaskModalOpen, setNewTaskModalOpen] = useState(false);
  const [newSubjectModalOpen, setNewSubjectModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = (text: string, type: 'success' | 'info' | 'warning' | 'error' = 'success') => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 6);
    setToasts(prev => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
          Загрузка StudyPlan...
        </p>
      </div>
    );
  }

  // If user is not authenticated, show Landing Page
  if (!user) {
    return (
      <>
        <LandingPage
          onOpenAuth={mode => {
            setAuthModalMode(mode);
            setAuthModalOpen(true);
          }}
          onEnterDemo={async () => {
            try {
              await login('demo@example.com');
              showToast('Вход в демо-аккаунт выполнен!', 'success');
            } catch (e) {
              showToast('Ошибка входа', 'error');
            }
          }}
        />
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          initialMode={authModalMode}
          onSuccess={() => showToast('Добро пожаловать в StudyPlan!', 'success')}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Sidebar navigation */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        isOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onOpenNewTask={() => {
          if (currentTab !== 'tasks') setCurrentTab('tasks');
          setNewTaskModalOpen(true);
        }}
      />

      {/* Main app content wrapper */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <Navbar
          currentTab={currentTab}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onOpenNewTask={() => {
            if (currentTab !== 'tasks') setCurrentTab('tasks');
            setNewTaskModalOpen(true);
          }}
          onNavigate={setCurrentTab}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {currentTab === 'dashboard' && (
            <Dashboard
              onNavigate={setCurrentTab}
              onOpenNewTask={() => {
                setCurrentTab('tasks');
                setNewTaskModalOpen(true);
              }}
              onOpenNewSubject={() => {
                setCurrentTab('subjects');
                setNewSubjectModalOpen(true);
              }}
              onShowToast={showToast}
            />
          )}

          {currentTab === 'tasks' && (
            <TasksView
              onShowToast={showToast}
              newTaskModalOpen={newTaskModalOpen}
              onCloseNewTaskModal={() => setNewTaskModalOpen(false)}
            />
          )}

          {currentTab === 'subjects' && (
            <SubjectsView
              onShowToast={showToast}
              newSubjectModalOpen={newSubjectModalOpen}
              onCloseNewSubjectModal={() => setNewSubjectModalOpen(false)}
            />
          )}

          {currentTab === 'statistics' && <StatisticsView onShowToast={showToast} />}

          {currentTab === 'sessions' && <StudySessionsView onShowToast={showToast} />}

          {currentTab === 'django' && <DjangoCodeView onShowToast={showToast} />}

          {currentTab === 'profile' && <ProfileView onShowToast={showToast} />}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <TimerProvider>
          <MainLayout />
        </TimerProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
