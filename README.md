# TaskFlow

TaskFlow is a full-featured SaaS task management workspace built with **React**, **TypeScript**, **Tailwind CSS**, **React Router**, **Recharts**, **@dnd-kit**, and **Firebase (Authentication + Cloud Firestore)**.

# TaskFlow – Task Management Application

🚀 **Live Demo:** https://taskflow-task-manage.ai.studio/

## Features

- **Landing Page** — Hero introduction, feature highlights, workflow benefits, informational pricing preview, and theme toggle.
- **Authentication** — Google Sign-In, Email/Password sign-up and login, forgot password & reset password flow, email verification checks, and protected application routes.
- **Main Dashboard** — Live KPI counters (Total, Completed, Pending, In Progress, Overdue, Completion Rate), Weekly Productivity bar chart, Priority Distribution donut chart, Recent Tasks, and Upcoming Deadlines.
- **Task Management & My Tasks** — Full Firestore CRUD, search, status/priority/category filters, sorting, labels, descriptions, quick category creation, and confirmation dialogs.
- **Kanban Board** — Drag-and-drop cards between **To Do**, **In Progress**, and **Completed** with automatic persistence to Firestore.
- **Calendar** — Monthly and weekly views showing real task deadlines with click-to-create date cells.
- **Completed Tasks** — History of finished tasks with completion timestamps and one-click reopening.
- **Notifications** — Deadline alerts, overdue task scanning, completion updates, filtering, and read/unread management.
- **Profile Settings** — Display name, avatar URL, theme preferences (Light / Dark / System), custom category manager, email/password updates (for email/password accounts), and sign-out confirmation.

## Firestore Data Model

All collections are strictly scoped to the authenticated owner (`userId == request.auth.uid`):

- `users/{userId}` — Private profile document and preferences.
- `tasks/{taskId}` — `id`, `userId`, `title`, `description`, `status`, `priority`, `category`, `labels`, `startDate`, `dueDate`, `completedAt`, `order`, `createdAt`, `updatedAt`.
- `categories/{categoryId}` — `id`, `userId`, `name`, `color`, `createdAt`, `updatedAt`.
- `notifications/{notificationId}` — `id`, `userId`, `taskId`, `type`, `title`, `message`, `read`, `createdAt`, `updatedAt`.

See `firebase-blueprint.json` for the complete schema blueprint and `firestore.rules` for the hardened security rules.

## Installation

```bash
npm install
npm run dev
```

The app runs on port `3000`.

## Firebase Setup Notes

1. Google Sign-In and Cloud Firestore are provisioned via `firebase-applet-config.json`.
2. **To enable Email/Password Sign-Up & Login**: open the [Firebase Console](https://console.firebase.google.com/) for your project, go to **Authentication → Sign-in method**, and enable **Email/Password**.
3. **Email verification**: write operations in `firestore.rules` require `request.auth.token.email_verified == true`. Google Sign-In accounts are verified automatically; email/password accounts receive a verification link and can resend/refresh status inside the app.
4. Before sharing the app broadly, review `firestore.rules` and tailor limits/quotas for your organization.

## Build & Deployment

```bash
npm run lint
npm run build
```

Deploy the generated `dist/` folder to Firebase Hosting, Cloud Run, Vercel, or Netlify, and deploy `firestore.rules` via the Firebase CLI (`firebase deploy --only firestore:rules`) or AI Studio's rule deployment flow.
