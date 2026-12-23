import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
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
} from '../types';
import { SCHEMA_LIMITS, formatPhoneDisplay } from '../utils/matching';
import { SAMPLE_VERIFIED_WORKERS, createId } from '../utils/storage';

export interface StoredUserRecord {
  uid: string;
  role: 'customer' | 'worker';
  name: string;
  email: string;
  phone: string;
  district: SriLankaDistrict;
  city: string;
  postalCode: string;
  photoUrl: string;
  termsAccepted: boolean;
  createdAt: string;
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function toFirestoreRateUnit(unit: RateUnit): 'visit' | 'day' | 'hour' {
  if (unit === 'hr') return 'hour';
  if (unit === 'visit') return 'visit';
  return 'day';
}

function fromFirestoreRateUnit(unit: unknown): RateUnit {
  if (unit === 'hour' || unit === 'hr') return 'hr';
  if (unit === 'visit') return 'visit';
  return 'day';
}

function normalizeCategory(value: unknown): ServiceCategory {
  const valid: ServiceCategory[] = [
    'drivers',
    'electricians',
    'plumbers',
    'ac_appliance',
    'carpenters_masons',
    'home_cleaning',
    'gardening_outdoor',
    'other_technicians',
  ];
  return valid.includes(value as ServiceCategory) ? (value as ServiceCategory) : 'drivers';
}

function mapUserDoc(uid: string, data: DocumentData): StoredUserRecord {
  // Gracefully map any legacy role strings ('owner' -> 'customer', 'driver' -> 'worker')
  const rawRole = String(data.role || 'customer');
  const normalizedRole: 'customer' | 'worker' =
    rawRole === 'worker' || rawRole === 'driver' ? 'worker' : 'customer';

  return {
    uid,
    role: normalizedRole,
    name: String(data.name || ''),
    email: String(data.email || ''),
    phone: String(data.phone || ''),
    district: (data.district as SriLankaDistrict) || 'Colombo',
    city: String(data.city || ''),
    postalCode: String(data.postalCode || ''),
    photoUrl: String(data.photoUrl || ''),
    termsAccepted: Boolean(data.termsAccepted),
    createdAt: toIsoString(data.createdAt),
  };
}

function mapWorkerListingDoc(
  id: string,
  data: DocumentData,
  privateData?: DocumentData | null,
): WorkerAccount {
  const category = normalizeCategory(data.category);
  const rawSkills = Array.isArray(data.transmissions)
    ? data.transmissions.filter((s: unknown): s is Transmission => s === 'Auto' || s === 'Manual')
    : [];

  return {
    id,
    name: String(data.name || ''),
    photoUrl: String(data.photoUrl || ''),
    category,
    district: (data.district as SriLankaDistrict) || 'Colombo',
    city: String(data.city || ''),
    experienceYears: typeof data.experienceYears === 'number' ? data.experienceYears : 1,
    skills: category === 'drivers' ? (rawSkills.length > 0 ? rawSkills : ['Auto']) : [],
    vehicleTypes: Array.isArray(data.vehicleTypes)
      ? (data.vehicleTypes as VehicleCategory[])
      : [],
    rateAmount: typeof data.rateLkr === 'number' ? data.rateLkr : 2000,
    rateUnit: fromFirestoreRateUnit(data.rateUnit),
    bio: String(data.bio || ''),
    languages:
      Array.isArray(data.languages) && data.languages.length > 0
        ? (data.languages as string[])
        : ['Sinhala', 'English'],
    rating: typeof data.rating === 'number' ? data.rating : 5.0,
    reviewCount: typeof data.reviewCount === 'number' ? data.reviewCount : 0,
    isAvailable: Boolean(data.availableNow),
    status:
      data.verificationStatus === 'approved' || data.verificationStatus === 'rejected'
        ? data.verificationStatus
        : 'pending',
    createdAt: toIsoString(data.createdAt),
    email: privateData ? String(privateData.email || '') : undefined,
    phone: privateData ? String(privateData.phone || '') : undefined,
    postalCode: privateData ? String(privateData.postalCode || '') : undefined,
    nicFrontUrl: privateData ? String(privateData.nicFrontImage || '') : undefined,
    nicBackUrl: privateData ? String(privateData.nicBackImage || '') : undefined,
    licenseFrontUrl: privateData ? String(privateData.licenseFrontImage || '') : undefined,
    licenseBackUrl: privateData ? String(privateData.licenseBackImage || '') : undefined,
    certificateUrl: privateData ? String(privateData.certificateImage || '') : undefined,
  };
}

function mapServiceRequestDoc(id: string, data: DocumentData): ServiceRequest {
  const rawTrans = String(data.transmission || '');
  const transmission: Transmission | '' =
    rawTrans === 'Auto' || rawTrans === 'Manual' ? rawTrans : '';

  return {
    id,
    customerId: String(data.customerId || ''),
    customerName: String(data.customerName || ''),
    customerPhone: String(data.customerPhone || ''),
    workerId: String(data.workerId || ''),
    workerName: String(data.workerName || ''),
    workerCategory: normalizeCategory(data.workerCategory),
    workerPhotoUrl: String(data.workerPhotoUrl || ''),
    workerCity: String(data.workerCity || ''),
    workerPhone: String(data.workerPhone || ''),
    date: String(data.date || ''),
    time: String(data.time || ''),
    locationArea: String(data.locationArea || ''),
    transmission,
    jobDescription: String(data.jobDescription || ''),
    note: String(data.note || ''),
    status:
      data.status === 'accepted' || data.status === 'declined' ? data.status : 'pending',
    createdAt: toIsoString(data.createdAt),
  };
}

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

/**
 * Merges live Firestore approved workers with the 6 curated sample Sri Lankan verified workers
 * (deduplicated by ID so if an Admin edits/rejects a seeded sample worker in Firestore, the live
 * Firestore record takes precedence).
 */
export function mergeApprovedWithSamples(liveApproved: WorkerAccount[], knownFirestoreIds?: Set<string>): WorkerAccount[] {
  const byId = new Map<string, WorkerAccount>();
  for (const w of liveApproved) {
    byId.set(w.id, w);
  }
  // Demo workers are for development only: never show them to real customers
  for (const sample of import.meta.env.DEV ? SAMPLE_VERIFIED_WORKERS : []) {
    if (!byId.has(sample.id) && !(knownFirestoreIds && knownFirestoreIds.has(sample.id))) {
      byId.set(sample.id, {
        id: sample.id,
        name: sample.name,
        category: sample.category,
        district: sample.district,
        city: sample.city,
        experienceYears: sample.experienceYears,
        skills: sample.skills,
        vehicleTypes: sample.vehicleTypes,
        rateAmount: sample.rateAmount,
        rateUnit: sample.rateUnit,
        bio: sample.bio,
        languages: sample.languages,
        photoUrl: sample.photoUrl,
        status: 'approved',
        isAvailable: sample.isAvailable,
        rating: sample.rating,
        reviewCount: sample.reviewCount,
        createdAt: sample.createdAt,
      });
    }
  }
  return Array.from(byId.values());
}

export async function getUserAccount(uid: string): Promise<StoredUserRecord | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return mapUserDoc(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createCustomerAccount(
  identity: GoogleIdentity,
  input: {
    name: string;
    phone: string;
    district: SriLankaDistrict;
    city: string;
    postalCode: string;
  },
): Promise<CustomerAccount> {
  const path = `users/${identity.uid}`;
  const formattedPhone = clip(formatPhoneDisplay(input.phone), SCHEMA_LIMITS.PHONE_MAX);
  const cleanName = clip(input.name, SCHEMA_LIMITS.NAME_MAX);
  const cleanCity = clip(input.city, SCHEMA_LIMITS.CITY_MAX);
  const cleanPhoto = clip(identity.photoUrl || '', SCHEMA_LIMITS.PHOTO_URL_MAX);

  try {
    await setDoc(doc(db, 'users', identity.uid), {
      uid: identity.uid,
      role: 'customer',
      name: cleanName,
      email: identity.email,
      phone: formattedPhone,
      district: input.district,
      city: cleanCity,
      postalCode: input.postalCode.trim(),
      photoUrl: cleanPhoto,
      termsAccepted: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: identity.uid,
      email: identity.email,
      name: cleanName,
      phone: formattedPhone,
      photoUrl: cleanPhoto,
      district: input.district,
      city: cleanCity,
      postalCode: input.postalCode.trim(),
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createWorkerAccount(
  identity: GoogleIdentity,
  input: {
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
  },
): Promise<WorkerAccount> {
  const formattedPhone = clip(formatPhoneDisplay(input.phone), SCHEMA_LIMITS.PHONE_MAX);
  const cleanName = clip(input.name, SCHEMA_LIMITS.NAME_MAX);
  const cleanCity = clip(input.city, SCHEMA_LIMITS.CITY_MAX);
  const cleanPhoto = clip(identity.photoUrl || '', SCHEMA_LIMITS.PHOTO_URL_MAX);
  const fallbackBio = `Verified independent service provider based in ${cleanCity}, ${input.district}.`;
  const rawBio = input.bio.trim().length >= SCHEMA_LIMITS.BIO_MIN ? input.bio.trim() : fallbackBio;
  const cleanBio = clip(rawBio, SCHEMA_LIMITS.BIO_MAX);
  const safeExp = Math.min(50, Math.max(1, Math.round(input.experienceYears || 1)));
  const safeRate = Math.min(100000, Math.max(200, Math.round(input.rateAmount || 2000)));
  const isDriver = input.category === 'drivers';
  const cleanSkills: Transmission[] = isDriver
    ? input.skills.length > 0
      ? input.skills
      : ['Auto']
    : [];
  const cleanVehicles: VehicleCategory[] = isDriver ? input.vehicleTypes : [];

  const path = `workers/${identity.uid}`;
  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'users', identity.uid), {
      uid: identity.uid,
      role: 'worker',
      name: cleanName,
      email: identity.email,
      phone: formattedPhone,
      district: input.district,
      city: cleanCity,
      postalCode: input.postalCode.trim(),
      photoUrl: cleanPhoto,
      termsAccepted: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'workers', identity.uid), {
      uid: identity.uid,
      name: cleanName,
      photoUrl: cleanPhoto,
      category: input.category,
      district: input.district,
      city: cleanCity,
      transmissions: cleanSkills,
      vehicleTypes: cleanVehicles,
      experienceYears: safeExp,
      rateLkr: safeRate,
      rateUnit: toFirestoreRateUnit(input.rateUnit),
      bio: cleanBio,
      languages: ['Sinhala', 'English'],
      rating: 5.0,
      reviewCount: 0,
      availableNow: true,
      verificationStatus: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'workers', identity.uid, 'private', 'verification'), {
      uid: identity.uid,
      email: identity.email,
      phone: formattedPhone,
      postalCode: input.postalCode.trim(),
      nicFrontImage: input.nicFrontUrl,
      nicBackImage: input.nicBackUrl,
      licenseFrontImage: isDriver ? input.licenseFrontUrl : '',
      licenseBackImage: isDriver ? input.licenseBackUrl : '',
      certificateImage: !isDriver ? input.certificateUrl : '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      id: identity.uid,
      email: identity.email,
      name: cleanName,
      phone: formattedPhone,
      photoUrl: cleanPhoto,
      category: input.category,
      district: input.district,
      city: cleanCity,
      postalCode: input.postalCode.trim(),
      experienceYears: safeExp,
      skills: cleanSkills,
      vehicleTypes: cleanVehicles,
      rateAmount: safeRate,
      rateUnit: input.rateUnit,
      bio: cleanBio,
      languages: ['Sinhala', 'English'],
      nicFrontUrl: input.nicFrontUrl,
      nicBackUrl: input.nicBackUrl,
      licenseFrontUrl: isDriver ? input.licenseFrontUrl : '',
      licenseBackUrl: isDriver ? input.licenseBackUrl : '',
      certificateUrl: !isDriver ? input.certificateUrl : '',
      status: 'pending',
      isAvailable: true,
      rating: 5.0,
      reviewCount: 0,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeApprovedWorkers(
  onData: (workers: WorkerAccount[]) => void,
  onError: (err: Error) => void,
): () => void {
  const path = 'workers';
  const q = query(
    collection(db, 'workers'),
    where('verificationStatus', '==', 'approved'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const liveApproved = snapshot.docs.map((d) => mapWorkerListingDoc(d.id, d.data()));
      onData(mergeApprovedWithSamples(liveApproved));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e as Error);
      }
    },
  );
}

export function subscribeOwnWorkerAccount(
  uid: string,
  onData: (worker: WorkerAccount | null) => void,
  onError: (err: Error) => void,
): () => void {
  const listingRef = doc(db, 'workers', uid);
  const privateRef = doc(db, 'workers', uid, 'private', 'verification');
  let latestListing: DocumentData | null = null;
  let latestPrivate: DocumentData | null = null;

  const emit = () => {
    if (!latestListing) {
      onData(null);
      return;
    }
    onData(mapWorkerListingDoc(uid, latestListing, latestPrivate));
  };

  const unsubListing = onSnapshot(
    listingRef,
    (snap) => {
      latestListing = snap.exists() ? snap.data() : null;
      emit();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `workers/${uid}`);
      } catch (e) {
        onError(e as Error);
      }
    },
  );

  const unsubPrivate = onSnapshot(
    privateRef,
    (snap) => {
      latestPrivate = snap.exists() ? snap.data() : null;
      emit();
    },
    () => {
      // Non-fatal if private doc is momentarily missing during initial batch creation
    },
  );

  return () => {
    unsubListing();
    unsubPrivate();
  };
}

export async function toggleWorkerAvailabilityDoc(
  workerId: string,
  nextAvailable: boolean,
): Promise<void> {
  const path = `workers/${workerId}`;
  try {
    await updateDoc(doc(db, 'workers', workerId), {
      availableNow: nextAvailable,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateWorkerProfileDocs(
  workerId: string,
  updates: {
    district: SriLankaDistrict;
    city: string;
    postalCode: string;
    vehicleTypes: VehicleCategory[];
    rateAmount: number;
    rateUnit: RateUnit;
  },
): Promise<void> {
  const path = `workers/${workerId}`;
  const cleanCity = clip(updates.city, SCHEMA_LIMITS.CITY_MAX);
  const safeRate = Math.min(100000, Math.max(200, Math.round(updates.rateAmount)));
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'workers', workerId), {
      district: updates.district,
      city: cleanCity,
      vehicleTypes: updates.vehicleTypes,
      rateLkr: safeRate,
      rateUnit: toFirestoreRateUnit(updates.rateUnit),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'workers', workerId, 'private', 'verification'), {
      postalCode: updates.postalCode.trim(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', workerId), {
      district: updates.district,
      city: cleanCity,
      postalCode: updates.postalCode.trim(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createServiceRequestDoc(params: {
  customer: CustomerAccount;
  worker: WorkerAccount;
  date: string;
  time: string;
  locationArea: string;
  transmission?: Transmission | '';
  jobDescription?: string;
  note: string;
}): Promise<string> {
  const requestId = createId('req');
  const path = `serviceRequests/${requestId}`;
  const isDriver = params.worker.category === 'drivers';
  try {
    await setDoc(doc(db, 'serviceRequests', requestId), {
      customerId: params.customer.id,
      customerName: clip(params.customer.name, SCHEMA_LIMITS.NAME_MAX),
      customerPhone: clip(params.customer.phone, SCHEMA_LIMITS.PHONE_MAX),
      workerId: params.worker.id,
      workerName: clip(params.worker.name, SCHEMA_LIMITS.NAME_MAX),
      workerCategory: params.worker.category,
      workerPhotoUrl: clip(params.worker.photoUrl, SCHEMA_LIMITS.PHOTO_URL_MAX),
      workerCity: clip(params.worker.city, SCHEMA_LIMITS.CITY_MAX),
      workerPhone: '',
      date: params.date.trim(),
      time: params.time.trim(),
      locationArea: clip(params.locationArea, SCHEMA_LIMITS.LOCATION_MAX),
      transmission: isDriver ? params.transmission || 'Auto' : '',
      jobDescription: isDriver
        ? ''
        : clip(params.jobDescription || '', SCHEMA_LIMITS.JOB_DESC_MAX),
      note: clip(params.note, SCHEMA_LIMITS.NOTE_MAX),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return requestId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeCustomerRequests(
  customerId: string,
  onData: (requests: ServiceRequest[]) => void,
  onError: (err: Error) => void,
): () => void {
  const path = 'serviceRequests';
  const q = query(
    collection(db, 'serviceRequests'),
    where('customerId', '==', customerId),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapServiceRequestDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e as Error);
      }
    },
  );
}

export function subscribeWorkerRequests(
  workerId: string,
  onData: (requests: ServiceRequest[]) => void,
  onError: (err: Error) => void,
): () => void {
  const path = 'serviceRequests';
  const q = query(
    collection(db, 'serviceRequests'),
    where('workerId', '==', workerId),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapServiceRequestDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e as Error);
      }
    },
  );
}

export async function respondToServiceRequestDoc(
  requestId: string,
  decision: 'accepted' | 'declined',
  workerPhone: string,
): Promise<void> {
  const path = `serviceRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'serviceRequests', requestId), {
      status: decision,
      workerPhone: decision === 'accepted' ? clip(workerPhone, SCHEMA_LIMITS.PHONE_MAX) : '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminSeedSampleWorkers(): Promise<void> {
  const path = 'workers';
  try {
    const batch = writeBatch(db);
    for (const seed of SAMPLE_VERIFIED_WORKERS) {
      batch.set(doc(db, 'workers', seed.id), {
        uid: seed.id,
        name: seed.name,
        photoUrl: seed.photoUrl,
        category: seed.category,
        district: seed.district,
        city: seed.city,
        transmissions: seed.skills,
        vehicleTypes: seed.vehicleTypes,
        experienceYears: seed.experienceYears,
        rateLkr: seed.rateAmount,
        rateUnit: toFirestoreRateUnit(seed.rateUnit),
        bio: seed.bio,
        languages: seed.languages,
        rating: seed.rating,
        reviewCount: seed.reviewCount,
        availableNow: seed.isAvailable,
        verificationStatus: 'approved',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'workers', seed.id, 'private', 'verification'), {
        uid: seed.id,
        email: seed.email,
        phone: seed.phone,
        postalCode: seed.postalCode,
        nicFrontImage: seed.nicFrontUrl,
        nicBackImage: seed.nicBackUrl,
        licenseFrontImage: seed.licenseFrontUrl,
        licenseBackImage: seed.licenseBackUrl,
        certificateImage: seed.certificateUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminFetchAllWorkers(): Promise<WorkerAccount[]> {
  const path = 'workers';
  try {
    let snap = await getDocs(query(collection(db, 'workers'), limit(50)));

    // Auto-seed the 6 sample verified workers if the workers collection is completely empty
    if (snap.empty) {
      try {
        await adminSeedSampleWorkers();
        snap = await getDocs(query(collection(db, 'workers'), limit(50)));
      } catch {
        // Proceed with empty list if seeding is unavailable
      }
    }

    const results = await Promise.all(
      snap.docs.map(async (listingDoc) => {
        let privData: DocumentData | null = null;
        try {
          const privSnap = await getDoc(
            doc(db, 'workers', listingDoc.id, 'private', 'verification'),
          );
          if (privSnap.exists()) {
            privData = privSnap.data();
          }
        } catch {
          privData = null;
        }
        return mapWorkerListingDoc(listingDoc.id, listingDoc.data(), privData);
      }),
    );
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateWorkerStatusDoc(
  workerId: string,
  status: VerificationStatus,
): Promise<void> {
  const path = `workers/${workerId}`;
  try {
    await updateDoc(doc(db, 'workers', workerId), {
      verificationStatus: status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
