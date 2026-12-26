import { Timestamp } from 'firebase/firestore';

export type TaskStatus = 'todo' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type ThemePreference = 'light' | 'dark' | 'system';
export type NotificationType = 'deadline' | 'overdue' | 'completed' | 'system';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  theme: ThemePreference;
  notificationsEnabled: boolean;
  emailAlerts: boolean;
  seededDefaults?: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  labels: string[];
  startDate: string; // YYYY-MM-DD or ''
  dueDate: string; // YYYY-MM-DD or ''
  completedAt: Timestamp | null;
  order: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TaskInput {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  labels: string[];
  startDate: string;
  dueDate: string;
  order?: number;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  color: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AppNotification {
  id: string;
  userId: string;
  taskId: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type TaskSortOption = 'dueDateAsc' | 'dueDateDesc' | 'priorityDesc' | 'createdDesc' | 'titleAsc';

export interface DashboardMetrics {
  total: number;
  completed: number;
  pending: number;
  inProgress: number;
  overdue: number;
  completionRate: number;
}
