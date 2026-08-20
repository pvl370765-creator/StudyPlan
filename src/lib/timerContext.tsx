import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import confetti from 'canvas-confetti';
import { apiCreateStudySession, apiGetSubjects } from './api';
import { playTimerFinishSound, playSoftClickSound, focusNoise } from './sound';
import { Subject } from '../types';

export type TimerMode = 'pomodoro' | 'shortBreak' | 'longBreak' | 'custom';

interface TimerState {
  isRunning: boolean;
  targetEndTime: number | null; // Timestamp ms
  remainingSeconds: number;
  totalDurationMinutes: number;
  mode: TimerMode;
  subjectId: string;
  notes: string;
}

interface TimerContextType {
  isRunning: boolean;
  remainingSeconds: number;
  totalDurationMinutes: number;
  mode: TimerMode;
  subjectId: string;
  notes: string;
  subjects: Subject[];
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  setDuration: (minutes: number, mode?: TimerMode) => void;
  setSubjectId: (id: string) => void;
  setNotes: (text: string) => void;
  formatTime: (sec?: number) => string;
  ambientNoise: 'off' | 'brown' | 'pink' | 'rain';
  setAmbientNoise: (type: 'off' | 'brown' | 'pink' | 'rain') => void;
  ambientVolume: number;
  setAmbientVolume: (vol: number) => void;
  onSessionFinished?: () => void;
}

const TimerContext = createContext<TimerContextType | null>(null);

const STORAGE_KEY = 'study_timer_persistent_state';

const DEFAULT_STATE: TimerState = {
  isRunning: false,
  targetEndTime: null,
  remainingSeconds: 25 * 60,
  totalDurationMinutes: 25,
  mode: 'pomodoro',
  subjectId: '',
  notes: '',
};

export const TimerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<TimerState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: TimerState = JSON.parse(saved);
        if (parsed.isRunning && parsed.targetEndTime) {
          const now = Date.now();
          const left = Math.round((parsed.targetEndTime - now) / 1000);
          if (left > 0) {
            return {
              ...parsed,
              remainingSeconds: left,
            };
          } else {
            // Expired while closed/away
            return {
              ...parsed,
              isRunning: false,
              targetEndTime: null,
              remainingSeconds: 0,
            };
          }
        }
        return parsed;
      }
    } catch (e) {
      console.warn('Could not parse timer state', e);
    }
    return DEFAULT_STATE;
  });

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [ambientNoise, setAmbientNoiseState] = useState<'off' | 'brown' | 'pink' | 'rain'>('off');
  const [ambientVolume, setAmbientVolumeState] = useState<number>(0.25);
  const finishHandledRef = useRef(false);

  // Sync state to localStorage on changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // Load subjects for timer selection
  useEffect(() => {
    apiGetSubjects().then(list => {
      setSubjects(list);
      if (!state.subjectId && list.length > 0) {
        setState(prev => ({ ...prev, subjectId: list[0].id }));
      }
    }).catch(() => {});
  }, []);

  // Handle ambient noise
  const setAmbientNoise = (type: 'off' | 'brown' | 'pink' | 'rain') => {
    setAmbientNoiseState(type);
    if (type === 'off') {
      focusNoise.stop();
    } else {
      focusNoise.start(type, ambientVolume);
    }
  };

  const setAmbientVolume = (vol: number) => {
    setAmbientVolumeState(vol);
    focusNoise.setVolume(vol);
  };

  // Completion handler
  const handleSessionCompleted = async (completedState: TimerState) => {
    if (finishHandledRef.current) return;
    finishHandledRef.current = true;

    playTimerFinishSound();
    focusNoise.stop();
    setAmbientNoiseState('off');

    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });

    // Browser Notification if supported
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('Сессия фокуса завершена! 🎉', {
          body: `Вы успешно отзанимались ${completedState.totalDurationMinutes} мин. Время отдохнуть!`,
          icon: '/favicon.ico',
        });
      } catch (e) {}
    }

    // Save session to backend
    if (completedState.mode === 'pomodoro' || completedState.mode === 'custom') {
      try {
        await apiCreateStudySession({
          subjectId: completedState.subjectId || (subjects[0]?.id || ''),
          duration: completedState.totalDurationMinutes,
          date: new Date().toISOString().split('T')[0],
          notes: completedState.notes || `Сессия таймера (${completedState.totalDurationMinutes} мин)`,
        });

        // Award Gamification XP in localStorage
        const currentXP = parseInt(localStorage.getItem('study_user_xp') || '0', 10);
        const earnedXP = completedState.totalDurationMinutes * 2 + 20;
        localStorage.setItem('study_user_xp', (currentXP + earnedXP).toString());
      } catch (e) {
        console.warn('Failed to save study session', e);
      }
    }

    setState(prev => ({
      ...prev,
      isRunning: false,
      targetEndTime: null,
      remainingSeconds: 0,
    }));
  };

  // Request browser notification permission once
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  }, []);

  // Main tick loop & visibility change listener for background tab persistence
  useEffect(() => {
    if (!state.isRunning) return;

    finishHandledRef.current = false;

    const checkTime = () => {
      if (!state.targetEndTime) return;
      const now = Date.now();
      const left = Math.max(0, Math.round((state.targetEndTime - now) / 1000));

      if (left <= 0) {
        handleSessionCompleted(state);
      } else {
        setState(prev => ({ ...prev, remainingSeconds: left }));
      }
    };

    // Immediate check on mount/resume
    checkTime();

    const interval = setInterval(checkTime, 1000);

    const onVisibilityOrFocus = () => {
      checkTime();
    };

    window.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('focus', onVisibilityOrFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
    };
  }, [state.isRunning, state.targetEndTime]);

  const startTimer = () => {
    playSoftClickSound();
    const durationSec = state.remainingSeconds > 0 ? state.remainingSeconds : state.totalDurationMinutes * 60;
    const targetEnd = Date.now() + durationSec * 1000;

    setState(prev => ({
      ...prev,
      isRunning: true,
      remainingSeconds: durationSec,
      targetEndTime: targetEnd,
    }));

    if (ambientNoise !== 'off') {
      focusNoise.start(ambientNoise, ambientVolume);
    }
  };

  const pauseTimer = () => {
    playSoftClickSound();
    focusNoise.stop();
    setState(prev => {
      let currentLeft = prev.remainingSeconds;
      if (prev.targetEndTime) {
        currentLeft = Math.max(0, Math.round((prev.targetEndTime - Date.now()) / 1000));
      }
      return {
        ...prev,
        isRunning: false,
        targetEndTime: null,
        remainingSeconds: currentLeft,
      };
    });
  };

  const resetTimer = () => {
    playSoftClickSound();
    focusNoise.stop();
    setState(prev => ({
      ...prev,
      isRunning: false,
      targetEndTime: null,
      remainingSeconds: prev.totalDurationMinutes * 60,
    }));
  };

  const setDuration = (minutes: number, mode: TimerMode = 'pomodoro') => {
    playSoftClickSound();
    focusNoise.stop();
    setState(prev => ({
      ...prev,
      isRunning: false,
      targetEndTime: null,
      totalDurationMinutes: minutes,
      remainingSeconds: minutes * 60,
      mode,
    }));
  };

  const setSubjectId = (id: string) => {
    setState(prev => ({ ...prev, subjectId: id }));
  };

  const setNotes = (text: string) => {
    setState(prev => ({ ...prev, notes: text }));
  };

  const formatTime = (sec?: number): string => {
    const total = sec !== undefined ? sec : state.remainingSeconds;
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <TimerContext.Provider
      value={{
        isRunning: state.isRunning,
        remainingSeconds: state.remainingSeconds,
        totalDurationMinutes: state.totalDurationMinutes,
        mode: state.mode,
        subjectId: state.subjectId,
        notes: state.notes,
        subjects,
        startTimer,
        pauseTimer,
        resetTimer,
        setDuration,
        setSubjectId,
        setNotes,
        formatTime,
        ambientNoise,
        setAmbientNoise,
        ambientVolume,
        setAmbientVolume,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
};

export const useStudyTimer = () => {
  const context = useContext(TimerContext);
  if (!context) {
    throw new Error('useStudyTimer must be used within a TimerProvider');
  }
  return context;
};
