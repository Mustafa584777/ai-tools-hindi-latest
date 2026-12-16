import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, User } from 'firebase/auth';
import firebaseConfig from '@/firebase-applet-config.json';

export const getFirebaseApp = () => {
  if (getApps().length > 0) {
    return getApp();
  }
  return initializeApp(firebaseConfig);
};

export const getFirebaseAuth = () => {
  return getAuth(getFirebaseApp());
};

export const signInWithGoogleWorkspace = async (): Promise<{ user: User; accessToken: string }> => {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.addScope('https://www.googleapis.com/auth/webmasters.readonly');
  provider.addScope('https://www.googleapis.com/auth/analytics.readonly');
  provider.setCustomParameters({
    prompt: 'consent',
  });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Google sign-in succeeded but no access token was returned.');
  }

  return { user: result.user, accessToken: credential.accessToken };
};

export const getGoogleClientId = () => {
  return (
    process.env.NEXT_PUBLIC_OAUTH_CLIENT_ID ||
    firebaseConfig.oAuthClientId ||
    '827001002424-pn40gcup6eotk2ent48o6f165c79q6od.apps.googleusercontent.com'
  );
};
