import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { Task } from '../types';
import { formatTimestamp, PRIORITY_LABELS } from '../utils/dates';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TaskModal } from '../components/TaskModal';

export function CompletedTasksPage() {
  const { tasks, loading, moveTaskStatus, removeTask } = useData();
  const [query, setQuery] = useState('');
  const [viewTask, setViewTask] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const completedTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks
      .filter((t) => t.status === 'completed')
      .filter((t) => {
        if (!q) return true;
        return [t.title, t.description, t.category, ...(t.labels || [])]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        const ta = a.completedAt?.toMillis?.() ?? a.updatedAt?.toMillis?.() ?? 0;
        const tb = b.completedAt?.toMillis?.() ?? b.updatedAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
  }, [tasks, query]);

  const handleReopen = async (task: Task) => {
    setBusyId(task.id);
    try {
      await moveTaskStatus(task, 'todo');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await removeTask(deleteTarget);
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Completed Tasks
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Review finished work, completion dates, or reopen tasks back to To Do.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search completed history..."
            aria-label="Search completed tasks"
            className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 rounded bg-slate-100 dark:bg-slate-800" />
            ))}
          </div>
        ) : completedTasks.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <CheckCircle2 className="w-9 h-9 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No completed tasks yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Tasks you mark completed or drag into the Completed column will appear here with timestamps.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {completedTasks.map((task) => (
              <li
                key={task.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" />
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => setViewTask(task)}
                      className="text-left text-sm font-medium text-slate-700 dark:text-slate-200 line-through hover:text-indigo-600 dark:hover:text-indigo-400 truncate block max-w-full"
                    >
                      {task.title}
                    </button>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Completed {formatTimestamp(task.completedAt || task.updatedAt)} ·{' '}
                      {PRIORITY_LABELS[task.priority]}
                      {task.category ? ` · ${task.category}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === task.id}
                    onClick={() => handleReopen(task)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap disabled:opacity-60"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reopen
                  </button>
                  <button
                    type="button"
                    disabled={busyId === task.id}
                    onClick={() => setDeleteTarget(task)}
                    aria-label={`Delete ${task.title}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <TaskModal
        open={Boolean(viewTask)}
        mode="view"
        task={viewTask}
        onClose={() => setViewTask(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete completed task?"
        description={`"${deleteTarget?.title ?? 'This task'}" will be permanently removed from your history.`}
        confirmLabel="Delete"
        destructive
        busy={busyId === deleteTarget?.id}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
