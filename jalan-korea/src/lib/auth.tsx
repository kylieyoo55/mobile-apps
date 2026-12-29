// Firebase Auth provider for Jalan Korea v2.0 (Google on Web & Mobile, Email/Password) + graceful local-only mode.
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  getRedirectResult,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { firebaseAuth, firebaseEnabled, firestoreDb } from './firebase';

WebBrowser.maybeCompleteAuthSession();

const DEFAULT_MOBILE_AUTH_URL = 'https://jalan-korea.vercel.app/api/mobile-auth';

export type AppSession = {
  user: {
    id: string;
    email?: string;
    emailVerified?: boolean;
    user_metadata?: { full_name?: string; name?: string };
  };
  access_token?: string;
};

function needAuth() {
  if (!firebaseAuth) throw new Error('Firebase credentials are not configured yet (EXPO_PUBLIC_FIREBASE_*).');
  return firebaseAuth;
}

function mapUser(u: User, token?: string): AppSession {
  return {
    user: {
      id: u.uid,
      email: u.email ?? undefined,
      emailVerified: u.emailVerified,
      user_metadata: { full_name: u.displayName ?? undefined, name: u.displayName ?? undefined },
    },
    access_token: token,
  };
}

export function formatAuthError(e: unknown): string {
  const err = e as { code?: string; message?: string };
  const code = err?.code || '';
  const byCode: Record<string, string> = {
    'auth/unauthorized-domain': 'Unauthorized domain. Please add jalan-korea.vercel.app in Firebase Auth settings.',
    'auth/popup-blocked': 'Popup was blocked. Please allow popups or try again.',
    'auth/network-request-failed': 'Network error. Please check your connection.',
    'auth/invalid-credential': 'Invalid email or password. Please check and try again.',
    'auth/email-already-in-use': 'This email is already registered. Please sign in instead.',
    'auth/weak-password': 'Password must be at least 6 characters.',
  };
  return byCode[code] || err?.message || String(e);
}

function parseCallbackParams(url: string): Record<string, string> {
  const out: Record<string, string> = {};
  const hashIdx = url.indexOf('#');
  const queryIdx = url.indexOf('?');
  const parts: string[] = [];
  if (queryIdx >= 0) parts.push(url.slice(queryIdx + 1, hashIdx > queryIdx ? hashIdx : undefined));
  if (hashIdx >= 0) parts.push(url.slice(hashIdx + 1));
  for (const part of parts) {
    const sp = new URLSearchParams(part);
    sp.forEach((v, k) => { if (!(k in out)) out[k] = v; });
  }
  return out;
}

let lastHandledToken = '';
let inFlightToken: { token: string; promise: Promise<boolean> } | null = null;

async function completeMobileGoogleUrl(url: string): Promise<boolean> {
  if (!url || (!url.startsWith('jalankorea://') && !url.startsWith('exp://'))) return false;
  const params = parseCallbackParams(url);
  if (params.error) {
    const detail = params.error_description ? `${params.error_description} (${params.error})` : params.error;
    throw new Error(`Google sign-in failed: ${detail}`);
  }
  const idToken = params.id_token;
  if (!idToken) return false;
  if (idToken === lastHandledToken) return true;
  if (inFlightToken?.token === idToken) return inFlightToken.promise;

  const promise = (async () => {
    const cred = GoogleAuthProvider.credential(idToken);
    await signInWithCredential(needAuth(), cred);
    lastHandledToken = idToken;
    return true;
  })();

  inFlightToken = { token: idToken, promise };
  try {
    return await promise;
  } finally {
    if (inFlightToken?.token === idToken) inFlightToken = null;
  }
}

export async function signInWithGoogle() {
  const auth = needAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  if (Platform.OS === 'web') {
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, provider);
        return;
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      throw new Error(formatAuthError(e));
    }
    return;
  }

  const rawRedirect = Linking.createURL('auth');
  const redirectUri = rawRedirect.startsWith('exp://') ? rawRedirect : 'jalankorea://auth';
  const base = (process.env.EXPO_PUBLIC_MOBILE_AUTH_URL || DEFAULT_MOBILE_AUTH_URL).replace(/\/+$/, '');
  const authUrl = `${base}?redirect=${encodeURIComponent(redirectUri)}`;
  try {
    const res = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
    if (res.type === 'cancel' || res.type === 'dismiss') return;
    if (res.type === 'success' && res.url) {
      const ok = await completeMobileGoogleUrl(res.url);
      if (!ok) throw new Error('Missing Google sign-in token. Please try again.');
      return;
    }
    throw new Error(`Google sign-in did not complete (${res.type}).`);
  } catch (e) {
    throw new Error(formatAuthError(e));
  }
}

export async function signInWithEmail(email: string, password: string) {
  try { await signInWithEmailAndPassword(needAuth(), email, password); }
  catch (e) { throw new Error(formatAuthError(e)); }
}

export async function signUpWithEmail(email: string, password: string) {
  try { await createUserWithEmailAndPassword(needAuth(), email, password); return false; }
  catch (e) { throw new Error(formatAuthError(e)); }
}

export async function signOut() {
  if (firebaseAuth) await firebaseSignOut(firebaseAuth);
}

type AuthCtx = {
  session: AppSession | null;
  ready: boolean;
  isAdmin: boolean;
  enabled: boolean;
  authError: string | null;
  clearAuthError: () => void;
  getIdToken: () => Promise<string | undefined>;
};

const Ctx = createContext<AuthCtx>({
  session: null,
  ready: false,
  isAdmin: false,
  enabled: false,
  authError: null,
  clearAuthError: () => {},
  getIdToken: async () => undefined,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AppSession | null>(null);
  const [ready, setReady] = useState(!firebaseEnabled);
  const [adminOf, setAdminOf] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const clearAuthError = useCallback(() => setAuthError(null), []);

  useEffect(() => {
    if (!firebaseAuth) return;
    return onAuthStateChanged(firebaseAuth, async (user) => {
      if (!user) { setSession(null); setAdminOf(null); setReady(true); return; }
      const token = await user.getIdToken().catch(() => undefined);
      setAuthError(null);
      setSession(mapUser(user, token));
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!firebaseAuth || Platform.OS !== 'web') return;
    getRedirectResult(firebaseAuth).catch((e) => setAuthError(formatAuthError(e)));
  }, []);

  useEffect(() => {
    if (!firebaseAuth || Platform.OS === 'web') return;
    const handle = (url: string | null) => {
      if (!url || (!url.startsWith('jalankorea://') && !url.startsWith('exp://'))) return;
      completeMobileGoogleUrl(url).catch((e) => setAuthError(formatAuthError(e)));
    };
    Linking.getInitialURL().then(handle).catch(() => {});
    const sub = Linking.addEventListener('url', ({ url }) => handle(url));
    return () => sub.remove();
  }, []);

  const uid = session?.user.id;
  const emailLower = session?.user.email?.toLowerCase();
  useEffect(() => {
    if (!firestoreDb || !uid) return;
    let alive = true;
    (async () => {
      try {
        const snap = await getDoc(doc(firestoreDb, 'jalankorea_admins', uid));
        if (alive && snap.exists()) { setAdminOf(uid); return; }
      } catch { /* ignore */ }
      if (emailLower) {
        try {
          const gSnap = await getDoc(doc(firestoreDb, 'jalankorea_email_grants', emailLower));
          if (alive && gSnap.exists() && gSnap.data()?.role === 'admin') { setAdminOf(uid); return; }
        } catch { /* ignore */ }
      }
      if (alive) setAdminOf(null);
    })();
    return () => { alive = false; };
  }, [uid, emailLower]);

  const ADMIN_EMAILS = new Set(['kylieyoo55@gmail.com']);
  const devEmail = __DEV__ ? process.env.EXPO_PUBLIC_DEV_ADMIN_EMAIL : undefined;
  const emailVerified = Boolean(session?.user.emailVerified);
  const isAdmin = !!uid && (adminOf === uid || (emailVerified && !!emailLower && ADMIN_EMAILS.has(emailLower)) || (!!devEmail && session?.user.email === devEmail));

  const getIdToken = async () => {
    const u = firebaseAuth?.currentUser;
    if (!u) return undefined;
    return u.getIdToken(true).catch(() => undefined);
  };

  return (
    <Ctx.Provider value={{ session, ready, isAdmin, enabled: firebaseEnabled, authError, clearAuthError, getIdToken }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
