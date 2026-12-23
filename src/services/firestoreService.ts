import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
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
  ChatConversation,
  ChatMessage,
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
import {
  SCHEMA_LIMITS,
  VALID_SERVICE_CATEGORY_IDS,
  buildConversationId,
  deriveWorkerCode,
  formatPhoneDisplay,
  isValidWorkerCode,
  normalizeVehicleCategories,
} from '../utils/matching';
import { SAMPLE_VERIFIED_WORKERS, createId } from '../utils/storage';

export interface StoredUserRecord {
  uid: string;
  role: 'customer' | 'worker';
  name: string;
  email: string;
  phone: string;
  address: string;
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
  return VALID_SERVICE_CATEGORY_IDS.includes(value as ServiceCategory)
    ? (value as ServiceCategory)
    : 'drivers';
}

function resolveWorkerCode(id: string, rawCode: unknown): string {
  const str = typeof rawCode === 'string' ? rawCode.trim() : '';
  return isValidWorkerCode(str) ? str : deriveWorkerCode(id);
}

function mapUserDoc(uid: string, data: DocumentData): StoredUserRecord {
  const rawRole = String(data.role || 'customer');
  const normalizedRole: 'customer' | 'worker' =
    rawRole === 'worker' || rawRole === 'driver' ? 'worker' : 'customer';

  return {
    uid,
    role: normalizedRole,
    name: String(data.name || ''),
    email: String(data.email || ''),
    phone: String(data.phone || ''),
    address: String(data.address || ''),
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
    workerCode: resolveWorkerCode(id, data.workerCode),
    name: String(data.name || ''),
    photoUrl: String(data.photoUrl || ''),
    category,
    district: (data.district as SriLankaDistrict) || 'Colombo',
    city: String(data.city || ''),
    experienceYears: typeof data.experienceYears === 'number' ? data.experienceYears : 1,
    skills: category === 'drivers' ? (rawSkills.length > 0 ? rawSkills : ['Auto']) : [],
    vehicleTypes: category === 'drivers' ? normalizeVehicleCategories(data.vehicleTypes) : [],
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
    address: privateData ? String(privateData.address || '') : undefined,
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
  const workerId = String(data.workerId || '');

  return {
    id,
    customerId: String(data.customerId || ''),
    customerName: String(data.customerName || ''),
    customerPhone: String(data.customerPhone || ''),
    workerId,
    workerCode: resolveWorkerCode(workerId, data.workerCode),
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

function mapConversationDoc(id: string, data: DocumentData): ChatConversation {
  const workerId = String(data.workerId || '');
  return {
    id,
    customerId: String(data.customerId || ''),
    customerName: String(data.customerName || ''),
    customerPhotoUrl: String(data.customerPhotoUrl || ''),
    workerId,
    workerCode: resolveWorkerCode(workerId, data.workerCode),
    workerName: String(data.workerName || ''),
    workerCategory: normalizeCategory(data.workerCategory),
    workerPhotoUrl: String(data.workerPhotoUrl || ''),
    lastMessageText: String(data.lastMessageText || ''),
    lastMessageSenderId: String(data.lastMessageSenderId || ''),
    lastMessageAt: toIsoString(data.lastMessageAt),
    createdAt: toIsoString(data.createdAt),
  };
}

function mapChatMessageDoc(id: string, data: DocumentData): ChatMessage {
  return {
    id,
    senderId: String(data.senderId || ''),
    senderRole: data.senderRole === 'worker' ? 'worker' : 'customer',
    senderName: String(data.senderName || ''),
    text: String(data.text || ''),
    createdAt: toIsoString(data.createdAt),
  };
}

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

/**
 * Merges live Firestore approved workers with sample Sri Lankan verified workers in dev mode.
 */
export function mergeApprovedWithSamples(
  liveApproved: WorkerAccount[],
  knownFirestoreIds?: Set<string>,
): WorkerAccount[] {
  const byId = new Map<string, WorkerAccount>();
  for (const w of liveApproved) {
    byId.set(w.id, w);
  }
  for (const sample of import.meta.env.DEV ? SAMPLE_VERIFIED_WORKERS : []) {
    if (!byId.has(sample.id) && !(knownFirestoreIds && knownFirestoreIds.has(sample.id))) {
      byId.set(sample.id, {
        id: sample.id,
        workerCode: sample.workerCode,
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
    address: string;
    district: SriLankaDistrict;
    city: string;
    postalCode: string;
  },
): Promise<CustomerAccount> {
  const path = `users/${identity.uid}`;
  const formattedPhone = clip(formatPhoneDisplay(input.phone), SCHEMA_LIMITS.PHONE_MAX);
  const cleanName = clip(input.name, SCHEMA_LIMITS.NAME_MAX);
  const cleanAddress = clip(input.address, SCHEMA_LIMITS.ADDRESS_MAX);
  const cleanCity = clip(input.city, SCHEMA_LIMITS.CITY_MAX);
  const cleanPhoto = clip(identity.photoUrl || '', SCHEMA_LIMITS.PHOTO_URL_MAX);

  try {
    await setDoc(doc(db, 'users', identity.uid), {
      uid: identity.uid,
      role: 'customer',
      name: cleanName,
      email: identity.email,
      phone: formattedPhone,
      address: cleanAddress,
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
      address: cleanAddress,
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
    address: string;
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
  const workerCode = deriveWorkerCode(identity.uid);
  const formattedPhone = clip(formatPhoneDisplay(input.phone), SCHEMA_LIMITS.PHONE_MAX);
  const cleanName = clip(input.name, SCHEMA_LIMITS.NAME_MAX);
  const cleanAddress = clip(input.address, SCHEMA_LIMITS.ADDRESS_MAX);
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
      address: cleanAddress,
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
      workerCode,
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
      address: cleanAddress,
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
      workerCode,
      email: identity.email,
      name: cleanName,
      phone: formattedPhone,
      address: cleanAddress,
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
    address: string;
    district: SriLankaDistrict;
    city: string;
    postalCode: string;
    skills?: Transmission[];
    vehicleTypes: VehicleCategory[];
    rateAmount: number;
    rateUnit: RateUnit;
  },
): Promise<void> {
  const path = `workers/${workerId}`;
  const cleanAddress = clip(updates.address, SCHEMA_LIMITS.ADDRESS_MAX);
  const cleanCity = clip(updates.city, SCHEMA_LIMITS.CITY_MAX);
  const safeRate = Math.min(100000, Math.max(200, Math.round(updates.rateAmount)));
  try {
    const batch = writeBatch(db);
    const workerUpdatePayload: Record<string, unknown> = {
      district: updates.district,
      city: cleanCity,
      vehicleTypes: updates.vehicleTypes,
      rateLkr: safeRate,
      rateUnit: toFirestoreRateUnit(updates.rateUnit),
      updatedAt: serverTimestamp(),
    };
    if (updates.skills !== undefined) {
      workerUpdatePayload.transmissions = updates.skills;
    }
    batch.update(doc(db, 'workers', workerId), workerUpdatePayload);
    batch.update(doc(db, 'workers', workerId, 'private', 'verification'), {
      address: cleanAddress,
      postalCode: updates.postalCode.trim(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', workerId), {
      address: cleanAddress,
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
  const workerCode = resolveWorkerCode(params.worker.id, params.worker.workerCode);
  try {
    await setDoc(doc(db, 'serviceRequests', requestId), {
      customerId: params.customer.id,
      customerName: clip(params.customer.name, SCHEMA_LIMITS.NAME_MAX),
      customerPhone: clip(params.customer.phone, SCHEMA_LIMITS.PHONE_MAX),
      workerId: params.worker.id,
      workerCode,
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

// --- IN-APP MESSAGING (CUSTOMER <-> WORKER) ---

export function subscribeUserConversations(
  uid: string,
  role: 'customer' | 'worker',
  onData: (conversations: ChatConversation[]) => void,
  onError: (err: Error) => void,
): () => void {
  const path = 'conversations';
  const field = role === 'customer' ? 'customerId' : 'workerId';
  const q = query(collection(db, 'conversations'), where(field, '==', uid), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapConversationDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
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

export function subscribeConversationMessages(
  conversationId: string,
  onData: (messages: ChatMessage[]) => void,
  onError: (err: Error) => void,
): () => void {
  const path = `conversations/${conversationId}/messages`;
  const q = query(
    collection(db, 'conversations', conversationId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => mapChatMessageDoc(d.id, d.data())));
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

export async function sendChatMessageDoc(params: {
  customerId: string;
  customerName: string;
  customerPhotoUrl: string;
  workerId: string;
  workerCode: string;
  workerName: string;
  workerCategory: ServiceCategory;
  workerPhotoUrl: string;
  senderId: string;
  senderRole: 'customer' | 'worker';
  senderName: string;
  text: string;
}): Promise<string> {
  const conversationId = buildConversationId(params.customerId, params.workerId);
  const messageId = createId('msg');
  const cleanText = clip(params.text, SCHEMA_LIMITS.MESSAGE_MAX);
  const cleanSenderName = clip(params.senderName, SCHEMA_LIMITS.NAME_MAX);
  const convRef = doc(db, 'conversations', conversationId);
  const msgRef = doc(db, 'conversations', conversationId, 'messages', messageId);

  const path = `conversations/${conversationId}/messages/${messageId}`;
  try {
    const existingConv = await getDoc(convRef);
    if (!existingConv.exists()) {
      await setDoc(convRef, {
        conversationId,
        customerId: params.customerId,
        customerName: clip(params.customerName, SCHEMA_LIMITS.NAME_MAX),
        customerPhotoUrl: clip(params.customerPhotoUrl, SCHEMA_LIMITS.PHOTO_URL_MAX),
        workerId: params.workerId,
        workerCode: resolveWorkerCode(params.workerId, params.workerCode),
        workerName: clip(params.workerName, SCHEMA_LIMITS.NAME_MAX),
        workerCategory: params.workerCategory,
        workerPhotoUrl: clip(params.workerPhotoUrl, SCHEMA_LIMITS.PHOTO_URL_MAX),
        lastMessageText: cleanText,
        lastMessageSenderId: params.senderId,
        lastMessageAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(msgRef, {
        senderId: params.senderId,
        senderRole: params.senderRole,
        senderName: cleanSenderName,
        text: cleanText,
        createdAt: serverTimestamp(),
      });
    } else {
      const batch = writeBatch(db);
      batch.set(msgRef, {
        senderId: params.senderId,
        senderRole: params.senderRole,
        senderName: cleanSenderName,
        text: cleanText,
        createdAt: serverTimestamp(),
      });
      batch.update(convRef, {
        lastMessageText: cleanText,
        lastMessageSenderId: params.senderId,
        lastMessageAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    }
    return conversationId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- ADMIN OPERATIONS ---

export async function adminSeedSampleWorkers(): Promise<void> {
  const path = 'workers';
  try {
    const batch = writeBatch(db);
    for (const seed of SAMPLE_VERIFIED_WORKERS) {
      batch.set(doc(db, 'workers', seed.id), {
        uid: seed.id,
        workerCode: seed.workerCode,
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
        address: seed.address,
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
