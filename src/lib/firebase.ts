import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import type { EpisodeItem, TitleItem, UserProfile, WatchHistoryItem } from '../types/cineflix';
import { SEED_EPISODES, SEED_TITLES } from '../data/seedCatalog';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

export const BOOTSTRAPPED_ADMIN_EMAIL = 'narutouzamaki0644@gmail.com';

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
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

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

function formatTimestamp(val: unknown): string | undefined {
  if (!val) return undefined;
  if (typeof val === 'string') return val;
  if (typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  return undefined;
}

export function subscribeToAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return signOut(auth);
}

export async function ensureUserProfile(firebaseUser: User): Promise<UserProfile> {
  const path = `users/${firebaseUser.uid}`;
  const userRef = doc(db, 'users', firebaseUser.uid);
  const isBootstrappedAdmin =
    firebaseUser.emailVerified &&
    firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      // Ensure admin role is reflected if bootstrapped admin or registered in /admins
      let isAdmin = data.role === 'admin' || isBootstrappedAdmin;
      if (!isAdmin) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          if (adminSnap.exists()) isAdmin = true;
        } catch {
          // Ignore non-admin lookup denial
        }
      }
      return {
        uid: data.uid,
        displayName: data.displayName,
        email: data.email,
        photoURL: data.photoURL,
        role: isAdmin ? 'admin' : 'user',
        status: data.status || 'active',
        createdAt: formatTimestamp(data.createdAt),
        updatedAt: formatTimestamp(data.updatedAt),
      };
    }

    const profilePayload = {
      uid: firebaseUser.uid,
      displayName: (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'CineFlix Member').slice(0, 100),
      email: (firebaseUser.email || 'member@cineflix.local').slice(0, 200),
      photoURL: (firebaseUser.photoURL || '').slice(0, 2000),
      role: isBootstrappedAdmin ? 'admin' : 'user',
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, profilePayload);

    if (isBootstrappedAdmin) {
      await setDoc(doc(db, 'admins', firebaseUser.uid), {
        uid: firebaseUser.uid,
        email: profilePayload.email,
        grantedAt: serverTimestamp(),
      });
    }

    return {
      uid: profilePayload.uid,
      displayName: profilePayload.displayName,
      email: profilePayload.email,
      photoURL: profilePayload.photoURL,
      role: isBootstrappedAdmin ? 'admin' : 'user',
      status: 'active',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCatalogFromFirestore(): Promise<TitleItem[]> {
  const path = 'titles';
  try {
    const q = query(collection(db, path), orderBy('releaseYear', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as TitleItem),
        id: d.id,
        createdAt: formatTimestamp(data.createdAt),
        updatedAt: formatTimestamp(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSeriesEpisodes(seriesId: string): Promise<EpisodeItem[]> {
  const path = `titles/${seriesId}/episodes`;
  try {
    const q = query(
      collection(db, 'titles', seriesId, 'episodes'),
      where('seriesId', '==', seriesId),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as EpisodeItem),
        id: d.id,
        createdAt: formatTimestamp(data.createdAt),
        updatedAt: formatTimestamp(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedCatalogToFirestore(): Promise<number> {
  const path = 'titles';
  try {
    // Seed in two compact batches (titles + episodes) to respect Firestore batch limits cleanly
    const titleBatch = writeBatch(db);
    for (const item of SEED_TITLES) {
      const docRef = doc(db, 'titles', item.id);
      const { artworkTheme: _theme, ...rest } = item;
      void _theme;
      titleBatch.set(docRef, {
        id: rest.id,
        title: rest.title.slice(0, 160),
        type: rest.type,
        tagline: (rest.tagline || '').slice(0, 240),
        description: rest.description.slice(0, 2000),
        releaseYear: rest.releaseYear,
        rating: rest.rating.slice(0, 16),
        maturityRating: rest.maturityRating.slice(0, 16),
        duration: rest.duration.slice(0, 40),
        genres: rest.genres.slice(0, 6),
        posterUrl: (rest.posterUrl || '/src/assets/images/poster_solar_drift_1797240563144.jpg').slice(0, 2000),
        backdropUrl: (rest.backdropUrl || '/src/assets/images/hero_obsidian_horizon_1797240563012.jpg').slice(0, 2000),
        videoUrl: (rest.videoUrl || '').slice(0, 2000),
        subtitleUrl: (rest.subtitleUrl || '').slice(0, 2000),
        qualities: (rest.qualities || ['1080p', '720p']).slice(0, 5),
        featured: Boolean(rest.featured),
        trending: Boolean(rest.trending),
        recentlyAdded: Boolean(rest.recentlyAdded),
        recommended: Boolean(rest.recommended),
        viewCount: Number(rest.viewCount) || 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await titleBatch.commit();

    const epBatch = writeBatch(db);
    for (const ep of SEED_EPISODES) {
      const epRef = doc(db, 'titles', ep.seriesId, 'episodes', ep.id);
      epBatch.set(epRef, {
        id: ep.id,
        seriesId: ep.seriesId,
        seasonNumber: ep.seasonNumber,
        episodeNumber: ep.episodeNumber,
        title: ep.title.slice(0, 160),
        description: ep.description.slice(0, 1500),
        durationMinutes: ep.durationMinutes,
        thumbnailUrl: ep.thumbnailUrl.slice(0, 2000),
        videoUrl: ep.videoUrl.slice(0, 2000),
        ...(ep.subtitleUrl ? { subtitleUrl: ep.subtitleUrl.slice(0, 2000) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await epBatch.commit();
    return SEED_TITLES.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveTitleInFirestore(title: TitleItem, isNew: boolean): Promise<void> {
  const path = `titles/${title.id}`;
  const docRef = doc(db, 'titles', title.id);
  const payload = {
    id: title.id,
    title: title.title.trim().slice(0, 160),
    type: title.type,
    tagline: (title.tagline || '').trim().slice(0, 240),
    description: title.description.trim().slice(0, 2000),
    releaseYear: Number(title.releaseYear) || 2026,
    rating: (title.rating || '8.0').slice(0, 16),
    maturityRating: (title.maturityRating || 'PG-13').slice(0, 16),
    duration: (title.duration || '2h 00m').slice(0, 40),
    genres: title.genres.slice(0, 6),
    posterUrl: title.posterUrl.trim().slice(0, 2000),
    backdropUrl: title.backdropUrl.trim().slice(0, 2000),
    videoUrl: (title.videoUrl || '').trim().slice(0, 2000),
    subtitleUrl: (title.subtitleUrl || '').trim().slice(0, 2000),
    qualities: (title.qualities || ['1080p', '720p']).slice(0, 5),
    featured: Boolean(title.featured),
    trending: Boolean(title.trending),
    recentlyAdded: Boolean(title.recentlyAdded),
    recommended: Boolean(title.recommended),
    viewCount: Math.max(0, Math.floor(Number(title.viewCount) || 0)),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(docRef, { ...payload, createdAt: serverTimestamp() });
    } else {
      const { id: _id, ...updateFields } = payload;
      void _id;
      await updateDoc(docRef, updateFields);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteTitleFromFirestore(titleId: string): Promise<void> {
  const path = `titles/${titleId}`;
  try {
    await deleteDoc(doc(db, 'titles', titleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveEpisodeInFirestore(episode: EpisodeItem, isNew: boolean): Promise<void> {
  const path = `titles/${episode.seriesId}/episodes/${episode.id}`;
  const docRef = doc(db, 'titles', episode.seriesId, 'episodes', episode.id);
  const payload = {
    id: episode.id,
    seriesId: episode.seriesId,
    seasonNumber: Math.max(1, Math.floor(Number(episode.seasonNumber) || 1)),
    episodeNumber: Math.max(1, Math.floor(Number(episode.episodeNumber) || 1)),
    title: episode.title.trim().slice(0, 160),
    description: episode.description.trim().slice(0, 1500),
    durationMinutes: Math.max(1, Math.floor(Number(episode.durationMinutes) || 45)),
    thumbnailUrl: episode.thumbnailUrl.trim().slice(0, 2000),
    videoUrl: episode.videoUrl.trim().slice(0, 2000),
    ...(episode.subtitleUrl ? { subtitleUrl: episode.subtitleUrl.trim().slice(0, 2000) } : {}),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(docRef, { ...payload, createdAt: serverTimestamp() });
    } else {
      const { id: _id, seriesId: _sid, ...updateFields } = payload;
      void _id;
      void _sid;
      await updateDoc(docRef, updateFields);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteEpisodeFromFirestore(seriesId: string, episodeId: string): Promise<void> {
  const path = `titles/${seriesId}/episodes/${episodeId}`;
  try {
    await deleteDoc(doc(db, 'titles', seriesId, 'episodes', episodeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserWatchlist(userId: string): Promise<string[]> {
  const path = `users/${userId}/watchlist`;
  try {
    const q = query(
      collection(db, 'users', userId, 'watchlist'),
      where('userId', '==', userId),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleWatchlistInFirestore(
  userId: string,
  titleId: string,
  shouldAdd: boolean,
): Promise<void> {
  const path = `users/${userId}/watchlist/${titleId}`;
  const docRef = doc(db, 'users', userId, 'watchlist', titleId);
  try {
    if (shouldAdd) {
      await setDoc(docRef, {
        titleId,
        userId,
        addedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(docRef);
    }
  } catch (error) {
    handleFirestoreError(error, shouldAdd ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

export async function fetchUserHistory(userId: string): Promise<WatchHistoryItem[]> {
  const path = `users/${userId}/history`;
  try {
    const q = query(
      collection(db, 'users', userId, 'history'),
      where('userId', '==', userId),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          ...(data as WatchHistoryItem),
          id: d.id,
          updatedAt: formatTimestamp(data.updatedAt) || new Date().toISOString(),
        };
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertWatchHistoryInFirestore(
  userId: string,
  item: Omit<WatchHistoryItem, 'updatedAt'>,
): Promise<void> {
  const path = `users/${userId}/history/${item.id}`;
  const docRef = doc(db, 'users', userId, 'history', item.id);
  try {
    const existingSnap = await getDoc(docRef);
    const basePayload = {
      ...(item.episodeId ? { episodeId: item.episodeId.slice(0, 128) } : {}),
      ...(item.seasonNumber ? { seasonNumber: item.seasonNumber } : {}),
      ...(item.episodeNumber ? { episodeNumber: item.episodeNumber } : {}),
      titleName: item.titleName.slice(0, 160),
      ...(item.episodeTitle ? { episodeTitle: item.episodeTitle.slice(0, 160) } : {}),
      posterUrl: item.posterUrl.slice(0, 2000),
      mediaType: item.mediaType,
      progressSeconds: Math.max(0, Number(item.progressSeconds) || 0),
      durationSeconds: Math.max(0, Number(item.durationSeconds) || 0),
      completed: Boolean(item.completed),
      updatedAt: serverTimestamp(),
    };

    if (existingSnap.exists()) {
      await updateDoc(docRef, basePayload);
    } else {
      await setDoc(docRef, {
        id: item.id,
        userId,
        titleId: item.titleId,
        ...basePayload,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllUsersForAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: data.uid,
        displayName: data.displayName,
        email: data.email,
        photoURL: data.photoURL,
        role: data.role,
        status: data.status,
        createdAt: formatTimestamp(data.createdAt),
        updatedAt: formatTimestamp(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserRoleOrStatus(
  targetUser: UserProfile,
  updates: { role?: 'user' | 'admin'; status?: 'active' | 'suspended' },
): Promise<void> {
  const path = `users/${targetUser.uid}`;
  try {
    await updateDoc(doc(db, 'users', targetUser.uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    if (updates.role === 'admin') {
      await setDoc(doc(db, 'admins', targetUser.uid), {
        uid: targetUser.uid,
        email: targetUser.email,
        grantedAt: serverTimestamp(),
      });
    } else if (updates.role === 'user') {
      await deleteDoc(doc(db, 'admins', targetUser.uid));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function uploadMediaToStorage(file: File, folder: 'posters' | 'backdrops' | 'episodes'): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(storage, `cineflix/${folder}/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}
