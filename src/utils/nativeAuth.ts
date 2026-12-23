import { Capacitor } from '@capacitor/core';
import { SocialLogin, type GoogleLoginResponse } from '@capgo/capacitor-social-login';
import {
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type Auth,
  type AuthCredential,
} from 'firebase/auth';

export interface NativeSocialLoginClient {
  initialize: (options: {
    google: {
      webClientId: string;
      mode: 'online';
      skipAuthOnlyAuthorizationAfterSignIn?: boolean;
    };
  }) => Promise<void>;
  login: (options: {
    provider: 'google';
    options: {
      style: 'standard' | 'bottom';
    };
  }) => Promise<{ provider: 'google'; result: GoogleLoginResponse }>;
  logout: (options: { provider: 'google' }) => Promise<void>;
}

export interface HybridAuthDeps {
  isNativePlatform: () => boolean;
  socialLogin: NativeSocialLoginClient;
  popupSignIn: (auth: Auth, provider: GoogleAuthProvider) => Promise<unknown>;
  credentialSignIn: (auth: Auth, credential: AuthCredential) => Promise<unknown>;
  createGoogleCredential: (idToken: string) => AuthCredential;
  firebaseSignOut: (auth: Auth) => Promise<void>;
}

const defaultDeps: HybridAuthDeps = {
  isNativePlatform: () => Capacitor.isNativePlatform(),
  socialLogin: SocialLogin as unknown as NativeSocialLoginClient,
  popupSignIn: (authInstance, provider) => signInWithPopup(authInstance, provider),
  credentialSignIn: (authInstance, credential) => signInWithCredential(authInstance, credential),
  createGoogleCredential: (idToken) => GoogleAuthProvider.credential(idToken),
  firebaseSignOut: (authInstance) => signOut(authInstance),
};

let initializedWebClientId: string | null = null;

/** Reset cached native initialization state (for tests). */
export function resetNativeAuthState(): void {
  initializedWebClientId = null;
}

export function isNativeApp(deps: Pick<HybridAuthDeps, 'isNativePlatform'> = defaultDeps): boolean {
  try {
    return deps.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Maps web and native Android Google Sign-In errors to user-facing messages.
 * Returns `null` when the user simply dismissed/cancelled the sign-in sheet.
 */
export function mapGoogleAuthError(err: unknown): string | null {
  const errorObj = err as { code?: string; message?: string } | null | undefined;
  const code = String(errorObj?.code || '');
  const message = String(errorObj?.message || (err instanceof Error ? err.message : '') || '');
  const combined = `${code} ${message}`.toLowerCase();

  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    code === 'USER_CANCELLED' ||
    combined.includes('user_cancelled') ||
    combined.includes('user canceled') ||
    combined.includes('user cancelled') ||
    combined.includes('cancel') ||
    combined.includes('dismissed')
  ) {
    return null;
  }

  if (code === 'auth/popup-blocked') {
    return 'Please allow pop-ups in your browser to sign in.';
  }

  if (
    code === 'auth/network-request-failed' ||
    combined.includes('network') ||
    combined.includes('offline')
  ) {
    return 'No connection. Check your internet and try again.';
  }

  if (code === 'auth/web-storage-unsupported') {
    return 'Please enable browser cookies and try signing in again.';
  }

  if (
    combined.includes('developer console is not set up') ||
    combined.includes('developer_error') ||
    combined.includes('reauth failed') ||
    combined.includes('cannot find a matching credential') ||
    combined.includes('sha-1') ||
    combined.includes('sha1')
  ) {
    return 'Google Sign-In needs this Android app SHA-1 registered in Firebase Console.';
  }

  if (combined.includes('nocredentialexception') || combined.includes('no credentials available')) {
    return 'No Google account available on this device. Add a Google account in Android Settings and try again.';
  }

  return 'Could not sign in right now. Please try again.';
}

/**
 * Signs in with Google seamlessly on both platforms:
 * - Native Android (Capacitor APK): opens Android's in-app Credential Manager Google sheet
 *   (no external browser) and exchanges the returned Google ID token with Firebase Auth.
 * - Web / PWA: uses standard Firebase Auth `signInWithPopup`.
 */
export async function signInWithGoogleHybrid(
  authInstance: Auth,
  provider: GoogleAuthProvider,
  webClientId: string,
  deps: HybridAuthDeps = defaultDeps,
): Promise<void> {
  if (!isNativeApp(deps)) {
    await deps.popupSignIn(authInstance, provider);
    return;
  }

  if (!webClientId || !webClientId.trim()) {
    throw new Error('Missing Google Web OAuth Client ID for native sign-in.');
  }

  if (initializedWebClientId !== webClientId) {
    await deps.socialLogin.initialize({
      google: {
        webClientId,
        mode: 'online',
        // Stock BridgeActivity: Firebase Auth only needs idToken, so skip extra AuthorizationClient round-trip.
        skipAuthOnlyAuthorizationAfterSignIn: true,
      },
    });
    initializedWebClientId = webClientId;
  }

  const response = await deps.socialLogin.login({
    provider: 'google',
    options: {
      style: 'standard',
    },
  });

  const result = response?.result;
  const idToken =
    result && 'idToken' in result && typeof result.idToken === 'string' ? result.idToken : null;

  if (!idToken) {
    throw new Error('Google Sign-In did not return an ID token.');
  }

  const credential = deps.createGoogleCredential(idToken);
  await deps.credentialSignIn(authInstance, credential);
}

/**
 * Signs out of Firebase Auth and clears native Google Credential Manager session when running inside the APK.
 */
export async function signOutHybrid(
  authInstance: Auth,
  deps: HybridAuthDeps = defaultDeps,
): Promise<void> {
  if (isNativeApp(deps)) {
    try {
      await deps.socialLogin.logout({ provider: 'google' });
    } catch {
      // Native logout may throw if session wasn't initialized yet; still proceed with Firebase sign-out.
    }
  }
  await deps.firebaseSignOut(authInstance);
}
