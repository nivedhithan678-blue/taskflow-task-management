import { z } from 'zod';

// Synchronized verbatim with firebase-blueprint.json constraints
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DATE_PATTERN = /^$|^\d{4}-\d{2}-\d{2}$/;
export const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export const LIMITS = {
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 80,
  EMAIL_MAX: 254,
  PHOTO_URL_MAX: 500,
  TASK_TITLE_MIN: 1,
  TASK_TITLE_MAX: 160,
  TASK_DESCRIPTION_MAX: 4000,
  CATEGORY_NAME_MIN: 1,
  CATEGORY_NAME_MAX: 40,
  TASK_CATEGORY_MAX: 64,
  MAX_LABELS: 10,
  LABEL_MAX_LEN: 32,
  NOTIFICATION_TITLE_MAX: 160,
  NOTIFICATION_MESSAGE_MAX: 500,
} as const;

export const taskFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(LIMITS.TASK_TITLE_MIN, 'Task title is required.')
      .max(LIMITS.TASK_TITLE_MAX, `Title must be ${LIMITS.TASK_TITLE_MAX} characters or fewer.`),
    description: z
      .string()
      .max(LIMITS.TASK_DESCRIPTION_MAX, `Description must be ${LIMITS.TASK_DESCRIPTION_MAX} characters or fewer.`),
    status: z.enum(['todo', 'in_progress', 'completed']),
    priority: z.enum(['low', 'medium', 'high', 'urgent']),
    category: z.string().trim().max(LIMITS.TASK_CATEGORY_MAX, 'Category name is too long.'),
    labels: z
      .array(z.string().trim().min(1).max(LIMITS.LABEL_MAX_LEN))
      .max(LIMITS.MAX_LABELS, `You can add up to ${LIMITS.MAX_LABELS} labels.`),
    startDate: z.string().regex(DATE_PATTERN, 'Start date must be YYYY-MM-DD.'),
    dueDate: z.string().regex(DATE_PATTERN, 'Due date must be YYYY-MM-DD.'),
  })
  .refine(
    (val) => {
      if (val.startDate && val.dueDate) {
        return val.dueDate >= val.startDate;
      }
      return true;
    },
    {
      message: 'Due date cannot be earlier than start date.',
      path: ['dueDate'],
    },
  );

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(LIMITS.CATEGORY_NAME_MIN, 'Category name is required.')
    .max(LIMITS.CATEGORY_NAME_MAX, `Category must be ${LIMITS.CATEGORY_NAME_MAX} characters or fewer.`),
  color: z.string().regex(HEX_COLOR_PATTERN, 'Select a valid hex color (e.g. #4F46E5).'),
});

export const profileFormSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(LIMITS.DISPLAY_NAME_MIN, 'Display name is required.')
    .max(LIMITS.DISPLAY_NAME_MAX, `Name must be ${LIMITS.DISPLAY_NAME_MAX} characters or fewer.`),
  photoURL: z
    .string()
    .trim()
    .max(LIMITS.PHOTO_URL_MAX, 'Avatar URL is too long.')
    .refine(
      (val) => {
        if (!val) return true;
        return val.startsWith('https://') || val.startsWith('http://') || val.startsWith('/src/assets/');
      },
      { message: 'Enter a valid http(s) image URL.' },
    ),
  theme: z.enum(['light', 'dark', 'system']),
  notificationsEnabled: z.boolean(),
  emailAlerts: z.boolean(),
});

export const emailSchema = z
  .string()
  .trim()
  .min(3, 'Enter your email address.')
  .max(LIMITS.EMAIL_MAX, 'Email is too long.')
  .email('Enter a valid email address.');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password is too long.');

export function sanitizeLabels(raw: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    const clean = item.trim().slice(0, LIMITS.LABEL_MAX_LEN);
    const key = clean.toLowerCase();
    if (clean && !seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
    if (result.length >= LIMITS.MAX_LABELS) break;
  }
  return result;
}
