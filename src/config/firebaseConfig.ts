import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  Auth,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  orderBy,
  serverTimestamp,
  getDocFromServer,
  Firestore,
  Timestamp,
} from 'firebase/firestore';
import appletFirebaseConfig from '../../firebase-applet-config.json';
import {
  GiftData,
  GiftResponseRecord,
  GiftResponseType,
  SavedGiftLinkSummary,
} from '../types/gift';
import { GIFT_LIMITS, isValidGiftId, sanitizeGiftData } from '../utils/giftLogic';

/**
 * ============================================================================
 * FIREBASE SETUP (For hosting on Netlify or your own Firebase project)
 * ============================================================================
 * 1. Go to https://console.firebase.google.com and create a free project.
 * 2. Enable "Firestore Database" (in Production mode) and "Authentication" -> Google.
 * 3. In Project Settings -> General -> Your apps, register a Web App.
 * 4. Copy your firebaseConfig values and paste them into FIREBASE_CONFIG below.
 *    When running inside AI Studio, this automatically uses your provisioned
 *    firebase-applet-config.json out of the box.
 * ============================================================================
 */
export const FIREBASE_CONFIG = {
  apiKey: appletFirebaseConfig.apiKey,
  authDomain: appletFirebaseConfig.authDomain,
  projectId: appletFirebaseConfig.projectId,
  storageBucket: appletFirebaseConfig.storageBucket,
  messagingSenderId: appletFirebaseConfig.messagingSenderId,
  appId: appletFirebaseConfig.appId,
  firestoreDatabaseId: appletFirebaseConfig.firestoreDatabaseId,
};

export function isFirebaseConfigured(): boolean {
  const { apiKey, projectId, appId } = FIREBASE_CONFIG;
  return Boolean(
    apiKey &&
      projectId &&
      appId &&
      !apiKey.includes('YOUR_') &&
      !projectId.includes('YOUR_') &&
      projectId !== 'remixed-project-id'
  );
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;

if (isFirebaseConfigured()) {
  app =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          apiKey: FIREBASE_CONFIG.apiKey,
          authDomain: FIREBASE_CONFIG.authDomain,
          projectId: FIREBASE_CONFIG.projectId,
          storageBucket: FIREBASE_CONFIG.storageBucket,
          messagingSenderId: FIREBASE_CONFIG.messagingSenderId,
          appId: FIREBASE_CONFIG.appId,
        });
  db = FIREBASE_CONFIG.firestoreDatabaseId
    ? getFirestore(app, FIREBASE_CONFIG.firestoreDatabaseId)
    : getFirestore(app);
  auth = getAuth(app);
}

export { db, auth };

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  if (!auth) {
    callback(null);
    return () => undefined;
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInAdminWithGoogle(): Promise<User | null> {
  if (!auth) return null;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutAdminGoogle(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export async function fetchGiftById(giftId: string): Promise<GiftData | null> {
  if (!db || !isValidGiftId(giftId)) return null;
  const path = `gifts/${giftId}`;
  try {
    const snap = await getDoc(doc(db, 'gifts', giftId));
    if (!snap.exists()) return null;
    const raw = snap.data() as Partial<GiftData>;
    return sanitizeGiftData(raw as GiftData);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveGiftToCloud(giftId: string, rawData: GiftData): Promise<void> {
  if (!db || !auth?.currentUser) {
    throw new Error('Please sign in with Google to save online short links.');
  }
  if (!isValidGiftId(giftId)) {
    throw new Error('Short link ID must be 2–48 lowercase letters, numbers, or hyphens.');
  }

  const data = sanitizeGiftData(rawData);
  const path = `gifts/${giftId}`;
  const docRef = doc(db, 'gifts', giftId);

  const payload = {
    herName: data.herName,
    herNickname: data.herNickname,
    myName: data.myName,
    birthdayDate: data.birthdayDate,
    heroPhotoUrl: data.heroPhotoUrl,
    heroSubtitle: data.heroSubtitle,
    sectionTitles: data.sectionTitles,
    galleryPhotos: data.galleryPhotos,
    qualities: data.qualities,
    reasons: data.reasons,
    timeline: data.timeline,
    vouchers: data.vouchers,
    visibleSections: data.visibleSections,
    introCurtainEnabled: data.introCurtainEnabled,
    trackResponses: data.trackResponses,
    musicMelody: data.musicMelody,
    darkMode: data.darkMode,
    loveEmojisEnabled: data.loveEmojisEnabled,
    footerText: data.footerText,
    loveLetterText: data.loveLetterText,
    finalQuestionText: data.finalQuestionText,
    theme: data.theme,
  };

  const approxSize = JSON.stringify(payload).length;
  if (approxSize > 900_000) {
    throw new Error(
      'Too many large uploaded photos for one cloud link. Remove an extra photo or paste an imgbb.com link instead.'
    );
  }

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        id: giftId,
        ownerId: auth.currentUser.uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listMyGiftsFromCloud(): Promise<SavedGiftLinkSummary[]> {
  if (!db || !auth?.currentUser) return [];
  const path = 'gifts';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', auth.currentUser.uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const items: SavedGiftLinkSummary[] = [];
    snap.forEach((docSnap) => {
      const raw = docSnap.data() as Record<string, unknown>;
      const updated = raw.updatedAt instanceof Timestamp ? raw.updatedAt.toMillis() : Date.now();
      const sanitized = sanitizeGiftData(raw as unknown as GiftData);
      items.push({
        id: String(raw.id || docSnap.id),
        herName: sanitized.herName,
        birthdayDate: sanitized.birthdayDate,
        theme: sanitized.theme,
        updatedAtMs: updated,
        data: sanitized,
      });
    });
    return items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteGiftFromCloud(giftId: string): Promise<void> {
  if (!db || !auth?.currentUser || !isValidGiftId(giftId)) return;
  const path = `gifts/${giftId}`;
  try {
    await deleteDoc(doc(db, 'gifts', giftId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function generateResponseId(type: GiftResponseType): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${type}_${Date.now()}_${rand}`;
}

export async function recordGiftResponse(
  giftId: string,
  type: GiftResponseType,
  message = ''
): Promise<boolean> {
  if (!db || !isValidGiftId(giftId)) return false;
  const trimmed = message.trim().slice(0, GIFT_LIMITS.RESPONSE_MESSAGE_MAX);
  if ((type === 'note' || type === 'voucher') && !trimmed) return false;

  const responseId = generateResponseId(type);
  const path = `gifts/${giftId}/responses/${responseId}`;
  try {
    await setDoc(doc(db, 'gifts', giftId, 'responses', responseId), {
      type,
      message: trimmed,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    // Non-fatal for recipient browsing experience; log structured context silently
    console.warn('Could not record gift response:', path, error);
    return false;
  }
}

export async function listGiftResponses(giftId: string): Promise<GiftResponseRecord[]> {
  if (!db || !auth?.currentUser || !isValidGiftId(giftId)) return [];
  const path = `gifts/${giftId}/responses`;
  try {
    const q = query(
      collection(db, 'gifts', giftId, 'responses'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    const list: GiftResponseRecord[] = [];
    snap.forEach((docSnap) => {
      const raw = docSnap.data() as Record<string, unknown>;
      const type: GiftResponseType =
        raw.type === 'yes' || raw.type === 'note' || raw.type === 'voucher' ? raw.type : 'visit';
      const createdAtMs = raw.createdAt instanceof Timestamp ? raw.createdAt.toMillis() : Date.now();
      list.push({
        id: docSnap.id,
        type,
        message: String(raw.message || ''),
        createdAtMs,
      });
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteGiftResponse(giftId: string, responseId: string): Promise<void> {
  if (!db || !auth?.currentUser || !isValidGiftId(giftId)) return;
  const path = `gifts/${giftId}/responses/${responseId}`;
  try {
    await deleteDoc(doc(db, 'gifts', giftId, 'responses', responseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
