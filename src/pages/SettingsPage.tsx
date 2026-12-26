import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Plus, Trash2 } from 'lucide-react';
import { formatAuthError, useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { ThemePreference } from '../types';
import {
  categoryFormSchema,
  emailSchema,
  LIMITS,
  passwordSchema,
  profileFormSchema,
} from '../utils/validation';
import { ConfirmDialog } from '../components/ConfirmDialog';

const DEFAULT_AVATAR = '/src/assets/images/avatar_user_default_1798302058972.jpg';
const CATEGORY_SWATCHES = ['#4F46E5', '#7C3AED', '#0284C7', '#059669', '#D97706', '#DC2626'];

export function SettingsPage() {
  const {
    user,
    profile,
    updateAccountProfile,
    changeAccountPassword,
    changeAccountEmail,
    logout,
  } = useAuth();
  const { categories, addCategory, removeCategory } = useData();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const isPasswordProvider = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password'),
  );

  // Profile fields
  const [displayName, setDisplayName] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [selectedTheme, setSelectedTheme] = useState<ThemePreference>(theme);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

  // Email change fields
  const [newEmail, setNewEmail] = useState('');
  const [emailCurrentPassword, setEmailCurrentPassword] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);

  // Password change fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Category manager
  const [catName, setCatName] = useState('');
  const [catColor, setCatColor] = useState(CATEGORY_SWATCHES[0]);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || '');
    setPhotoURL(profile?.photoURL || user?.photoURL || '');
    setSelectedTheme(profile?.theme || theme);
    setNotificationsEnabled(profile?.notificationsEnabled ?? true);
    setEmailAlerts(profile?.emailAlerts ?? true);
  }, [profile, user, theme]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const check = profileFormSchema.safeParse({
      displayName,
      photoURL,
      theme: selectedTheme,
      notificationsEnabled,
      emailAlerts,
    });
    if (!check.success) {
      showToast(check.error.issues[0].message, 'error');
      return;
    }

    setSavingProfile(true);
    try {
      await updateAccountProfile(check.data);
      showToast('Profile preferences saved.', 'success');
    } catch (err) {
      showToast(formatAuthError(err), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdateEmail = async (e: FormEvent) => {
    e.preventDefault();
    const check = emailSchema.safeParse(newEmail);
    if (!check.success) {
      showToast(check.error.issues[0].message, 'error');
      return;
    }
    if (!emailCurrentPassword) {
      showToast('Enter your current password to confirm email change.', 'error');
      return;
    }
    setSavingEmail(true);
    try {
      await changeAccountEmail(emailCurrentPassword, check.data);
      setNewEmail('');
      setEmailCurrentPassword('');
      showToast('Verification link sent to your new email address.', 'success');
    } catch (err) {
      showToast(formatAuthError(err), 'error');
    } finally {
      setSavingEmail(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      showToast('Enter your current password.', 'error');
      return;
    }
    const check = passwordSchema.safeParse(newPassword);
    if (!check.success) {
      showToast(check.error.issues[0].message, 'error');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await changeAccountPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(formatAuthError(err), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    const check = categoryFormSchema.safeParse({ name: catName, color: catColor });
    if (!check.success) {
      showToast(check.error.issues[0].message, 'error');
      return;
    }
    await addCategory(check.data.name, check.data.color);
    setCatName('');
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Profile Settings
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage your account profile, appearance, categories, and security settings.
        </p>
      </div>

      {/* Profile & Preferences */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <img
            src={photoURL || DEFAULT_AVATAR}
            alt={displayName || 'Profile avatar'}
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate">
              {displayName || 'TaskFlow User'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {user?.email || 'No email'} · {isPasswordProvider ? 'Email/Password' : 'Google Account'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="settings-name"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Username / Display name
            </label>
            <input
              id="settings-name"
              type="text"
              maxLength={LIMITS.DISPLAY_NAME_MAX}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="settings-photo"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Profile picture URL
            </label>
            <input
              id="settings-photo"
              type="url"
              maxLength={LIMITS.PHOTO_URL_MAX}
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>
        </div>

        <div className="pt-2">
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
            Theme preference
          </span>
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
            {(['light', 'dark', 'system'] as ThemePreference[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setSelectedTheme(opt);
                  setTheme(opt);
                }}
                className={`px-4 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                  selectedTheme === opt
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Enable in-app completion &amp; deadline notifications</span>
          </label>
          <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Save email deadline alert preference</span>
          </label>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save profile'}
          </button>
        </div>
      </form>

      {/* Categories Manager */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Categories</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Organize tasks by custom workspace categories stored in Firestore.
          </p>
        </div>

        <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            maxLength={LIMITS.CATEGORY_NAME_MAX}
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="New category name"
            className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
          />
          <div className="flex items-center gap-2">
            {CATEGORY_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setCatColor(hex)}
                aria-label={`Select color ${hex}`}
                className={`w-6 h-6 rounded-md border ${
                  catColor === hex ? 'ring-2 ring-offset-2 ring-indigo-500 border-white' : 'border-transparent'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <button
              type="submit"
              className="ml-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </form>

        {categories.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 pt-2">
            No custom categories yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
            {categories.map((cat) => (
              <li key={cat.id} className="py-2.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200">
                  <span
                    className="w-3 h-3 rounded-sm shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span>{cat.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => removeCategory(cat.id)}
                  aria-label={`Delete category ${cat.name}`}
                  className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Account Email & Password Security */}
      {isPasswordProvider ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form
            onSubmit={handleUpdateEmail}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Update email
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Current: {user?.email}
              </p>
            </div>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="New email address"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <input
              type="password"
              value={emailCurrentPassword}
              onChange={(e) => setEmailCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <button
              type="submit"
              disabled={savingEmail}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
            >
              {savingEmail ? 'Sending...' : 'Send verification link'}
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Change password
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Re-authenticate with your current password to update it.
              </p>
            </div>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <input
              type="password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <button
              type="submit"
              disabled={savingPassword}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
            >
              {savingPassword ? 'Updating...' : 'Update password'}
            </button>
          </form>
        </div>
      ) : (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Sign-in provider
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            You are signed in with Google ({user?.email}). Email and password changes are managed
            through your Google account security settings.
          </p>
        </section>
      )}

      {/* Session Sign Out */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Sign out</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            End your active session on this browser.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLogoutDialogOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-rose-200 dark:border-rose-900 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </section>

      <ConfirmDialog
        open={logoutDialogOpen}
        title="Sign out of TaskFlow?"
        description="Your tasks and preferences are safely synced to Firestore. You can sign back in anytime."
        confirmLabel="Sign out"
        onConfirm={async () => {
          setLogoutDialogOpen(false);
          await logout();
          navigate('/login');
        }}
        onCancel={() => setLogoutDialogOpen(false)}
      />
    </div>
  );
}
