import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { NotificationType } from '../types';
import { formatTimestamp } from '../utils/dates';

export function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    loading,
    markNotificationAsRead,
    markAllAsRead,
    removeNotification,
    scanAndCreateDeadlineAlerts,
  } = useData();

  const [filter, setFilter] = useState<'all' | 'unread' | NotificationType>('all');
  const [scanning, setScanning] = useState(false);

  const visible = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === 'all') return true;
      if (filter === 'unread') return !n.read;
      return n.type === filter;
    });
  }, [notifications, filter]);

  const handleScan = async () => {
    setScanning(true);
    try {
      await scanAndCreateDeadlineAlerts();
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Notifications
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Deadline reminders, overdue alerts, and completion updates ({unreadCount} unread).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleScan}
            disabled={scanning}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
            Check deadlines
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllAsRead()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <CheckCheck className="w-4 h-4" />
              Mark all read
            </button>
          )}
        </div>
      </div>

      {/* Interactive Filter Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'unread', label: 'Unread' },
            { id: 'overdue', label: 'Overdue' },
            { id: 'deadline', label: 'Deadlines' },
            { id: 'completed', label: 'Completed' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              filter === tab.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-14 rounded bg-slate-100 dark:bg-slate-800" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Bell className="w-9 h-9 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No notifications to show
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Use "Check deadlines" above to generate alerts for upcoming or overdue tasks.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {visible.map((item) => (
              <li
                key={item.id}
                className={`px-5 py-4 flex items-start justify-between gap-4 transition-colors ${
                  item.read
                    ? 'bg-white dark:bg-slate-900'
                    : 'bg-indigo-50/40 dark:bg-indigo-950/20'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`mt-0.5 shrink-0 ${
                      item.type === 'overdue'
                        ? 'text-rose-600 dark:text-rose-400'
                        : item.type === 'completed'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-indigo-600 dark:text-indigo-400'
                    }`}
                  >
                    {item.type === 'overdue' ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : item.type === 'completed' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <CalendarClock className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`text-sm ${
                        item.read
                          ? 'font-medium text-slate-700 dark:text-slate-300'
                          : 'font-semibold text-slate-900 dark:text-white'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      {item.message}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 tabular-nums">
                      {formatTimestamp(item.createdAt)}
                      {!item.read ? ' · Unread' : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => markNotificationAsRead(item.id, !item.read)}
                    className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    {item.read ? 'Mark unread' : 'Mark read'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeNotification(item.id)}
                    aria-label="Delete notification"
                    className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
