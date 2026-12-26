import {
  addDays,
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
  startOfDay,
  subDays,
} from 'date-fns';
import { Timestamp } from 'firebase/firestore';
import { Task, TaskPriority } from '../types';

export function toDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function parseDateKey(dateStr: string | undefined | null): Date | null {
  if (!dateStr) return null;
  const parsed = parseISO(dateStr);
  return isValid(parsed) ? startOfDay(parsed) : null;
}

export function formatShortDate(dateStr: string | undefined | null): string {
  const parsed = parseDateKey(dateStr);
  if (!parsed) return 'No date';
  return format(parsed, 'MMM d, yyyy');
}

export function formatRelativeDue(dateStr: string | undefined | null, status?: Task['status']): string {
  const parsed = parseDateKey(dateStr);
  if (!parsed) return 'No due date';
  const diff = differenceInCalendarDays(parsed, startOfDay(new Date()));
  if (status === 'completed') return format(parsed, 'MMM d');
  if (diff < -1) return `${Math.abs(diff)}d overdue`;
  if (diff === -1) return 'Yesterday';
  if (diff === 0) return 'Due today';
  if (diff === 1) return 'Due tomorrow';
  if (diff <= 7) return `In ${diff}d`;
  return format(parsed, 'MMM d');
}

export function isTaskOverdue(task: Task): boolean {
  if (task.status === 'completed' || !task.dueDate) return false;
  const parsed = parseDateKey(task.dueDate);
  if (!parsed) return false;
  return parsed.getTime() < startOfDay(new Date()).getTime();
}

export function isTaskDueSoon(task: Task, daysAhead = 3): boolean {
  if (task.status === 'completed' || !task.dueDate) return false;
  const parsed = parseDateKey(task.dueDate);
  if (!parsed) return false;
  const diff = differenceInCalendarDays(parsed, startOfDay(new Date()));
  return diff >= 0 && diff <= daysAhead;
}

export function formatTimestamp(ts: Timestamp | null | undefined, pattern = 'MMM d, yyyy · h:mm a'): string {
  if (!ts) return 'Just now';
  try {
    return format(ts.toDate(), pattern);
  } catch {
    return 'Just now';
  }
}

export function getLast7DaysBuckets(tasks: Task[]): { day: string; completed: number; created: number }[] {
  const today = startOfDay(new Date());
  const buckets = Array.from({ length: 7 }, (_, i) => {
    const d = subDays(today, 6 - i);
    return {
      key: toDateKey(d),
      day: format(d, 'EEE'),
      completed: 0,
      created: 0,
    };
  });

  const indexMap = new Map<string, number>();
  buckets.forEach((b, i) => indexMap.set(b.key, i));

  for (const task of tasks) {
    if (task.createdAt) {
      try {
        const key = toDateKey(task.createdAt.toDate());
        const idx = indexMap.get(key);
        if (idx !== undefined) buckets[idx].created += 1;
      } catch {
        // ignore invalid timestamp
      }
    }
    if (task.status === 'completed' && task.completedAt) {
      try {
        const key = toDateKey(task.completedAt.toDate());
        const idx = indexMap.get(key);
        if (idx !== undefined) buckets[idx].completed += 1;
      } catch {
        // ignore invalid timestamp
      }
    }
  }

  return buckets.map(({ day, completed, created }) => ({ day, completed, created }));
}

export const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export const STATUS_LABELS: Record<Task['status'], string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export function getDefaultDueDate(daysFromNow = 3): string {
  return toDateKey(addDays(new Date(), daysFromNow));
}
