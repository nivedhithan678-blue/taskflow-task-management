import { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { GripVertical, Plus } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { Task, TaskStatus } from '../types';
import { formatRelativeDue, isTaskOverdue, PRIORITY_LABELS } from '../utils/dates';
import { TaskModal } from '../components/TaskModal';

const COLUMNS: { id: TaskStatus; title: string; emptyText: string }[] = [
  { id: 'todo', title: 'To Do', emptyText: 'Drop tasks here to queue them up.' },
  { id: 'in_progress', title: 'In Progress', emptyText: 'Move active tasks here.' },
  { id: 'completed', title: 'Completed', emptyText: 'Drop finished tasks here.' },
];

function KanbanCard({
  task,
  isOverlay = false,
  onOpen,
}: {
  task: Task;
  isOverlay?: boolean;
  onOpen: (task: Task) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { task },
  });

  const overdue = isTaskOverdue(task);
  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={style}
      className={`group rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 transition-shadow ${
        isDragging ? 'opacity-40' : 'opacity-100'
      } ${isOverlay ? 'shadow-xl ring-2 ring-indigo-500/40 rotate-1' : 'hover:border-indigo-300 dark:hover:border-indigo-600'}`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          {...(isOverlay ? {} : listeners)}
          {...(isOverlay ? {} : attributes)}
          aria-label={`Drag ${task.title}`}
          className="mt-0.5 text-slate-300 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-300 cursor-grab active:cursor-grabbing shrink-0"
        >
          <GripVertical className="w-4 h-4" />
        </button>

        <div className="flex-1 min-w-0">
          <button
            type="button"
            onClick={() => onOpen(task)}
            className="text-left text-sm font-medium text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors leading-snug w-full"
          >
            {task.title}
          </button>

          {task.description && (
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
              {task.description}
            </p>
          )}

          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
            <span
              className={`font-medium ${
                task.priority === 'urgent'
                  ? 'text-rose-600 dark:text-rose-400'
                  : task.priority === 'high'
                    ? 'text-amber-600 dark:text-amber-400'
                    : task.priority === 'medium'
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {PRIORITY_LABELS[task.priority]}
              {task.category ? ` · ${task.category}` : ''}
            </span>
            <span
              className={`font-mono tabular-nums whitespace-nowrap ${
                overdue
                  ? 'text-rose-600 dark:text-rose-400 font-medium'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              {task.dueDate ? formatRelativeDue(task.dueDate, task.status) : 'No date'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function KanbanColumn({
  id,
  title,
  emptyText,
  tasks,
  onAdd,
  onOpenTask,
}: {
  id: TaskStatus;
  title: string;
  emptyText: string;
  tasks: Task[];
  onAdd: (status: TaskStatus) => void;
  onOpenTask: (task: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-xl border min-h-[460px] p-4 transition-colors ${
        isOver
          ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20'
          : 'border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/50'
      }`}
    >
      <div className="flex items-center justify-between mb-4 px-1">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {tasks.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onAdd(id)}
          aria-label={`Add task to ${title}`}
          className="p-1 rounded-md text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-white dark:hover:bg-slate-800 transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 space-y-3">
        {tasks.length === 0 ? (
          <div className="h-28 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center p-4 text-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">{emptyText}</p>
          </div>
        ) : (
          tasks.map((task) => <KanbanCard key={task.id} task={task} onOpen={onOpenTask} />)
        )}
      </div>
    </div>
  );
}

export function KanbanPage() {
  const { tasks, loading, moveTaskStatus } = useData();
  const [activeDragTask, setActiveDragTask] = useState<Task | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'view' | 'edit'>('create');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [initialStatus, setInitialStatus] = useState<TaskStatus>('todo');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  const grouped = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      todo: [],
      in_progress: [],
      completed: [],
    };
    for (const t of tasks) {
      map[t.status]?.push(t);
    }
    for (const status of Object.keys(map) as TaskStatus[]) {
      map[status].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }
    return map;
  }, [tasks]);

  const handleDragStart = (event: DragStartEvent) => {
    const task = event.active.data.current?.task as Task | undefined;
    if (task) setActiveDragTask(task);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveDragTask(null);
    const { active, over } = event;
    if (!over) return;
    const task = tasks.find((t) => t.id === active.id);
    const targetColumn = over.id as TaskStatus;
    if (!task || !['todo', 'in_progress', 'completed'].includes(targetColumn)) return;
    if (task.status === targetColumn) return;

    await moveTaskStatus(task, targetColumn, Date.now());
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Kanban Board
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Drag cards between columns to update status — changes save automatically to Firestore.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSelectedTask(null);
            setInitialStatus('todo');
            setModalMode('create');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add task
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 animate-pulse">
          {COLUMNS.map((c) => (
            <div
              key={c.id}
              className="h-[460px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
            {COLUMNS.map((col) => (
              <KanbanColumn
                key={col.id}
                id={col.id}
                title={col.title}
                emptyText={col.emptyText}
                tasks={grouped[col.id]}
                onAdd={(status) => {
                  setSelectedTask(null);
                  setInitialStatus(status);
                  setModalMode('create');
                  setModalOpen(true);
                }}
                onOpenTask={(task) => {
                  setSelectedTask(task);
                  setModalMode('view');
                  setModalOpen(true);
                }}
              />
            ))}
          </div>

          <DragOverlay>
            {activeDragTask ? (
              <KanbanCard task={activeDragTask} isOverlay onOpen={() => {}} />
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      <TaskModal
        open={modalOpen}
        mode={modalMode}
        task={selectedTask}
        initialStatus={initialStatus}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
