import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { Task, TaskInput, TaskPriority, TaskStatus } from '../types';
import { LIMITS, sanitizeLabels, taskFormSchema } from '../utils/validation';
import { formatShortDate, formatTimestamp, PRIORITY_LABELS, STATUS_LABELS } from '../utils/dates';
import { ConfirmDialog } from './ConfirmDialog';

interface TaskModalProps {
  open: boolean;
  mode?: 'create' | 'edit' | 'view';
  task?: Task | null;
  initialStatus?: TaskStatus;
  initialDueDate?: string;
  onClose: () => void;
}

const DEFAULT_COLOR_OPTIONS = ['#4F46E5', '#7C3AED', '#0284C7', '#059669', '#D97706', '#DC2626'];

export function TaskModal({
  open,
  mode = 'create',
  task,
  initialStatus = 'todo',
  initialDueDate = '',
  onClose,
}: TaskModalProps) {
  const { categories, addTask, editTask, removeTask, addCategory, moveTaskStatus } = useData();

  const [currentMode, setCurrentMode] = useState<'create' | 'edit' | 'view'>(mode);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>(initialStatus);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [category, setCategory] = useState('');
  const [labelsInput, setLabelsInput] = useState('');
  const [labels, setLabels] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState(initialDueDate);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState(DEFAULT_COLOR_OPTIONS[0]);

  useEffect(() => {
    if (!open) return;
    setCurrentMode(mode);
    setErrors({});
    setShowNewCategory(false);
    setNewCategoryName('');

    if (task && (mode === 'edit' || mode === 'view')) {
      setTitle(task.title);
      setDescription(task.description);
      setStatus(task.status);
      setPriority(task.priority);
      setCategory(task.category);
      setLabels(task.labels || []);
      setLabelsInput('');
      setStartDate(task.startDate || '');
      setDueDate(task.dueDate || '');
    } else {
      setTitle('');
      setDescription('');
      setStatus(initialStatus);
      setPriority('medium');
      setCategory(categories[0]?.name || '');
      setLabels([]);
      setLabelsInput('');
      setStartDate('');
      setDueDate(initialDueDate);
    }
  }, [open, mode, task, initialStatus, initialDueDate, categories]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting && !confirmDeleteOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, confirmDeleteOpen, onClose]);

  if (!open) return null;

  const handleAddLabel = () => {
    if (!labelsInput.trim()) return;
    const parts = labelsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setLabels((prev) => sanitizeLabels([...prev, ...parts]));
    setLabelsInput('');
  };

  const handleRemoveLabel = (target: string) => {
    setLabels((prev) => prev.filter((item) => item !== target));
  };

  const handleCreateQuickCategory = async () => {
    const clean = newCategoryName.trim();
    if (!clean) return;
    await addCategory(clean, newCategoryColor);
    setCategory(clean);
    setNewCategoryName('');
    setShowNewCategory(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const pendingLabels = labelsInput.trim()
      ? sanitizeLabels([...labels, ...labelsInput.split(',')])
      : labels;

    const parsed = taskFormSchema.safeParse({
      title,
      description,
      status,
      priority,
      category,
      labels: pendingLabels,
      startDate,
      dueDate,
    });

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const data: TaskInput = {
        ...parsed.data,
        labels: sanitizeLabels(parsed.data.labels),
      };
      if (currentMode === 'edit' && task) {
        await editTask(task, data);
      } else {
        await addTask(data);
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!task) return;
    setSubmitting(true);
    try {
      await removeTask(task);
      setConfirmDeleteOpen(false);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        onClick={() => !submitting && onClose()}
      >
        <div
          className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <h2 id="task-modal-title" className="text-base font-semibold text-slate-900 dark:text-white">
              {currentMode === 'create'
                ? 'Create Task'
                : currentMode === 'edit'
                  ? 'Edit Task'
                  : 'Task Details'}
            </h2>
            <div className="flex items-center gap-2">
              {task && currentMode === 'view' && (
                <>
                  <button
                    type="button"
                    onClick={() => setCurrentMode('edit')}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(true)}
                    aria-label="Delete task"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {currentMode === 'view' && task ? (
            <div className="p-6 space-y-5">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                  <span>{STATUS_LABELS[task.status]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{PRIORITY_LABELS[task.priority]} priority</span>
                  {task.category && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{task.category}</span>
                    </>
                  )}
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white leading-snug">
                  {task.title}
                </h3>
              </div>

              {task.description ? (
                <div className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {task.description}
                </div>
              ) : (
                <p className="text-sm italic text-slate-400 dark:text-slate-500">
                  No description added.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-sm">
                <div>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Start Date
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-900 dark:text-slate-100 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {formatShortDate(task.startDate)}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Due Date
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-900 dark:text-slate-100 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {formatShortDate(task.dueDate)}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Created
                  </span>
                  <span className="text-slate-700 dark:text-slate-300 tabular-nums">
                    {formatTimestamp(task.createdAt, 'MMM d, yyyy')}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Last Updated
                  </span>
                  <span className="text-slate-700 dark:text-slate-300 tabular-nums">
                    {formatTimestamp(task.updatedAt, 'MMM d, yyyy · h:mm a')}
                  </span>
                </div>
              </div>

              {task.labels.length > 0 && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                    Labels
                  </span>
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    {task.labels.join('  ·  ')}
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    const next: TaskStatus = task.status === 'completed' ? 'todo' : 'completed';
                    await moveTaskStatus(task, next);
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {task.status === 'completed' ? 'Reopen Task' : 'Mark Completed'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="task-title"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Title
                </label>
                <input
                  id="task-title"
                  type="text"
                  maxLength={LIMITS.TASK_TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Prepare Q2 product roadmap"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 transition-colors"
                  autoFocus
                />
                {errors.title && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.title}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="task-description"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Description
                </label>
                <textarea
                  id="task-description"
                  rows={3}
                  maxLength={LIMITS.TASK_DESCRIPTION_MAX}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add key milestones, links, or notes..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 transition-colors resize-y"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.description}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="task-status"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Status
                  </label>
                  <select
                    id="task-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:border-indigo-500"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="task-priority"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Priority
                  </label>
                  <select
                    id="task-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:border-indigo-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="task-start-date"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Start Date
                  </label>
                  <input
                    id="task-start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white tabular-nums focus:border-indigo-500"
                  />
                  {errors.startDate && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.startDate}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="task-due-date"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Due Date
                  </label>
                  <input
                    id="task-due-date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white tabular-nums focus:border-indigo-500"
                  />
                  {errors.dueDate && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.dueDate}</p>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="task-category"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Category
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowNewCategory((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    <Plus className="w-3 h-3" />
                    New category
                  </button>
                </div>

                {showNewCategory && (
                  <div className="mb-2.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      maxLength={LIMITS.CATEGORY_NAME_MAX}
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Category name"
                      className="flex-1 px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    />
                    <div className="flex items-center gap-1.5">
                      {DEFAULT_COLOR_OPTIONS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setNewCategoryColor(hex)}
                          aria-label={`Select color ${hex}`}
                          className={`w-5 h-5 rounded-sm border ${
                            newCategoryColor === hex
                              ? 'ring-2 ring-offset-1 ring-indigo-500 border-white'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={handleCreateQuickCategory}
                        className="ml-1 px-2.5 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}

                <select
                  id="task-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:border-indigo-500"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                  {category && !categories.some((c) => c.name === category) && (
                    <option value={category}>{category}</option>
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="task-labels"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Labels (up to {LIMITS.MAX_LABELS}, press Enter or comma to add)
                </label>
                <div className="flex gap-2">
                  <input
                    id="task-labels"
                    type="text"
                    value={labelsInput}
                    onChange={(e) => setLabelsInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        handleAddLabel();
                      }
                    }}
                    placeholder="frontend, release, review"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddLabel}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Add
                  </button>
                </div>
                {labels.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                    {labels.map((lbl) => (
                      <span key={lbl} className="inline-flex items-center gap-1">
                        <span>{lbl}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveLabel(lbl)}
                          aria-label={`Remove label ${lbl}`}
                          className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div>
                  {currentMode === 'edit' && task && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete task
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={submitting}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    {submitting
                      ? 'Saving...'
                      : currentMode === 'edit'
                        ? 'Save Changes'
                        : 'Create Task'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete task?"
        description={`"${task?.title ?? 'This task'}" will be permanently removed from your workspace.`}
        confirmLabel="Delete"
        destructive
        busy={submitting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </>
  );
}
