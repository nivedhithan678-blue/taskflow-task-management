import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  EmailAuthProvider,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
  verifyPasswordResetCode,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../services/firebase';
import {
  ensureUserProfile,
  subscribeUserProfile,
  updateUserProfileDoc,
} from '../services/firestoreService';
import { ThemePreference, UserProfile } from '../types';
import { useTheme } from './ThemeContext';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isVerified: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  verifyResetCode: (code: string) => Promise<string>;
  completePasswordReset: (code: string, newPassword: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
  updateAccountProfile: (data: {
    displayName: string;
    photoURL: string;
    theme: ThemePreference;
    notificationsEnabled: boolean;
    emailAlerts: boolean;
  }) => Promise<void>;
  changeAccountPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  changeAccountEmail: (currentPassword: string, newEmail: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 8 characters).';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Allow popups for this site and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Authentication Console. Use Google Sign-In or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
    case 'auth/requires-recent-login':
      return 'For your security, please sign out and sign back in before completing this change.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/expired-action-code':
      return 'This reset link has expired. Please request a new password reset email.';
    case 'auth/invalid-action-code':
      return 'This reset link is invalid or has already been used.';
    default:
      if (error instanceof Error && error.message) {
        return error.message.length > 180 ? 'Authentication request failed. Please try again.' : error.message;
      }
      return 'Authentication request failed. Please try again.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const { setTheme } = useTheme();

  useEffect(() => {
    testConnection().catch(() => {});
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setIsVerified(Boolean(firebaseUser?.emailVerified));
      setAuthReady(true);

      if (firebaseUser) {
        try {
          if (firebaseUser.emailVerified) {
            await ensureUserProfile({
              uid: firebaseUser.uid,
              displayName: firebaseUser.displayName,
              email: firebaseUser.email,
              photoURL: firebaseUser.photoURL,
              emailVerified: firebaseUser.emailVerified,
            });
          }
        } catch (err) {
          console.error('Could not initialize user profile:', err);
        }
      } else {
        setProfile(null);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) {
      setProfile(null);
      return;
    }
    const unsub = subscribeUserProfile(
      uid,
      (nextProfile) => {
        setProfile(nextProfile);
        if (nextProfile?.theme) {
          setTheme(nextProfile.theme);
        }
      },
      (err) => {
        console.error('Profile listener error:', err);
      },
    );
    return unsub;
  }, [authReady, uid, setTheme]);

  const loginWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    setUser(result.user);
    setIsVerified(Boolean(result.user.emailVerified));
    await ensureUserProfile({
      uid: result.user.uid,
      displayName: result.user.displayName,
      email: result.user.email,
      photoURL: result.user.photoURL,
      emailVerified: result.user.emailVerified,
    });
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    setUser(result.user);
    setIsVerified(Boolean(result.user.emailVerified));
    if (result.user.emailVerified) {
      await ensureUserProfile({
        uid: result.user.uid,
        displayName: result.user.displayName,
        email: result.user.email,
        photoURL: result.user.photoURL,
        emailVerified: result.user.emailVerified,
      });
    }
  }, []);

  const registerWithEmail = useCallback(async (name: string, email: string, password: string) => {
    const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(result.user, { displayName: name.trim() });
    try {
      await sendEmailVerification(result.user);
    } catch {
      // Verification email delivery may depend on project config; user can resend later.
    }
    setUser(result.user);
    setIsVerified(Boolean(result.user.emailVerified));
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setUser(null);
    setIsVerified(false);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const verifyResetCode = useCallback(async (code: string) => {
    return verifyPasswordResetCode(auth, code);
  }, []);

  const completePasswordReset = useCallback(async (code: string, newPassword: string) => {
    await confirmPasswordReset(auth, code, newPassword);
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) throw new Error('No active session.');
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshAuthUser = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const refreshed = auth.currentUser;
    setUser(refreshed);
    setIsVerified(Boolean(refreshed.emailVerified));
    if (refreshed.emailVerified) {
      await ensureUserProfile({
        uid: refreshed.uid,
        displayName: refreshed.displayName,
        email: refreshed.email,
        photoURL: refreshed.photoURL,
        emailVerified: refreshed.emailVerified,
      });
    }
    return Boolean(refreshed.emailVerified);
  }, []);

  const updateAccountProfile = useCallback(
    async (data: {
      displayName: string;
      photoURL: string;
      theme: ThemePreference;
      notificationsEnabled: boolean;
      emailAlerts: boolean;
    }) => {
      if (!auth.currentUser) throw new Error('You must be signed in.');
      await updateProfile(auth.currentUser, {
        displayName: data.displayName.trim(),
        photoURL: data.photoURL.trim() || null,
      });
      await updateUserProfileDoc(auth.currentUser.uid, data);
      setTheme(data.theme);
    },
    [setTheme],
  );

  const changeAccountPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.email) {
        throw new Error('You must be signed in with an email/password account.');
      }
      const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
      await reauthenticateWithCredential(currentUser, credential);
      await updatePassword(currentUser, newPassword);
    },
    [],
  );

  const changeAccountEmail = useCallback(
    async (currentPassword: string, newEmail: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.email) {
        throw new Error('You must be signed in with an email/password account.');
      }
      const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
      await reauthenticateWithCredential(currentUser, credential);
      await verifyBeforeUpdateEmail(currentUser, newEmail.trim());
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isVerified,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        logout,
        requestPasswordReset,
        verifyResetCode,
        completePasswordReset,
        resendVerificationEmail,
        refreshAuthUser,
        updateAccountProfile,
        changeAccountPassword,
        changeAccountEmail,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
