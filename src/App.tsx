import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { ShieldCheck } from 'lucide-react';
import { auth, googleProvider, isAdminEmail } from './firebase';
import {
  adminFetchAllWorkers,
  adminSeedSampleWorkers,
  adminUpdateWorkerStatusDoc,
  createCustomerAccount,
  createServiceRequestDoc,
  createWorkerAccount,
  getUserAccount,
  respondToServiceRequestDoc,
  subscribeApprovedWorkers,
  subscribeCustomerRequests,
  subscribeOwnWorkerAccount,
  subscribeWorkerRequests,
  toggleWorkerAvailabilityDoc,
  updateWorkerProfileDocs,
  type StoredUserRecord,
} from './services/firestoreService';
import type {
  CustomerAccount,
  GoogleIdentity,
  RateUnit,
  ServiceCategory,
  ServiceRequest,
  SriLankaDistrict,
  Transmission,
  VehicleCategory,
  VerificationStatus,
  WorkerAccount,
} from './types';
import { AuthFlow } from './components/AuthFlow';
import { MobileFrame } from './components/MobileFrame';

const CustomerApp = lazy(() => import('./components/CustomerApp').then((m) => ({ default: m.CustomerApp })));
const WorkerApp = lazy(() => import('./components/WorkerApp').then((m) => ({ default: m.WorkerApp })));
const AdminApp = lazy(() => import('./components/AdminApp').then((m) => ({ default: m.AdminApp })));

function Splash({ text, onLogOut }: { text: string; onLogOut?: () => void }) {
  return (
    <MobileFrame>
      <div role="status" className="min-h-full flex flex-col items-center justify-center gap-4 px-6">
        <div className="h-14 w-14 rounded-2xl bg-[#141417] border border-[#E5B869]/35 flex items-center justify-center animate-pulse">
          <ShieldCheck className="h-6 w-6 text-[#E5B869]" aria-hidden="true" />
        </div>
        <p className="text-sm text-zinc-400">{text}</p>
        {onLogOut && (
          <button type="button" onClick={onLogOut} className="min-h-11 px-4 text-sm text-[#E5B869] underline">
            Sign out
          </button>
        )}
      </div>
    </MobileFrame>
  );
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [googleUser, setGoogleUser] = useState<GoogleIdentity | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profileLoading, setProfileLoading] = useState(false);
  const [userRecord, setUserRecord] = useState<StoredUserRecord | null>(null);

  // Live Firestore collections (only subscribed once authenticated)
  const [approvedWorkers, setApprovedWorkers] = useState<WorkerAccount[]>([]);
  const [ownWorker, setOwnWorker] = useState<WorkerAccount | null>(null);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);

  // Admin Panel state (automatically routed when verified admin email signs in)
  const [adminWorkers, setAdminWorkers] = useState<WorkerAccount[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);

  // Fatal Firestore listener error forwarded to ErrorBoundary
  const [fatalError, setFatalError] = useState<Error | null>(null);
  if (fatalError) {
    throw fatalError;
  }

  // 1. Firebase Auth Readiness Gate — auto-routes admin email straight to Admin Panel
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser || !fbUser.email) {
        setGoogleUser(null);
        setUserRecord(null);
        setOwnWorker(null);
        setApprovedWorkers([]);
        setRequests([]);
        setAdminWorkers([]);
        setProfileLoading(false);
        setAuthReady(true);
        return;
      }

      const identity: GoogleIdentity = {
        uid: fbUser.uid,
        email: fbUser.email,
        displayName: fbUser.displayName || '',
        photoUrl: fbUser.photoURL || '',
      };
      setGoogleUser(identity);
      setAuthError(null);

      // If signed-in Google email is the designated Admin, skip onboarding and open Admin Panel directly
      if (isAdminEmail(fbUser.email)) {
        setUserRecord(null);
        setProfileLoading(false);
        setAuthReady(true);
        return;
      }

      // Otherwise load WorkLK profile record for this Google UID
      setProfileLoading(true);
      try {
        const record = await getUserAccount(fbUser.uid);
        setUserRecord(record);
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setProfileLoading(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const uid = googleUser?.uid ?? null;
  const role = userRecord?.role ?? null;
  const userIsAdmin = isAdminEmail(googleUser?.email);

  // 2. Customer live subscriptions (only active when authReady && Customer role)
  useEffect(() => {
    if (!authReady || !uid || userIsAdmin || role !== 'customer') return;

    const unsubWorkers = subscribeApprovedWorkers(setApprovedWorkers, setFatalError);
    const unsubRequests = subscribeCustomerRequests(uid, setRequests, setFatalError);
    return () => {
      unsubWorkers();
      unsubRequests();
    };
  }, [authReady, uid, userIsAdmin, role]);

  // 3. Worker live subscriptions (only active when authReady && Worker role)
  useEffect(() => {
    if (!authReady || !uid || userIsAdmin || role !== 'worker') return;

    const unsubOwn = subscribeOwnWorkerAccount(uid, setOwnWorker, setFatalError);
    const unsubRequests = subscribeWorkerRequests(uid, setRequests, setFatalError);
    return () => {
      unsubOwn();
      unsubRequests();
    };
  }, [authReady, uid, userIsAdmin, role]);

  // 4. Admin Panel worker loading (automatic when admin email signs in)
  const loadAdminWorkers = useCallback(async () => {
    if (!userIsAdmin) return;
    setAdminLoading(true);
    try {
      const list = await adminFetchAllWorkers();
      setAdminWorkers(list);
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setAdminLoading(false);
    }
  }, [userIsAdmin]);

  useEffect(() => {
    if (authReady && googleUser && userIsAdmin) {
      void loadAdminWorkers();
    }
  }, [authReady, googleUser, userIsAdmin, loadAdminWorkers]);

  // --- GOOGLE AUTH HANDLERS ---
  const handleGoogleSignIn = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(null);
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Popup was blocked by your browser. Please allow popups and try again.');
      } else {
        setAuthError('Could not sign in with Google. Please try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleLogOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  // --- POST-GOOGLE PROFILE CREATION HANDLERS ---
  const handleRegisterCustomer = useCallback(
    async (params: {
      name: string;
      phone: string;
      district: SriLankaDistrict;
      city: string;
      postalCode: string;
    }): Promise<string | null> => {
      if (!googleUser) return 'Please sign in with Google first.';
      try {
        const created = await createCustomerAccount(googleUser, params);
        setUserRecord({
          uid: created.id,
          role: 'customer',
          name: created.name,
          email: created.email,
          phone: created.phone,
          district: created.district,
          city: created.city,
          postalCode: created.postalCode,
          photoUrl: created.photoUrl,
          termsAccepted: true,
          createdAt: created.createdAt,
        });
        return null;
      } catch {
        return 'Could not save your Customer profile. Please try again.';
      }
    },
    [googleUser],
  );

  const handleRegisterWorker = useCallback(
    async (params: {
      name: string;
      phone: string;
      category: ServiceCategory;
      district: SriLankaDistrict;
      city: string;
      postalCode: string;
      experienceYears: number;
      skills: Transmission[];
      vehicleTypes: VehicleCategory[];
      rateAmount: number;
      rateUnit: RateUnit;
      bio: string;
      nicFrontUrl: string;
      nicBackUrl: string;
      licenseFrontUrl: string;
      licenseBackUrl: string;
      certificateUrl: string;
    }): Promise<string | null> => {
      if (!googleUser) return 'Please sign in with Google first.';
      try {
        const created = await createWorkerAccount(googleUser, params);
        setOwnWorker(created);
        setUserRecord({
          uid: created.id,
          role: 'worker',
          name: created.name,
          email: googleUser.email,
          phone: created.phone || params.phone,
          district: created.district,
          city: created.city,
          postalCode: created.postalCode || params.postalCode,
          photoUrl: created.photoUrl,
          termsAccepted: true,
          createdAt: created.createdAt,
        });
        return null;
      } catch {
        return 'Could not submit your worker profile and documents. Please check your photo size and try again.';
      }
    },
    [googleUser],
  );

  // --- CUSTOMER ACTIONS ---
  const handleSendServiceRequest = useCallback(
    async (params: {
      worker: WorkerAccount;
      date: string;
      time: string;
      locationArea: string;
      transmission?: Transmission | '';
      jobDescription?: string;
      note: string;
    }) => {
      if (!userRecord || userRecord.role !== 'customer') return;
      const customer: CustomerAccount = {
        id: userRecord.uid,
        email: userRecord.email,
        name: userRecord.name,
        phone: userRecord.phone,
        photoUrl: userRecord.photoUrl,
        district: userRecord.district,
        city: userRecord.city,
        postalCode: userRecord.postalCode,
        createdAt: userRecord.createdAt,
      };
      await createServiceRequestDoc({
        customer,
        worker: params.worker,
        date: params.date,
        time: params.time,
        locationArea: params.locationArea,
        transmission: params.transmission,
        jobDescription: params.jobDescription,
        note: params.note,
      });
    },
    [userRecord],
  );

  // --- WORKER ACTIONS ---
  const handleToggleAvailability = useCallback(
    async (workerId: string, nextAvailable: boolean) => {
      await toggleWorkerAvailabilityDoc(workerId, nextAvailable);
    },
    [],
  );

  const handleRespondRequest = useCallback(
    async (requestId: string, decision: 'accepted' | 'declined', workerPhone: string) => {
      await respondToServiceRequestDoc(requestId, decision, workerPhone);
    },
    [],
  );

  const handleUpdateWorkerProfile = useCallback(
    async (
      workerId: string,
      updates: {
        district: SriLankaDistrict;
        city: string;
        postalCode: string;
        vehicleTypes: VehicleCategory[];
        rateAmount: number;
        rateUnit: RateUnit;
      },
    ) => {
      await updateWorkerProfileDocs(workerId, updates);
    },
    [],
  );

  // --- ADMIN ACTIONS ---
  const handleAdminUpdateStatus = useCallback(
    async (workerId: string, status: VerificationStatus) => {
      await adminUpdateWorkerStatusDoc(workerId, status);
      setAdminWorkers((prev) =>
        prev.map((w) => (w.id === workerId ? { ...w, status } : w)),
      );
    },
    [],
  );

  const handleAdminSeedSamples = useCallback(async () => {
    await adminSeedSampleWorkers();
    await loadAdminWorkers();
  }, [loadAdminWorkers]);

  // --- LOADING GATE ---
  const splash = <Splash text="Loading WorkLK..." />;
  if (!authReady || profileLoading) return splash;

  // --- DIRECT ADMIN PANEL ROUTE (AUTO-ROUTED BY VERIFIED ADMIN EMAIL ONLY) ---
  if (googleUser && userIsAdmin) {
    return (
      <Suspense fallback={splash}>
      <AdminApp
        adminEmail={googleUser.email}
        workers={adminWorkers}
        loading={adminLoading}
        onRefreshWorkers={loadAdminWorkers}
        onSeedSampleWorkers={handleAdminSeedSamples}
        onUpdateWorkerStatus={handleAdminUpdateStatus}
        onLogOut={handleLogOut}
      />
      </Suspense>
    );
  }

  // --- WELCOME OR POST-GOOGLE ONBOARDING ---
  if (!googleUser || !userRecord) {
    return (
      <AuthFlow
        googleUser={googleUser}
        authBusy={authBusy}
        authError={authError}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleLogOut}
        onRegisterCustomer={handleRegisterCustomer}
        onRegisterWorker={handleRegisterWorker}
      />
    );
  }

  // --- CUSTOMER EXPERIENCE ("I Need a Service") ---
  if (userRecord.role === 'customer') {
    const customerAccount: CustomerAccount = {
      id: userRecord.uid,
      email: userRecord.email,
      name: userRecord.name,
      phone: userRecord.phone,
      photoUrl: userRecord.photoUrl,
      district: userRecord.district,
      city: userRecord.city,
      postalCode: userRecord.postalCode,
      createdAt: userRecord.createdAt,
    };

    return (
      <Suspense fallback={splash}>
      <CustomerApp
        customer={customerAccount}
        workers={approvedWorkers}
        requests={requests}
        onSendServiceRequest={handleSendServiceRequest}
        onLogOut={handleLogOut}
      />
      </Suspense>
    );
  }

  // --- WORKER EXPERIENCE ("I am a Worker") ---
  if (!ownWorker) {
    // Sign-out stays available so a missing profile can't trap the user here
    return <Splash text="Loading your WorkLK worker profile..." onLogOut={handleLogOut} />;
  }

  return (
    <Suspense fallback={splash}>
    <WorkerApp
      worker={ownWorker}
      requests={requests}
      onToggleAvailability={handleToggleAvailability}
      onRespondRequest={handleRespondRequest}
      onUpdateWorkerProfile={handleUpdateWorkerProfile}
      onLogOut={handleLogOut}
    />
    </Suspense>
  );
}
