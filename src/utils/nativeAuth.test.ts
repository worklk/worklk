import test from 'node:test';
import assert from 'node:assert/strict';
import type { Auth, AuthCredential, GoogleAuthProvider } from 'firebase/auth';
import {
  mapGoogleAuthError,
  resetNativeAuthState,
  signInWithGoogleHybrid,
  signOutHybrid,
  type HybridAuthDeps,
} from './nativeAuth';

const fakeAuth = {} as Auth;
const fakeProvider = {} as GoogleAuthProvider;
const fakeCredential = { providerId: 'google.com' } as AuthCredential;

test('Web environment uses signInWithPopup and skips native SocialLogin', async () => {
  resetNativeAuthState();
  let popupCalled = 0;
  let nativeInitCalled = 0;
  let nativeLoginCalled = 0;

  const deps: HybridAuthDeps = {
    isNativePlatform: () => false,
    socialLogin: {
      initialize: async () => {
        nativeInitCalled += 1;
      },
      login: async () => {
        nativeLoginCalled += 1;
        return {
          provider: 'google',
          result: {
            responseType: 'online',
            idToken: 'unused',
            accessToken: null,
            profile: { email: null, familyName: null, givenName: null, id: null, name: null, imageUrl: null },
          },
        };
      },
      logout: async () => {},
    },
    popupSignIn: async () => {
      popupCalled += 1;
    },
    credentialSignIn: async () => {
      throw new Error('should not call credentialSignIn on web');
    },
    createGoogleCredential: () => fakeCredential,
    firebaseSignOut: async () => {},
  };

  await signInWithGoogleHybrid(fakeAuth, fakeProvider, 'web-client-123.apps.googleusercontent.com', deps);

  assert.equal(popupCalled, 1);
  assert.equal(nativeInitCalled, 0);
  assert.equal(nativeLoginCalled, 0);
});

test('Native Android APK initializes SocialLogin once with webClientId and signs into Firebase with ID token', async () => {
  resetNativeAuthState();
  let initCalls = 0;
  let initWebClientId = '';
  let initSkipAuth = false;
  let loginStyle = '';
  let receivedToken = '';
  let credentialSignInCalls = 0;

  const deps: HybridAuthDeps = {
    isNativePlatform: () => true,
    socialLogin: {
      initialize: async (opts) => {
        initCalls += 1;
        initWebClientId = opts.google.webClientId;
        initSkipAuth = Boolean(opts.google.skipAuthOnlyAuthorizationAfterSignIn);
      },
      login: async (opts) => {
        loginStyle = opts.options.style;
        return {
          provider: 'google',
          result: {
            responseType: 'online',
            idToken: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.test-token',
            accessToken: null,
            profile: {
              email: 'nimal@example.com',
              familyName: 'Perera',
              givenName: 'Nimal',
              id: '12345',
              name: 'Nimal Perera',
              imageUrl: null,
            },
          },
        };
      },
      logout: async () => {},
    },
    popupSignIn: async () => {
      throw new Error('should never open browser popup on native APK');
    },
    createGoogleCredential: (token) => {
      receivedToken = token;
      return fakeCredential;
    },
    credentialSignIn: async (_auth, cred) => {
      assert.equal(cred, fakeCredential);
      credentialSignInCalls += 1;
    },
    firebaseSignOut: async () => {},
  };

  const clientId = '900573882458-test.apps.googleusercontent.com';
  await signInWithGoogleHybrid(fakeAuth, fakeProvider, clientId, deps);
  await signInWithGoogleHybrid(fakeAuth, fakeProvider, clientId, deps);

  assert.equal(initCalls, 1);
  assert.equal(initWebClientId, clientId);
  assert.equal(initSkipAuth, true);
  assert.equal(loginStyle, 'standard');
  assert.equal(receivedToken, 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.test-token');
  assert.equal(credentialSignInCalls, 2);
});

test('Hybrid signOut clears both native Google session and Firebase Auth even if native logout throws', async () => {
  let nativeLogoutAttempted = 0;
  let firebaseSignOutCalled = 0;

  const deps: HybridAuthDeps = {
    isNativePlatform: () => true,
    socialLogin: {
      initialize: async () => {},
      login: async () => {
        throw new Error('unused');
      },
      logout: async () => {
        nativeLogoutAttempted += 1;
        throw new Error('Not initialized');
      },
    },
    popupSignIn: async () => {},
    credentialSignIn: async () => {},
    createGoogleCredential: () => fakeCredential,
    firebaseSignOut: async () => {
      firebaseSignOutCalled += 1;
    },
  };

  await signOutHybrid(fakeAuth, deps);
  assert.equal(nativeLogoutAttempted, 1);
  assert.equal(firebaseSignOutCalled, 1);
});

test('mapGoogleAuthError suppresses user cancellations and maps Android SHA-1 / network errors cleanly', () => {
  assert.equal(mapGoogleAuthError({ code: 'auth/popup-closed-by-user' }), null);
  assert.equal(mapGoogleAuthError({ code: 'USER_CANCELLED', message: 'User canceled sign in' }), null);
  assert.equal(mapGoogleAuthError(new Error('GetCredentialCancellationException: dismissed')), null);

  assert.equal(
    mapGoogleAuthError(new Error('16: Account reauth failed / Developer console is not set up')),
    'Google Sign-In needs this Android app SHA-1 registered in Firebase Console.',
  );
  assert.equal(
    mapGoogleAuthError(new Error('NoCredentialException: No credentials available')),
    'No Google account available on this device. Add a Google account in Android Settings and try again.',
  );
  assert.equal(
    mapGoogleAuthError({ code: 'auth/network-request-failed' }),
    'No connection. Check your internet and try again.',
  );
});
