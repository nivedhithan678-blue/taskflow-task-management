import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Check,
  Columns3,
  LineChart,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

const HERO_IMG = '/src/assets/images/hero_taskflow_workspace_1798302057244.jpg';
const STUDIO_IMG = '/src/assets/images/feature_planning_studio_1798302058695.jpg';

const FEATURES = [
  {
    index: '01.',
    title: 'Real-Time Task Workspace',
    description:
      'Create, edit, categorize, and label tasks with instant Firestore synchronization across tabs and devices.',
    icon: Check,
  },
  {
    index: '02.',
    title: 'Drag-and-Drop Kanban Board',
    description:
      'Move tasks smoothly between To Do, In Progress, and Completed columns with automatic database persistence.',
    icon: Columns3,
  },
  {
    index: '03.',
    title: 'Monthly & Weekly Calendar',
    description:
      'Visualize upcoming deadlines on a structured calendar grid and click any date to schedule a task immediately.',
    icon: Calendar,
  },
  {
    index: '04.',
    title: 'Productivity Analytics',
    description:
      'Track completion rates, overdue pressure, weekly output velocity, and priority distribution from live task records.',
    icon: LineChart,
  },
];

const PLANS = [
  {
    name: 'Personal',
    audience: 'For focused individuals',
    price: '$0',
    cadence: 'Free forever',
    highlights: [
      'Unlimited personal tasks and labels',
      'Kanban board with persistent drag-and-drop',
      'Monthly and weekly calendar views',
      'Deadline alerts and dark mode',
    ],
    cta: 'Start free',
    featured: false,
  },
  {
    name: 'Pro',
    audience: 'For product leads and builders',
    price: '$12',
    cadence: 'Per member / month (informational)',
    highlights: [
      'Custom color-coded categories',
      'Priority distribution and weekly charts',
      'Completed task audit history and reopening',
      'Google and email/password authentication',
    ],
    cta: 'Create workspace',
    featured: true,
  },
  {
    name: 'Team',
    audience: 'For scaling operations',
    price: '$29',
    cadence: 'Per workspace / month (informational)',
    highlights: [
      'Shared project boards and sprint cycles',
      'Role-based Firestore security rules',
      'Scheduled deadline digest preferences',
      'Priority onboarding and deployment guide',
    ],
    cta: 'Get started',
    featured: false,
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const primaryHref = user ? '/app/dashboard' : '/signup';
  const primaryLabel = user ? 'Open Dashboard' : 'Get started';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F1A] text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            TaskFlow
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#features"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#workflow"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <a
              href="#pricing"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
            <Link
              to={user ? '/app/dashboard' : '/login'}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Dashboard' : 'Sign in'}
            </Link>
          </nav>

          <div className="shrink-0">
            <Link
              to={primaryHref}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <span>{primaryLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 tracking-wide mb-4">
                Built on Firebase Auth &amp; Cloud Firestore
              </p>
              <h1
                className="font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)' }}
              >
                Clear priorities and calm execution in one workspace.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                TaskFlow combines structured task lists, a drag-and-drop Kanban board, monthly and
                weekly deadline calendars, and real-time progress charts so your day stays focused.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={primaryHref}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <span>{user ? 'Go to Workspace' : 'Create free account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                {!user && (
                  <Link
                    to="/login"
                    className="inline-flex items-center px-5 py-3 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    Sign in to existing account
                  </Link>
                )}
              </div>
              <div className="mt-8 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span>Google &amp; email authentication</span>
                <span aria-hidden="true">·</span>
                <span>Owner-scoped Firestore rules</span>
                <span aria-hidden="true">·</span>
                <span>Light &amp; dark mode</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] sm:min-h-[380px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-indigo-950 via-slate-900 to-violet-950">
                <img
                  src={HERO_IMG}
                  alt="Minimalist architectural workspace desk representing TaskFlow planning"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 text-white">
                  <p className="text-xs text-indigo-200 mb-1">Unified workspace</p>
                  <p className="text-sm sm:text-base font-medium leading-snug">
                    Dashboard metrics, Kanban transitions, and calendar dates sync from a single database.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Grounding capability strip below hero split */}
          <div className="mt-14 pt-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                4
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Firestore collections (users, tasks, categories, notifications)
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                3
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Core views: list table, Kanban board, and calendar grid
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                2
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Live Recharts visualizations fed by your real tasks
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                100%
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                User-scoped security rules enforcing owner isolation
              </p>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section
          id="features"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 py-20"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Everything required to capture, organize, and close out work
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                Every control connects directly to Cloud Firestore so edits, status shifts, and
                deadlines persist reliably across every screen size.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="p-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 transition-colors hover:border-indigo-300 dark:hover:border-indigo-700"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                        {feat.index}
                      </span>
                      <Icon className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Workflow / Benefits Section */}
        <section id="workflow" className="max-w-7xl mx-auto px-6 lg:px-8 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-200 to-indigo-100 dark:from-slate-800 dark:to-indigo-950">
                <img
                  src={STUDIO_IMG}
                  alt="Structured indigo planning cards arranged in three columns"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Designed around daily focus instead of busywork
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                Reduce context switching with a streamlined lifecycle from initial task capture to
                completed archive history.
              </p>

              <div className="mt-8 divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
                <div className="py-4">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Scoped security by default
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    Firestore queries and security rules strictly isolate every profile, task,
                    category, and notification to its authenticated owner.
                  </p>
                </div>
                <div className="py-4">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Proactive deadline awareness
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    Overdue items surface in the dashboard, calendar, and notification center with
                    one-click reopening or rescheduling.
                  </p>
                </div>
                <div className="py-4">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Fast keyboard-friendly modals and filters
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    Search across titles, descriptions, categories, and labels while sorting by due
                    date, priority, or recency.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Informational Pricing Section */}
        <section
          id="pricing"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 py-20"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Transparent plans (informational preview)
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
                No payment is collected in this workspace. Sign up to start using all core TaskFlow
                features right away.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {PLANS.map((plan) => (
                <div
                  key={plan.name}
                  className={`flex flex-col p-7 rounded-xl border ${
                    plan.featured
                      ? 'border-indigo-500 dark:border-indigo-500 bg-white dark:bg-slate-900'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70'
                  }`}
                >
                  <div className="mb-5">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      {plan.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {plan.audience}
                    </p>
                  </div>
                  <div className="mb-6">
                    <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                      {plan.price}
                    </span>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {plan.cadence}
                    </p>
                  </div>
                  <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-300 flex-1">
                    {plan.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to={primaryHref}
                    className={`mt-8 inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      plan.featured
                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        : 'border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {plan.cta}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="max-w-7xl mx-auto px-6 lg:px-8 py-20">
          <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 px-6 py-12 sm:px-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Ready to bring order to your week?
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl">
                Create your TaskFlow account and start organizing tasks on your personal board in
                under a minute.
              </p>
            </div>
            <Link
              to={primaryHref}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <span>{primaryLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-10">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span
              className="font-bold text-slate-900 dark:text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              TaskFlow
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 text-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              Protected with Firebase Security Rules
            </span>
          </div>
          <div className="flex items-center gap-5 text-xs">
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-white">
              Sign in
            </Link>
            <Link to="/signup" className="hover:text-slate-900 dark:hover:text-white">
              Create account
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white"
            >
              {resolvedTheme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" /> Light
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" /> Dark
                </>
              )}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
