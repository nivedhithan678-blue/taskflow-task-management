import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  AppNotification,
  Category,
  NotificationType,
  Task,
  TaskInput,
  TaskStatus,
  ThemePreference,
  UserProfile,
} from '../types';
import { LIMITS, sanitizeLabels } from '../utils/validation';

const DEFAULT_CATEGORIES: { name: string; color: string }[] = [
  { name: 'Product', color: '#4F46E5' },
  { name: 'Engineering', color: '#7C3AED' },
  { name: 'Design', color: '#0284C7' },
  { name: 'Operations', color: '#059669' },
  { name: 'Personal', color: '#D97706' },
];

export const QUERY_LIMITS = {
  TASKS: 200,
  CATEGORIES: 50,
  NOTIFICATIONS: 50,
} as const;

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as UserProfile);
      } else {
        onData(null);
      }
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}

export async function ensureUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  emailVerified: boolean;
}): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  try {
    const snap = await getDoc(userRef);
    const safeName = (user.displayName || user.email?.split('@')[0] || 'TaskFlow User')
      .trim()
      .slice(0, LIMITS.DISPLAY_NAME_MAX);
    const safeEmail = (user.email || '').trim().slice(0, LIMITS.EMAIL_MAX);
    const safePhoto = (user.photoURL || '').trim().slice(0, LIMITS.PHOTO_URL_MAX);

    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: safeName,
        email: safeEmail,
        photoURL: safePhoto,
        theme: 'system' as ThemePreference,
        notificationsEnabled: true,
        emailAlerts: true,
        seededDefaults: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateUserProfileDoc(
  uid: string,
  updates: Partial<Pick<UserProfile, 'displayName' | 'photoURL' | 'theme' | 'notificationsEnabled' | 'emailAlerts' | 'email' | 'seededDefaults'>>,
): Promise<void> {
  const path = `users/${uid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.displayName !== undefined) {
    payload.displayName = updates.displayName.trim().slice(0, LIMITS.DISPLAY_NAME_MAX);
  }
  if (updates.photoURL !== undefined) {
    payload.photoURL = updates.photoURL.trim().slice(0, LIMITS.PHOTO_URL_MAX);
  }
  if (updates.email !== undefined) {
    payload.email = updates.email.trim().slice(0, LIMITS.EMAIL_MAX);
  }
  if (updates.theme !== undefined) {
    payload.theme = updates.theme;
  }
  if (updates.notificationsEnabled !== undefined) {
    payload.notificationsEnabled = updates.notificationsEnabled;
  }
  if (updates.emailAlerts !== undefined) {
    payload.emailAlerts = updates.emailAlerts;
  }
  if (updates.seededDefaults !== undefined) {
    payload.seededDefaults = updates.seededDefaults;
  }

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export function subscribeTasks(
  uid: string,
  onData: (tasks: Task[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  const path = 'tasks';
  const q = query(
    collection(db, path),
    where('userId', '==', uid),
    limit(QUERY_LIMITS.TASKS),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        ...(d.data() as Task),
        id: d.id,
      }));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}

export async function createTask(uid: string, input: TaskInput): Promise<Task> {
  const taskRef = doc(collection(db, 'tasks'));
  const path = `tasks/${taskRef.id}`;
  const isCompleted = input.status === 'completed';

  const payload = {
    id: taskRef.id,
    userId: uid,
    title: input.title.trim().slice(0, LIMITS.TASK_TITLE_MAX),
    description: input.description.slice(0, LIMITS.TASK_DESCRIPTION_MAX),
    status: input.status,
    priority: input.priority,
    category: input.category.trim().slice(0, LIMITS.TASK_CATEGORY_MAX),
    labels: sanitizeLabels(input.labels),
    startDate: input.startDate || '',
    dueDate: input.dueDate || '',
    completedAt: isCompleted ? serverTimestamp() : null,
    order: typeof input.order === 'number' ? input.order : Date.now(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(taskRef, payload);
    return {
      ...payload,
      completedAt: null,
      createdAt: null,
      updatedAt: null,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateTask(
  taskId: string,
  updates: Partial<TaskInput>,
  previousStatus?: TaskStatus,
): Promise<void> {
  const path = `tasks/${taskId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.title !== undefined) {
    payload.title = updates.title.trim().slice(0, LIMITS.TASK_TITLE_MAX);
  }
  if (updates.description !== undefined) {
    payload.description = updates.description.slice(0, LIMITS.TASK_DESCRIPTION_MAX);
  }
  if (updates.priority !== undefined) {
    payload.priority = updates.priority;
  }
  if (updates.category !== undefined) {
    payload.category = updates.category.trim().slice(0, LIMITS.TASK_CATEGORY_MAX);
  }
  if (updates.labels !== undefined) {
    payload.labels = sanitizeLabels(updates.labels);
  }
  if (updates.startDate !== undefined) {
    payload.startDate = updates.startDate || '';
  }
  if (updates.dueDate !== undefined) {
    payload.dueDate = updates.dueDate || '';
  }
  if (updates.order !== undefined) {
    payload.order = updates.order;
  }
  if (updates.status !== undefined) {
    payload.status = updates.status;
    if (updates.status === 'completed' && previousStatus !== 'completed') {
      payload.completedAt = serverTimestamp();
    } else if (updates.status !== 'completed' && previousStatus === 'completed') {
      payload.completedAt = null;
    }
  }

  try {
    await updateDoc(doc(db, 'tasks', taskId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateTaskStatus(
  taskId: string,
  newStatus: TaskStatus,
  previousStatus: TaskStatus,
  order?: number,
): Promise<void> {
  const path = `tasks/${taskId}`;
  const payload: Record<string, unknown> = {
    status: newStatus,
    updatedAt: serverTimestamp(),
  };

  if (order !== undefined) {
    payload.order = order;
  }
  if (newStatus === 'completed' && previousStatus !== 'completed') {
    payload.completedAt = serverTimestamp();
  } else if (newStatus !== 'completed' && previousStatus === 'completed') {
    payload.completedAt = null;
  }

  try {
    await updateDoc(doc(db, 'tasks', taskId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteTask(taskId: string): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export function subscribeCategories(
  uid: string,
  onData: (categories: Category[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  const path = 'categories';
  const q = query(
    collection(db, path),
    where('userId', '==', uid),
    limit(QUERY_LIMITS.CATEGORIES),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        ...(d.data() as Category),
        id: d.id,
      }));
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}

export async function createCategory(uid: string, name: string, color: string): Promise<void> {
  const catRef = doc(collection(db, 'categories'));
  const path = `categories/${catRef.id}`;
  try {
    await setDoc(catRef, {
      id: catRef.id,
      userId: uid,
      name: name.trim().slice(0, LIMITS.CATEGORY_NAME_MAX),
      color,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Explicit one-time starter category setup triggered by user or onboarding button.
export async function seedDefaultCategories(uid: string): Promise<void> {
  const path = 'categories';
  try {
    const batch = writeBatch(db);
    for (const cat of DEFAULT_CATEGORIES) {
      const ref = doc(collection(db, 'categories'));
      batch.set(ref, {
        id: ref.id,
        userId: uid,
        name: cat.name,
        color: cat.color,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'users', uid), {
      seededDefaults: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export function subscribeNotifications(
  uid: string,
  onData: (notifications: AppNotification[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  const path = 'notifications';
  const q = query(
    collection(db, path),
    where('userId', '==', uid),
    limit(QUERY_LIMITS.NOTIFICATIONS),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        ...(d.data() as AppNotification),
        id: d.id,
      }));
      items.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? Date.now();
        const tb = b.createdAt?.toMillis?.() ?? Date.now();
        return tb - ta;
      });
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}

export async function createNotification(
  uid: string,
  input: {
    taskId?: string;
    type: NotificationType;
    title: string;
    message: string;
  },
): Promise<void> {
  const notifRef = doc(collection(db, 'notifications'));
  const path = `notifications/${notifRef.id}`;
  try {
    await setDoc(notifRef, {
      id: notifRef.id,
      userId: uid,
      taskId: input.taskId || '',
      type: input.type,
      title: input.title.trim().slice(0, LIMITS.NOTIFICATION_TITLE_MAX),
      message: input.message.trim().slice(0, LIMITS.NOTIFICATION_MESSAGE_MAX),
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function markNotificationRead(notificationId: string, read = true): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(notifications: AppNotification[]): Promise<void> {
  const unread = notifications.filter((n) => !n.read);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const item of unread.slice(0, 50)) {
      batch.update(doc(db, 'notifications', item.id), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'notifications');
  }
}

export async function deleteNotification(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await deleteDoc(doc(db, 'notifications', notificationId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
