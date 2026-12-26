import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createCategory,
  createNotification,
  createTask,
  deleteCategory,
  deleteNotification,
  deleteTask,
  markAllNotificationsRead,
  markNotificationRead,
  seedDefaultCategories,
  subscribeCategories,
  subscribeNotifications,
  subscribeTasks,
  updateTask,
  updateTaskStatus,
} from '../services/firestoreService';
import {
  AppNotification,
  Category,
  DashboardMetrics,
  Task,
  TaskInput,
  TaskStatus,
} from '../types';
import { isTaskDueSoon, isTaskOverdue } from '../utils/dates';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface DataContextValue {
  tasks: Task[];
  categories: Category[];
  notifications: AppNotification[];
  unreadCount: number;
  metrics: DashboardMetrics;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  addTask: (input: TaskInput) => Promise<Task | null>;
  editTask: (task: Task, updates: Partial<TaskInput>) => Promise<void>;
  moveTaskStatus: (task: Task, newStatus: TaskStatus, order?: number) => Promise<void>;
  removeTask: (task: Task) => Promise<void>;
  addCategory: (name: string, color: string) => Promise<void>;
  removeCategory: (categoryId: string) => Promise<void>;
  initializeDefaultCategories: () => Promise<void>;
  markNotificationAsRead: (id: string, read?: boolean) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  removeNotification: (id: string) => Promise<void>;
  scanAndCreateDeadlineAlerts: () => Promise<number>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

function parseUserFriendlyError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('Quota exceeded')) {
    return 'Firestore daily quota exceeded. Usage resets at midnight Pacific.';
  }
  if (raw.includes('Missing or insufficient permissions') || raw.includes('PERMISSION_DENIED')) {
    return 'Permission denied. Make sure your email is verified and you are signed in to the correct account.';
  }
  return 'Could not sync with Firestore. Please check your connection and try again.';
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, profile, authReady, isVerified } = useAuth();
  const { showToast } = useToast();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [tasksLoaded, setTasksLoaded] = useState(false);
  const [catsLoaded, setCatsLoaded] = useState(false);
  const [notifsLoaded, setNotifsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady) return;
    if (!uid) {
      setTasks([]);
      setCategories([]);
      setNotifications([]);
      setTasksLoaded(true);
      setCatsLoaded(true);
      setNotifsLoaded(true);
      setError(null);
      return;
    }

    setTasksLoaded(false);
    setCatsLoaded(false);
    setNotifsLoaded(false);
    setError(null);

    const unsubTasks = subscribeTasks(
      uid,
      (items) => {
        setTasks(items);
        setTasksLoaded(true);
      },
      (err) => {
        setError(parseUserFriendlyError(err));
        setTasksLoaded(true);
      },
    );

    const unsubCats = subscribeCategories(
      uid,
      (items) => {
        setCategories(items);
        setCatsLoaded(true);
      },
      (err) => {
        setError(parseUserFriendlyError(err));
        setCatsLoaded(true);
      },
    );

    const unsubNotifs = subscribeNotifications(
      uid,
      (items) => {
        setNotifications(items);
        setNotifsLoaded(true);
      },
      (err) => {
        setError(parseUserFriendlyError(err));
        setNotifsLoaded(true);
      },
    );

    return () => {
      unsubTasks();
      unsubCats();
      unsubNotifs();
    };
  }, [authReady, uid]);

  const loading = !authReady || (Boolean(uid) && (!tasksLoaded || !catsLoaded || !notifsLoaded));

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const metrics: DashboardMetrics = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'completed').length;
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
    const pending = tasks.filter((t) => t.status === 'todo').length;
    const overdue = tasks.filter((t) => isTaskOverdue(t)).length;
    const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, pending, inProgress, overdue, completionRate };
  }, [tasks]);

  const requireVerified = useCallback((): boolean => {
    if (!uid) {
      showToast('Please sign in first.', 'error');
      return false;
    }
    if (!isVerified) {
      showToast('Please verify your email address before saving changes.', 'error');
      return false;
    }
    return true;
  }, [uid, isVerified, showToast]);

  const addTask = useCallback(
    async (input: TaskInput): Promise<Task | null> => {
      if (!requireVerified() || !uid) return null;
      try {
        const created = await createTask(uid, input);
        showToast('Task created.', 'success');
        if (profile?.notificationsEnabled !== false && input.status === 'completed') {
          createNotification(uid, {
            taskId: created.id,
            type: 'completed',
            title: 'Task completed',
            message: `You completed "${input.title}".`,
          }).catch(() => {});
        }
        return created;
      } catch (err) {
        const msg = parseUserFriendlyError(err);
        setError(msg);
        showToast(msg, 'error');
        return null;
      }
    },
    [uid, requireVerified, showToast, profile?.notificationsEnabled],
  );

  const editTask = useCallback(
    async (task: Task, updates: Partial<TaskInput>) => {
      if (!requireVerified() || !uid) return;
      try {
        await updateTask(task.id, updates, task.status);
        showToast('Task updated.', 'success');
        if (
          profile?.notificationsEnabled !== false &&
          updates.status === 'completed' &&
          task.status !== 'completed'
        ) {
          createNotification(uid, {
            taskId: task.id,
            type: 'completed',
            title: 'Task completed',
            message: `You completed "${updates.title ?? task.title}".`,
          }).catch(() => {});
        }
      } catch (err) {
        const msg = parseUserFriendlyError(err);
        setError(msg);
        showToast(msg, 'error');
      }
    },
    [uid, requireVerified, showToast, profile?.notificationsEnabled],
  );

  const moveTaskStatus = useCallback(
    async (task: Task, newStatus: TaskStatus, order?: number) => {
      if (!requireVerified() || !uid) return;
      try {
        await updateTaskStatus(task.id, newStatus, task.status, order);
        if (newStatus === 'completed' && task.status !== 'completed') {
          showToast(`Completed "${task.title}".`, 'success');
          if (profile?.notificationsEnabled !== false) {
            createNotification(uid, {
              taskId: task.id,
              type: 'completed',
              title: 'Task completed',
              message: `"${task.title}" was moved to Completed.`,
            }).catch(() => {});
          }
        } else if (task.status === 'completed' && newStatus !== 'completed') {
          showToast(`Reopened "${task.title}".`, 'info');
        }
      } catch (err) {
        const msg = parseUserFriendlyError(err);
        setError(msg);
        showToast(msg, 'error');
      }
    },
    [uid, requireVerified, showToast, profile?.notificationsEnabled],
  );

  const removeTask = useCallback(
    async (task: Task) => {
      if (!requireVerified()) return;
      try {
        await deleteTask(task.id);
        showToast('Task deleted.', 'info');
      } catch (err) {
        const msg = parseUserFriendlyError(err);
        setError(msg);
        showToast(msg, 'error');
      }
    },
    [requireVerified, showToast],
  );

  const addCategory = useCallback(
    async (name: string, color: string) => {
      if (!requireVerified() || !uid) return;
      const duplicate = categories.some(
        (c) => c.name.trim().toLowerCase() === name.trim().toLowerCase(),
      );
      if (duplicate) {
        showToast('A category with that name already exists.', 'error');
        return;
      }
      try {
        await createCategory(uid, name, color);
        showToast(`Category "${name}" added.`, 'success');
      } catch (err) {
        const msg = parseUserFriendlyError(err);
        setError(msg);
        showToast(msg, 'error');
      }
    },
    [uid, categories, requireVerified, showToast],
  );

  const removeCategory = useCallback(
    async (categoryId: string) => {
      if (!requireVerified()) return;
      try {
        await deleteCategory(categoryId);
        showToast('Category deleted.', 'info');
      } catch (err) {
        const msg = parseUserFriendlyError(err);
        setError(msg);
        showToast(msg, 'error');
      }
    },
    [requireVerified, showToast],
  );

  const initializeDefaultCategories = useCallback(async () => {
    if (!requireVerified() || !uid) return;
    if (categories.length > 0 || profile?.seededDefaults) {
      showToast('Starter categories are already configured.', 'info');
      return;
    }
    try {
      await seedDefaultCategories(uid);
      showToast('Starter categories added.', 'success');
    } catch (err) {
      const msg = parseUserFriendlyError(err);
      setError(msg);
      showToast(msg, 'error');
    }
  }, [uid, categories.length, profile?.seededDefaults, requireVerified, showToast]);

  const markNotificationAsRead = useCallback(
    async (id: string, read = true) => {
      if (!requireVerified()) return;
      try {
        await markNotificationRead(id, read);
      } catch (err) {
        showToast(parseUserFriendlyError(err), 'error');
      }
    },
    [requireVerified, showToast],
  );

  const markAllAsRead = useCallback(async () => {
    if (!requireVerified()) return;
    try {
      await markAllNotificationsRead(notifications);
      showToast('All notifications marked as read.', 'success');
    } catch (err) {
      showToast(parseUserFriendlyError(err), 'error');
    }
  }, [requireVerified, notifications, showToast]);

  const removeNotification = useCallback(
    async (id: string) => {
      if (!requireVerified()) return;
      try {
        await deleteNotification(id);
      } catch (err) {
        showToast(parseUserFriendlyError(err), 'error');
      }
    },
    [requireVerified, showToast],
  );

  const scanAndCreateDeadlineAlerts = useCallback(async (): Promise<number> => {
    if (!requireVerified() || !uid) return 0;
    const existingKeys = new Set(notifications.map((n) => `${n.taskId}:${n.type}`));
    let created = 0;

    for (const task of tasks) {
      if (created >= 10) break;
      if (isTaskOverdue(task) && !existingKeys.has(`${task.id}:overdue`)) {
        await createNotification(uid, {
          taskId: task.id,
          type: 'overdue',
          title: 'Overdue task',
          message: `"${task.title}" was due on ${task.dueDate}.`,
        });
        created += 1;
      } else if (isTaskDueSoon(task, 2) && !existingKeys.has(`${task.id}:deadline`)) {
        await createNotification(uid, {
          taskId: task.id,
          type: 'deadline',
          title: 'Upcoming deadline',
          message: `"${task.title}" is due on ${task.dueDate}.`,
        });
        created += 1;
      }
    }

    if (created > 0) {
      showToast(`Created ${created} new task alert${created === 1 ? '' : 's'}.`, 'info');
    } else {
      showToast('You are all caught up — no new deadline alerts.', 'success');
    }
    return created;
  }, [requireVerified, uid, tasks, notifications, showToast]);

  return (
    <DataContext.Provider
      value={{
        tasks,
        categories,
        notifications,
        unreadCount,
        metrics,
        loading,
        error,
        clearError: () => setError(null),
        addTask,
        editTask,
        moveTaskStatus,
        removeTask,
        addCategory,
        removeCategory,
        initializeDefaultCategories,
        markNotificationAsRead,
        markAllAsRead,
        removeNotification,
        scanAndCreateDeadlineAlerts,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
