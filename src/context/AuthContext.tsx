import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  logFirestoreWarning,
} from '@/src/lib/firebase';
import { markAdminBrowser } from '@/src/lib/analytics';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signingIn: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function syncUserProfile(user: User, isNewSignInAction: boolean): Promise<void> {
  if (!user.email || !user.emailVerified) return;

  // Never store the admin owner's own account inside the public users stats list.
  if (user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    markAdminBrowser();
    return;
  }

  const userRef = doc(db, 'users', user.uid);
  const displayName = (user.displayName ?? user.email.split('@')[0] ?? 'WishBloom User').slice(
    0,
    80
  );
  const photoURL = user.photoURL && user.photoURL.length <= 500 ? user.photoURL : undefined;

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const profilePayload: Record<string, unknown> = {
        uid: user.uid,
        email: user.email,
        displayName,
        visitCount: 1,
        createdAt: serverTimestamp(),
        lastSeenAt: serverTimestamp(),
      };
      if (photoURL) {
        profilePayload.photoURL = photoURL;
      }
      await setDoc(userRef, profilePayload);
      return;
    }

    const existingData = snap.data();
    const currentVisits =
      typeof existingData.visitCount === 'number' && existingData.visitCount >= 1
        ? existingData.visitCount
        : 1;

    const patch: Record<string, unknown> = {
      displayName,
      lastSeenAt: serverTimestamp(),
      visitCount: isNewSignInAction ? currentVisits + 1 : currentVisits,
    };
    if (photoURL) {
      patch.photoURL = photoURL;
    }
    await updateDoc(userRef, patch);
  } catch (error) {
    logFirestoreWarning(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const syncedUidRef = useRef<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser && syncedUidRef.current !== nextUser.uid) {
        syncedUidRef.current = nextUser.uid;
        if (nextUser.emailVerified && nextUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
          markAdminBrowser();
        }
        void syncUserProfile(nextUser, false);
      } else if (!nextUser) {
        syncedUidRef.current = null;
      }
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      syncedUidRef.current = credential.user.uid;
      await syncUserProfile(credential.user, true);
      return credential.user;
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(null);
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Popup was blocked by your browser. Please allow popups and try again.');
      } else {
        setAuthError('Could not complete Google Sign-In. Please try again.');
      }
      return null;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch {
      setAuthError('Could not sign out right now. Please try again.');
    }
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      isAdmin,
      signingIn,
      authError,
      clearAuthError,
      signInWithGoogle,
      signOutUser,
    }),
    [user, authReady, isAdmin, signingIn, authError, clearAuthError, signInWithGoogle, signOutUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
