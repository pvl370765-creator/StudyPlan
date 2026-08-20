import React, { useState, useEffect } from 'react';
import {
  Plus,
  BookOpen,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  Layers,
  ArrowRight
} from 'lucide-react';
import { Subject, Task } from '../types';
import {
  apiGetSubjects,
  apiGetTasks,
  apiCreateSubject,
  apiUpdateSubject,
  apiDeleteSubject,
} from '../lib/api';

interface SubjectsViewProps {
  onShowToast: (text: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  newSubjectModalOpen?: boolean;
  onCloseNewSubjectModal?: () => void;
}

const COLOR_PRESETS = [
  '#3B82F6', // Blue
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#EF4444', // Red
  '#6366F1', // Indigo
  '#06B6D4', // Cyan
];

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  onShowToast,
  newSubjectModalOpen = false,
  onCloseNewSubjectModal,
}) => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(newSubjectModalOpen);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [deleteConfirmSubject, setDeleteConfirmSubject] = useState<Subject | null>(null);
  const [deleteCascade, setDeleteCascade] = useState(false);

  // Form State
  const [formName, setFormName] = useState('');
  const [formColor, setFormColor] = useState('#3B82F6');
  const [formDescription, setFormDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (newSubjectModalOpen) {
      openCreateModal();
    }
  }, [newSubjectModalOpen]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [subjectsData, tasksData] = await Promise.all([
        apiGetSubjects(),
        apiGetTasks(),
      ]);
      setSubjects(subjectsData);
      setTasks(tasksData);
    } catch (e) {
      onShowToast('Не удалось загрузить предметы', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingSubject(null);
    setFormName('');
    setFormColor('#3B82F6');
    setFormDescription('');
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (subject: Subject) => {
    setEditingSubject(subject);
    setFormName(subject.name);
    setFormColor(subject.color || '#3B82F6');
    setFormDescription(subject.description || '');
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingSubject(null);
    if (onCloseNewSubjectModal) onCloseNewSubjectModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError('Укажите название предмета');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      if (editingSubject) {
        await apiUpdateSubject(editingSubject.id, {
          name: formName.trim(),
          color: formColor,
          description: formDescription.trim(),
        });
        onShowToast('Предмет успешно обновлен!', 'success');
      } else {
        await apiCreateSubject(formName.trim(), formColor, formDescription.trim());
        onShowToast('Предмет успешно добавлен!', 'success');
      }
      closeModal();
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'Ошибка сохранения предмета');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmSubject) return;
    try {
      await apiDeleteSubject(deleteConfirmSubject.id, deleteCascade);
      onShowToast(`Предмет «${deleteConfirmSubject.name}» удален`, 'info');
      setDeleteConfirmSubject(null);
      setDeleteCascade(false);
      loadData();
    } catch (e) {
      onShowToast('Ошибка удаления предмета', 'error');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Учебные предметы
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Организуйте задачи по курсам, дисциплинам и направлениям
          </p>
        </div>

        <button
          onClick={openCreateModal}
          id="btn-create-subject-main"
          className="py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Добавить предмет</span>
        </button>
      </div>

      {/* Grid of Subjects */}
      {loading ? (
        <div className="p-12 text-center text-slate-400">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-sm">Загрузка списка предметов...</p>
        </div>
      ) : subjects.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <BookOpen className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            Предметы еще не созданы
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto mb-4">
            Добавьте ваши дисциплины (Математика, Физика, История и др.) для удобного распределения заданий.
          </p>
          <button
            onClick={openCreateModal}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
          >
            + Добавить предмет
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {subjects.map(subject => {
            const subjectTasks = tasks.filter(t => t.subjectId === subject.id);
            const totalTasks = subjectTasks.length;
            const completedTasks = subjectTasks.filter(t => t.status === 'Completed').length;
            const percent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

            return (
              <div
                key={subject.id}
                id={`subject-card-${subject.id}`}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-4 h-4 rounded-full shrink-0 shadow-xs"
                        style={{ backgroundColor: subject.color }}
                      />
                      <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                        {subject.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(subject)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
                        title="Редактировать"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirmSubject(subject)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        title="Удалить"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 line-clamp-2 min-h-[32px]">
                    {subject.description || 'Описание курса не указано'}
                  </p>
                </div>

                {/* Progress Stats */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-600 dark:text-slate-400">
                      Выполнено: {completedTasks} / {totalTasks}
                    </span>
                    <span className="text-blue-600 dark:text-blue-400 font-bold">
                      {percent}%
                    </span>
                  </div>

                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${percent}%`,
                        backgroundColor: subject.color || '#3B82F6',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Subject Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {editingSubject ? 'Редактировать предмет' : 'Добавить предмет'}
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

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Название предмета <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="Например: Высшая математика"
                    required
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Color presets and custom picker */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Цвет курса
                  </label>
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    {COLOR_PRESETS.map(color => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setFormColor(color)}
                        className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                          formColor === color ? 'scale-125 ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-slate-900' : 'hover:scale-110'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formColor}
                      onChange={e => setFormColor(e.target.value)}
                      className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer p-0.5"
                    />
                    <span className="text-xs font-mono text-slate-500 uppercase">{formColor}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Описание предмета
                  </label>
                  <textarea
                    value={formDescription}
                    onChange={e => setFormDescription(e.target.value)}
                    rows={3}
                    placeholder="Преподаватель, аудитория, ключевые темы..."
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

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
                      : editingSubject
                      ? 'Сохранить изменения'
                      : 'Добавить предмет'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              Удалить предмет?
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              Вы уверены, что хотите удалить предмет «<strong>{deleteConfirmSubject.name}</strong>»?
            </p>

            <label className="flex items-center gap-2 mb-6 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={deleteCascade}
                onChange={e => setDeleteCascade(e.target.checked)}
                className="w-4 h-4 rounded-sm text-rose-600 border-slate-300"
              />
              <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                Также удалить все задачи, привязанные к этому предмету
              </span>
            </label>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmSubject(null);
                  setDeleteCascade(false);
                }}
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
