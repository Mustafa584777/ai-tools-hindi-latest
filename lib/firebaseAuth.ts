import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '@/firebase-applet-config.json';

export const GSC_SCOPES =
  'https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/analytics.readonly';

// In-memory access token cache only (never stored in localStorage/sessionStorage)
let cachedAccessToken: string | null = null;

export const getFirebaseApp = () => {
  if (getApps().length > 0) {
    return getApp();
  }
  return initializeApp(firebaseConfig);
};

export const getFirebaseAuth = () => {
  return getAuth(getFirebaseApp());
};

export const getCachedAccessToken = () => cachedAccessToken;

export const setCachedAccessToken = (token: string | null) => {
  cachedAccessToken = token;
};

export const subscribeAuthState = (callback: (user: User | null) => void) => {
  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedAccessToken = null;
    }
    callback(user);
  });
};

export const signInWithGoogleWorkspace = async (): Promise<{ user: User; accessToken: string }> => {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.addScope('https://www.googleapis.com/auth/webmasters.readonly');
  provider.addScope('https://www.googleapis.com/auth/analytics.readonly');
  provider.setCustomParameters({
    prompt: 'select_account',
  });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Google sign-in succeeded but no access token was returned.');
  }

  cachedAccessToken = credential.accessToken;
  return { user: result.user, accessToken: credential.accessToken };
};

export const getGoogleClientId = () => {
  return (
    process.env.NEXT_PUBLIC_OAUTH_CLIENT_ID ||
    firebaseConfig.oAuthClientId ||
    '827001002424-pn40gcup6eotk2ent48o6f165c79q6od.apps.googleusercontent.com'
  );
};

export const requestGoogleTokenViaGis = (
  options: { silent?: boolean; loginHint?: string | null } = {}
): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('Window unavailable'));
      return;
    }
    const googleApi = (window as any).google?.accounts?.oauth2;
    const clientId = getGoogleClientId();
    if (!googleApi || !clientId) {
      reject(new Error('Google Identity Services SDK not ready'));
      return;
    }

    try {
      const client = googleApi.initTokenClient({
        client_id: clientId,
        scope: GSC_SCOPES,
        hint: options.loginHint || undefined,
        prompt: options.silent ? 'none' : '',
        callback: (resp: any) => {
          if (resp?.error) {
            reject(new Error(resp.error_description || resp.error));
            return;
          }
          if (resp?.access_token) {
            cachedAccessToken = resp.access_token;
            resolve(resp.access_token);
            return;
          }
          reject(new Error('No access token returned'));
        },
        error_callback: (err: any) => {
          reject(new Error(err?.message || 'Google authorization failed'));
        },
      });
      client.requestAccessToken({ prompt: options.silent ? 'none' : '' });
    } catch (e) {
      reject(e);
    }
  });
};

export const signOutGoogleWorkspace = async () => {
  cachedAccessToken = null;
  try {
    const auth = getFirebaseAuth();
    await auth.signOut();
  } catch {
    // Ignore signout errors
  }
};
