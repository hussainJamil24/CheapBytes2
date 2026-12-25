import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import type { UserProfile } from '../types';
import { PHOTOS } from '../data/media';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile;
  idToken: string | null; // Kept strictly in memory (never localStorage)
  isAuthenticated: boolean;
  isSigningIn: boolean;
  authError: string | null;
  signInWithGoogle: (opts?: {
    fullName?: string;
    phone?: string;
    city?: string;
    requestedRole?: 'customer' | 'merchant';
  }) => Promise<boolean>;
  logOut: () => Promise<void>;
  updateLocalProfile: (patch: Partial<UserProfile>) => void;
  clearAuthError: () => void;
}

const DEFAULT_PREVIEW_PROFILE: UserProfile = {
  id: 1,
  uid: 'seed-elena-cy',
  email: 'elena.m@example.cy',
  fullName: 'Elena Michaelides',
  phone: '+357 99 123456',
  city: 'Nicosia',
  role: 'customer',
  segment: 'VIP Rescuer',
  avatarUrl: PHOTOS.avatarElena,
  tierLabel: 'Emerald Guardian',
  tierLevel: 3,
  rescuerPoints: 485,
  foodSavedKg: 50.9,
  co2SavedKg: 101.8,
  moneySavedEur: 194.5,
  dietaryPrefs: ['Vegetarian', 'Tree Nut Allergy'],
  status: 'active',
  merchantId: 1,
  joinedLabel: 'March 2024',
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PREVIEW_PROFILE);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncWithBackend = useCallback(
    async (
      user: User,
      token: string,
      extra?: {
        fullName?: string;
        phone?: string;
        city?: string;
        requestedRole?: 'customer' | 'merchant';
      },
    ) => {
      try {
        const res = await fetch('/api/me/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(extra ?? {}),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            setProfile(data.user as UserProfile);
            return;
          }
        }
      } catch {
        // Keep basic Firebase identity if backend sync temporarily unavailable
      }
      setProfile((prev) => ({
        ...prev,
        uid: user.uid,
        email: user.email || prev.email,
        fullName: extra?.fullName || user.displayName || prev.fullName,
        avatarUrl: user.photoURL || prev.avatarUrl,
        phone: extra?.phone || prev.phone,
        city: extra?.city || prev.city,
      }));
    },
    [],
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const token = await user.getIdToken();
          setIdToken(token);
          await syncWithBackend(user, token);
        } catch {
          setIdToken(null);
        }
      } else {
        setIdToken(null);
        setProfile(DEFAULT_PREVIEW_PROFILE);
      }
    });
    return () => unsub();
  }, [syncWithBackend]);

  const signInWithGoogle = useCallback(
    async (opts?: {
      fullName?: string;
      phone?: string;
      city?: string;
      requestedRole?: 'customer' | 'merchant';
    }) => {
      setIsSigningIn(true);
      setAuthError(null);
      try {
        const result = await signInWithPopup(auth, googleAuthProvider);
        const token = await result.user.getIdToken();
        setFirebaseUser(result.user);
        setIdToken(token);
        await syncWithBackend(result.user, token, opts);
        return true;
      } catch (err: unknown) {
        const message =
          err instanceof Error && err.message.includes('popup-closed-by-user')
            ? 'Google sign-in popup was closed before completing.'
            : 'Unable to complete Google sign-in right now. Check pop-up settings and try again.';
        setAuthError(message);
        return false;
      } finally {
        setIsSigningIn(false);
      }
    },
    [syncWithBackend],
  );

  const logOut = useCallback(async () => {
    try {
      await signOut(auth);
    } finally {
      setFirebaseUser(null);
      setIdToken(null);
      setProfile(DEFAULT_PREVIEW_PROFILE);
    }
  }, []);

  const updateLocalProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        idToken,
        isAuthenticated: Boolean(firebaseUser && idToken),
        isSigningIn,
        authError,
        signInWithGoogle,
        logOut,
        updateLocalProfile,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
