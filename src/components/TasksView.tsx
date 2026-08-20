import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Edit2,
  Trash2,
  Layers,
  X,
  Calendar,
  AlertCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Task, Subject, Priority, Status } from '../types';
import {
  apiGetTasks,
  apiGetSubjects,
  apiCreateTask,
  apiUpdateTask,
  apiDeleteTask,
  apiToggleTask,
} from '../lib/api';

interface TasksViewProps {
  onShowToast: (text: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  newTaskModalOpen?: boolean;
  onCloseNewTaskModal?: () => void;
}

export const TasksView: React.FC<TasksViewProps> = ({
  onShowToast,
  newTaskModalOpen = false,
  onCloseNewTaskModal,
}) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedPriority, setSelectedPriority] = useState<string>('');
  const [selectedDeadline, setSelectedDeadline] = useState<string>('');

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(newTaskModalOpen);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteConfirmTask, setDeleteConfirmTask] = useState<Task | null>(null);

  // Form Fields
  const [formTitle, setFormTitle] = useState('');
  const [formSubjectId, setFormSubjectId] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formDeadline, setFormDeadline] = useState('');
  const [formPriority, setFormPriority] = useState<Priority>('Medium');
  const [formStatus, setFormStatus] = useState<Status>('Todo');
  const [formMinutes, setFormMinutes] = useState<number>(30);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (newTaskModalOpen) {
      openCreateModal();
    }
  }, [newTaskModalOpen]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [tasksData, subjectsData] = await Promise.all([
        apiGetTasks({
          search: searchQuery || undefined,
          subjectId: selectedSubject || undefined,
          status: selectedStatus || undefined,
          priority: selectedPriority || undefined,
          deadlineFilter: selectedDeadline || undefined,
        }),
        apiGetSubjects(),
      ]);
      setTasks(tasksData);
      setSubjects(subjectsData);
    } catch (e) {
      onShowToast('Не удалось загрузить задачи', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [searchQuery, selectedSubject, selectedStatus, selectedPriority, selectedDeadline]);

  const openCreateModal = () => {
    setEditingTask(null);
    setFormTitle('');
    setFormSubjectId(subjects[0]?.id || '');
    setFormDescription('');
    setFormDeadline(new Date().toISOString().split('T')[0]);
    setFormPriority('Medium');
    setFormStatus('Todo');
    setFormMinutes(30);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setFormTitle(task.title);
    setFormSubjectId(task.subjectId || '');
    setFormDescription(task.description || '');
    setFormDeadline(task.deadline || '');
    setFormPriority(task.priority);
    setFormStatus(task.status);
    setFormMinutes(task.estimatedMinutes || 30);
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingTask(null);
    if (onCloseNewTaskModal) onCloseNewTaskModal();
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setFormError('Укажите название задания');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      if (editingTask) {
        await apiUpdateTask(editingTask.id, {
          title: formTitle.trim(),
          subjectId: formSubjectId || undefined,
          description: formDescription.trim(),
          deadline: formDeadline || undefined,
          priority: formPriority,
          status: formStatus,
          estimatedMinutes: Number(formMinutes) || 30,
        });
        onShowToast('Задание успешно обновлено!', 'success');
      } else {
        await apiCreateTask({
          title: formTitle.trim(),
          subjectId: formSubjectId || undefined,
          description: formDescription.trim(),
          deadline: formDeadline || undefined,
          priority: formPriority,
          status: formStatus,
          estimatedMinutes: Number(formMinutes) || 30,
        });
        onShowToast('Задание успешно создано!', 'success');
      }
      closeModal();
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'Ошибка сохранения');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggle = async (task: Task) => {
    try {
      const updated = await apiToggleTask(task.id);
      if (updated.status === 'Completed') {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.8 },
        });
        onShowToast(`Задание «${updated.title}» выполнено! 🎉`, 'success');
      } else {
        onShowToast('Задание возвращено в статус к выполнению', 'info');
      }
      loadData();
    } catch (e) {
      onShowToast('Ошибка смены статуса', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmTask) return;
    try {
      await apiDeleteTask(deleteConfirmTask.id);
      onShowToast(`Задание «${deleteConfirmTask.title}» удалено`, 'info');
      setDeleteConfirmTask(null);
      loadData();
    } catch (e) {
      onShowToast('Ошибка удаления задания', 'error');
    }
  };

  const subjectMap = new Map(subjects.map(s => [s.id, s]));

  const formatDeadline = (deadline: string) => {
    if (!deadline) return 'Без срока';
    const today = new Date().toISOString().split('T')[0];
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const tomorrow = d.toISOString().split('T')[0];

    if (deadline === today) return 'Сегодня';
    if (deadline === tomorrow) return 'Завтра';
    if (deadline < today) return 'Просрочено';

    const parts = deadline.split('-');
    if (parts.length === 3) {
      return `${parts[2]}.${parts[1]}.${parts[0]}`;
    }
    return deadline;
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header with Title and Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Список заданий
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Организуйте и контролируйте выполнение всех учебных задач
          </p>
        </div>

        <button
          onClick={openCreateModal}
          id="btn-create-task-main"
          className="py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Новое задание</span>
        </button>
      </div>

      {/* Search and Filters Bar (Section 23) */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Поиск по названию, описанию или предмету..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Dropdowns & Chips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          {/* Subject */}
          <select
            value={selectedSubject}
            onChange={e => setSelectedSubject(e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-hidden"
          >
            <option value="">Все предметы</option>
            {subjects.map(s => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          {/* Status */}
          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-hidden"
          >
            <option value="">Все статусы</option>
            <option value="Todo">К выполнению</option>
            <option value="In Progress">В процессе</option>
            <option value="Completed">Выполнено</option>
          </select>

          {/* Priority */}
          <select
            value={selectedPriority}
            onChange={e => setSelectedPriority(e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-hidden"
          >
            <option value="">Все приоритеты</option>
            <option value="High">Высокий (High)</option>
            <option value="Medium">Средний (Medium)</option>
            <option value="Low">Низкий (Low)</option>
          </select>

          {/* Deadline */}
          <select
            value={selectedDeadline}
            onChange={e => setSelectedDeadline(e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-hidden"
          >
            <option value="">Любой срок</option>
            <option value="today">Сегодня</option>
            <option value="overdue">Просроченные 🔴</option>
            <option value="upcoming">Предстоящие</option>
          </select>
        </div>
      </div>

      {/* Tasks List */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-sm">Загрузка заданий...</p>
          </div>
        ) : tasks.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <Layers className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
              Заданий не найдено
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto mb-4">
              Попробуйте сбросить фильтры поиска или добавьте новую задачу.
            </p>
            <button
              onClick={openCreateModal}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
            >
              + Создать задание
            </button>
          </div>
        ) : (
          tasks.map(task => {
            const subj = subjectMap.get(task.subjectId);
            const isOverdue =
              task.status !== 'Completed' &&
              task.deadline &&
              task.deadline < new Date().toISOString().split('T')[0];

            let priorityClass = 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
            if (task.priority === 'High') {
              priorityClass = 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800';
            } else if (task.priority === 'Medium') {
              priorityClass = 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800';
            }

            let statusClass = 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';
            if (task.status === 'Completed') {
              statusClass = 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800';
            } else if (task.status === 'In Progress') {
              statusClass = 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800';
            }

            return (
              <div
                key={task.id}
                id={`task-item-${task.id}`}
                className={`p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border transition-all duration-200 hover:shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  task.status === 'Completed'
                    ? 'border-slate-200 dark:border-slate-800 opacity-75'
                    : isOverdue
                    ? 'border-rose-300 dark:border-rose-800/80 bg-rose-50/20'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                {/* Left side: checkbox & details */}
                <div className="flex items-start sm:items-center gap-3.5 overflow-hidden">
                  <button
                    onClick={() => handleToggle(task)}
                    className={`mt-1 sm:mt-0 w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      task.status === 'Completed'
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 dark:border-slate-600 hover:border-blue-600'
                    }`}
                    title="Изменить статус"
                  >
                    {task.status === 'Completed' && <CheckCircle2 className="w-4 h-4" />}
                  </button>

                  <div className="space-y-1 overflow-hidden">
                    <div className="flex items-center gap-2 flex-wrap">
                      {subj && (
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-md text-white shrink-0"
                          style={{ backgroundColor: subj.color }}
                        >
                          {subj.name}
                        </span>
                      )}
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${priorityClass}`}>
                        {task.priority}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${statusClass}`}>
                        {task.status === 'Completed'
                          ? 'Выполнено'
                          : task.status === 'In Progress'
                          ? 'В процессе'
                          : 'К выполнению'}
                      </span>
                      {isOverdue && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-600 text-white flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Просрочено</span>
                        </span>
                      )}
                    </div>

                    <h3
                      className={`text-base font-bold text-slate-900 dark:text-white ${
                        task.status === 'Completed' ? 'line-through text-slate-400 dark:text-slate-500' : ''
                      }`}
                    >
                      {task.title}
                    </h3>

                    {task.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {task.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right side: deadline, minutes & action buttons */}
                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                  <div className="text-left sm:text-right">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{formatDeadline(task.deadline)}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>~{task.estimatedMinutes} мин</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(task)}
                      className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
                      title="Редактировать"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteConfirmTask(task)}
                      className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      title="Удалить"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Task Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {editingTask ? 'Редактировать задание' : 'Создать новое задание'}
                </h3>
                <button
                  onClick={closeModal}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {formError && (
                <div className="p-3 mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm">
                  {formError}
                </div>
              )}

              <form onSubmit={handleFormSubmit} className="space-y-4">
                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Название задания <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={e => setFormTitle(e.target.value)}
                    placeholder="Например: Подготовиться к коллоквиуму"
                    required
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Subject Selection */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Предмет (Subject)
                  </label>
                  <select
                    value={formSubjectId}
                    onChange={e => setFormSubjectId(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Без предмета (Общее)</option>
                    {subjects.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Описание и примечания
                  </label>
                  <textarea
                    value={formDescription}
                    onChange={e => setFormDescription(e.target.value)}
                    rows={3}
                    placeholder="Номера задач, ссылки на материалы, требования преподавателя..."
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Deadline & Estimated Time */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Дедлайн
                    </label>
                    <input
                      type="date"
                      value={formDeadline}
                      onChange={e => setFormDeadline(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Время (мин)
                    </label>
                    <input
                      type="number"
                      min={5}
                      step={5}
                      value={formMinutes}
                      onChange={e => setFormMinutes(Number(e.target.value))}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Priority & Status */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Приоритет
                    </label>
                    <select
                      value={formPriority}
                      onChange={e => setFormPriority(e.target.value as Priority)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Low">Низкий (Low)</option>
                      <option value="Medium">Средний (Medium)</option>
                      <option value="High">Высокий (High)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Статус
                    </label>
                    <select
                      value={formStatus}
                      onChange={e => setFormStatus(e.target.value as Status)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Todo">К выполнению</option>
                      <option value="In Progress">В процессе</option>
                      <option value="Completed">Выполнено</option>
                    </select>
                  </div>
                </div>

                {/* Submit Buttons */}
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting
                      ? 'Сохранение...'
                      : editingTask
                      ? 'Сохранить изменения'
                      : 'Создать задание'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal (Section 17) */}
      {deleteConfirmTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              Удалить задание?
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              Вы уверены, что хотите удалить задание «<strong>{deleteConfirmTask.title}</strong>»? Это действие нельзя отменить.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmTask(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer"
              >
                Удалить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
