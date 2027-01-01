import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  writeBatch,
  collection,
  getDocs,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { HotelActivitySchedule, HotelBranch, ManagerAccount, ReceptionAccount, Room, RoomServiceItem, UserRole } from '../types';
import { getHotelId } from '../utils/hotelIsolation';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'm2premium.bus@gmail.com';

export interface CloudUserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  branch?: string;
}

interface FirebaseContextValue {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  userProfile: CloudUserProfile | null;
  isCloudAdmin: boolean;
  isSyncingCloud: boolean;
  signInWithGoogle: () => Promise<CloudUserProfile | null>;
  signOutCloud: () => Promise<void>;
  seedInitialCloudData: (branches: HotelBranch[], rooms: Room[]) => Promise<{ branchesSynced: number; roomsSynced: number }>;
  fetchCloudRooms: () => Promise<{ id: string; status: Room['status']; assignedStaff?: string }[]>;
  updateCloudRoomStatus: (roomId: string, status: Room['status'], assignedStaff?: string) => Promise<void>;
  createCloudAuditLog: (action: string, details: string, branch?: string) => Promise<void>;
  syncManagerAccountToCloud: (account: ManagerAccount, isNew?: boolean) => Promise<boolean>;
  syncReceptionAccountToCloud: (account: ReceptionAccount, isNew?: boolean) => Promise<boolean>;
  syncHotelWorkspaceToCloud: (branch: HotelBranch, baseUpdatedAt?: number) => Promise<boolean>;
  deleteHotelFromCloud: (params: {
    branch: HotelBranch;
    managerUids?: string[];
    receptionUids?: string[];
  }) => Promise<boolean>;
  syncHotelRoomToCloud: (branchName: string, room: Room, branches?: HotelBranch[], baseUpdatedAt?: number) => Promise<boolean>;
  syncHotelServiceToCloud: (branchName: string, item: RoomServiceItem, branches?: HotelBranch[], baseUpdatedAt?: number) => Promise<boolean>;
  syncHotelScheduleToCloud: (branchName: string, schedule: HotelActivitySchedule, branches?: HotelBranch[], baseUpdatedAt?: number) => Promise<boolean>;
  syncHotelRecordToCloud: (params: {
    branchName: string;
    recordId: string;
    recordType: 'booking' | 'order' | 'payment' | 'staff_log';
    title: string;
    summary?: string;
    amount?: number;
    status: 'pending' | 'active' | 'completed' | 'cancelled';
    branches?: HotelBranch[];
  }) => Promise<boolean>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

const sanitizeId = (raw: string): string =>
  raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || 'item_0';

const clampStr = (val: string | undefined, max: number, fallback = ''): string =>
  (val ?? fallback).toString().trim().slice(0, max);

const CLOCK_SKEW_TOLERANCE_MS = 2000;

function toServerMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis: unknown }).toMillis === 'function') {
    try {
      return (val as { toMillis: () => number }).toMillis();
    } catch {
      return 0;
    }
  }
  return 0;
}

function isTransientNetworkError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const msg = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  return (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === 'resource-exhausted' ||
    code === 'aborted' ||
    msg.includes('client is offline') ||
    msg.includes('network') ||
    msg.includes('unavailable') ||
    msg.includes('failed to fetch') ||
    msg.includes('timeout')
  );
}

function isAuthError(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  return (
    code === 'permission-denied' ||
    code === 'unauthenticated' ||
    msg.includes('permission-denied') ||
    msg.includes('insufficient permissions') ||
    msg.includes('unauthenticated')
  );
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<CloudUserProfile | null>(null);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const inFlightProfilesRef = useRef<Map<string, Promise<CloudUserProfile | null>>>(new Map());
  const signInInFlightRef = useRef<Promise<CloudUserProfile | null> | null>(null);

  const isCloudAdmin = Boolean(
    firebaseUser?.emailVerified &&
      (firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL || userProfile?.role === 'admin')
  );

  const ensureUserProfile = useCallback(async (user: FirebaseUser): Promise<CloudUserProfile | null> => {
    if (!user.emailVerified || !user.email) {
      return null;
    }
    const uid = sanitizeId(user.uid);
    const existingPromise = inFlightProfilesRef.current.get(uid);
    if (existingPromise) {
      return existingPromise;
    }

    const work = (async (): Promise<CloudUserProfile | null> => {
      const profilePath = `users/${uid}`;
      const ref = doc(db, 'users', uid);

      let existingSnap;
      try {
        existingSnap = await getDoc(ref);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, profilePath);
      }

      if (existingSnap.exists()) {
        const data = existingSnap.data();
        const role: UserRole =
          data.role === 'admin' || data.role === 'manager' || data.role === 'reception' ? data.role : 'guest';
        const profile: CloudUserProfile = {
          uid,
          displayName: clampStr(data.displayName, 120, user.displayName || 'Guest'),
          email: clampStr(data.email, 180, user.email || ''),
          photoURL: data.photoURL ? clampStr(data.photoURL, 500) : undefined,
          role,
          branch: data.branch ? clampStr(data.branch, 120) : undefined,
        };
        setUserProfile(profile);
        return profile;
      }

      const assignedRole: UserRole =
        user.email === BOOTSTRAPPED_ADMIN_EMAIL ? 'admin' : 'guest';
      const displayName = clampStr(
        user.displayName || user.email?.split('@')[0] || 'User',
        120,
        'User'
      );
      const photoURL = user.photoURL ? clampStr(user.photoURL, 500) : undefined;

      const payload: Record<string, unknown> = {
        uid,
        displayName,
        email: clampStr(user.email || '', 180, 'guest@m2hotels.com'),
        role: assignedRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;

      try {
        await setDoc(ref, payload);
      } catch (writeErr) {
        // Re-read once in case another tab created the profile concurrently
        try {
          const retrySnap = await getDoc(ref);
          if (retrySnap.exists()) {
            const data = retrySnap.data();
            const role: UserRole =
              data.role === 'admin' || data.role === 'manager' || data.role === 'reception' ? data.role : 'guest';
            const recovered: CloudUserProfile = {
              uid,
              displayName: clampStr(data.displayName, 120, displayName),
              email: clampStr(data.email, 180, user.email || ''),
              photoURL: data.photoURL ? clampStr(data.photoURL, 500) : undefined,
              role,
              branch: data.branch ? clampStr(data.branch, 120) : undefined,
            };
            setUserProfile(recovered);
            return recovered;
          }
        } catch {
          // fall through to original error handler
        }
        handleFirestoreError(writeErr, OperationType.CREATE, profilePath);
      }

      const profile: CloudUserProfile = {
        uid,
        displayName,
        email: clampStr(user.email || '', 180, 'guest@m2hotels.com'),
        photoURL,
        role: assignedRole,
      };
      setUserProfile(profile);
      return profile;
    })();

    inFlightProfilesRef.current.set(uid, work);
    try {
      return await work;
    } finally {
      inFlightProfilesRef.current.delete(uid);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await ensureUserProfile(user);
        } catch (err) {
          console.warn('Cloud profile sync skipped:', err);
        }
      } else {
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [ensureUserProfile]);

  const signInWithGoogle = useCallback(async (): Promise<CloudUserProfile | null> => {
    if (signInInFlightRef.current) {
      return signInInFlightRef.current;
    }

    const work = (async (): Promise<CloudUserProfile | null> => {
      try {
        const result = await signInWithPopup(auth, googleProvider);
        if (result.user) {
          return await ensureUserProfile(result.user);
        }
        return null;
      } catch (err: unknown) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code || '')
            : '';

        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          return null;
        }
        if (code === 'auth/popup-blocked') {
          throw new Error(
            'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.'
          );
        }
        if (code === 'auth/unauthorized-domain') {
          throw new Error(
            'This domain is not authorized for Firebase sign-in. Add it under Firebase Console → Authentication → Authorized domains.'
          );
        }
        if (code === 'auth/network-request-failed') {
          throw new Error('Network error during Google sign-in. Please check your connection and retry.');
        }
        throw err instanceof Error ? err : new Error('Google sign-in failed. Please try again.');
      }
    })();

    signInInFlightRef.current = work;
    try {
      return await work;
    } finally {
      signInInFlightRef.current = null;
    }
  }, [ensureUserProfile]);

  const signOutCloud = useCallback(async () => {
    await signOut(auth);
    setUserProfile(null);
  }, []);

  const seedInitialCloudData = useCallback(
    async (branches: HotelBranch[], rooms: Room[]) => {
      if (!firebaseUser || !isCloudAdmin) {
        throw new Error('Admin Google Sign-In required to sync hotel inventory to Cloud Firestore.');
      }
      setIsSyncingCloud(true);
      try {
        const batch = writeBatch(db);
        const limitedBranches = branches.slice(0, 10);
        const limitedRooms = rooms.slice(0, 30);

        for (const b of limitedBranches) {
          const bId = sanitizeId(b.id);
          const status = ['active', 'inactive', 'maintenance'].includes(b.status)
            ? b.status
            : 'active';
          batch.set(doc(db, 'branches', bId), {
            name: clampStr(b.name, 140, 'M2 Branch'),
            city: clampStr(b.city, 80, 'Lagos'),
            status,
            totalRooms: Math.max(0, Math.min(10000, Number(b.totalRooms) || 0)),
            updatedAt: serverTimestamp(),
          });
        }

        for (const r of limitedRooms) {
          const rId = sanitizeId(r.id);
          const status = ['available', 'occupied', 'reserved', 'cleaning', 'maintenance'].includes(r.status)
            ? r.status
            : 'available';
          batch.set(doc(db, 'rooms', rId), {
            number: clampStr(r.number, 24, '101'),
            type: clampStr(r.type, 100, 'Standard Room'),
            category: clampStr(r.category, 60, 'Standard Room'),
            branch: clampStr(r.branch, 140, 'M2 Grand'),
            floor: Math.max(-5, Math.min(200, Number(r.floor) || 1)),
            pricePerNight: Math.max(0, Math.min(100000000, Number(r.pricePerNight) || 0)),
            status,
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();
        return { branchesSynced: limitedBranches.length, roomsSynced: limitedRooms.length };
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'branches/rooms');
      } finally {
        setIsSyncingCloud(false);
      }
    },
    [firebaseUser, isCloudAdmin]
  );

  const fetchCloudRooms = useCallback(async () => {
    if (!firebaseUser) return [];
    const path = 'rooms';
    try {
      const q = query(collection(db, path), limit(100));
      const snap = await getDocs(q);
      return snap.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          status: data.status as Room['status'],
          assignedStaff: data.assignedStaff as string | undefined,
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }, [firebaseUser]);

  const updateCloudRoomStatus = useCallback(
    async (roomId: string, status: Room['status'], assignedStaff?: string) => {
      if (!firebaseUser || !isCloudAdmin) return;
      const cleanId = sanitizeId(roomId);
      const path = `rooms/${cleanId}`;
      try {
        const updatePayload: Record<string, unknown> = {
          status,
          updatedAt: serverTimestamp(),
        };
        if (assignedStaff !== undefined) {
          updatePayload.assignedStaff = clampStr(assignedStaff, 120);
        }
        await updateDoc(doc(db, 'rooms', cleanId), updatePayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [firebaseUser, isCloudAdmin]
  );

  const createCloudAuditLog = useCallback(
    async (action: string, details: string, branch?: string) => {
      if (!firebaseUser?.emailVerified) return;
      const uid = sanitizeId(firebaseUser.uid);
      const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const path = `auditLogs/${logId}`;
      try {
        const payload: Record<string, unknown> = {
          userId: uid,
          action: clampStr(action, 80, 'ACTION'),
          details: clampStr(details, 500, 'Operational event'),
          createdAt: serverTimestamp(),
        };
        if (branch) payload.branch = clampStr(branch, 140);
        await setDoc(doc(db, 'auditLogs', logId), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [firebaseUser]
  );

  const syncManagerAccountToCloud = useCallback(
    async (account: ManagerAccount, isNew = false): Promise<boolean> => {
      if (!firebaseUser || !isCloudAdmin) return false;
      const uid = account.uid.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_').slice(0, 64);
      if (!/^M2-MGR-[A-Z0-9_-]+$/.test(uid)) return false;
      const path = `managerAccounts/${uid}`;
      try {
        const ref = doc(db, 'managerAccounts', uid);
        const baseFields: Record<string, unknown> = {
          fullName: clampStr(account.fullName, 120, 'Manager'),
          phone: clampStr(account.phone, 32, '00000'),
          branch: clampStr(account.branch, 140, 'M2 Grand'),
          status: ['active', 'suspended', 'revoked'].includes(account.status) ? account.status : 'active',
          passwordHash: clampStr(account.passwordHash, 128),
          passwordSalt: clampStr(account.passwordSalt, 128),
          passwordAlgo: 'PBKDF2-SHA256',
          passwordIterations: Math.max(100000, Math.min(600000, account.passwordIterations || 120000)),
          mustChangePassword: Boolean(account.mustChangePassword),
          failedLoginAttempts: Math.max(0, Math.min(50, Number(account.failedLoginAttempts) || 0)),
          updatedAt: serverTimestamp(),
        };
        if (account.email) baseFields.email = clampStr(account.email, 180);
        if (account.notes) baseFields.notes = clampStr(account.notes, 400);

        if (isNew) {
          await setDoc(ref, {
            ...baseFields,
            uid,
            role: 'manager',
            createdBy: clampStr(account.createdBy, 120, 'Super Admin'),
            createdAt: serverTimestamp(),
          });
        } else {
          const snap = await getDoc(ref);
          if (snap.exists()) {
            await updateDoc(ref, baseFields);
          } else {
            await setDoc(ref, {
              ...baseFields,
              uid,
              role: 'manager',
              createdBy: clampStr(account.createdBy, 120, 'Super Admin'),
              createdAt: serverTimestamp(),
            });
          }
        }
        return true;
      } catch (error) {
        console.warn('Cloud manager sync skipped:', path, error);
        return false;
      }
    },
    [firebaseUser, isCloudAdmin]
  );

  const syncReceptionAccountToCloud = useCallback(
    async (account: ReceptionAccount, isNew = false): Promise<boolean> => {
      if (!firebaseUser || !isCloudAdmin) return false;
      const uid = account.uid.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_').slice(0, 64);
      if (!/^M2-REC-[A-Z0-9_-]+$/.test(uid)) return false;
      const path = `receptionAccounts/${uid}`;
      try {
        const ref = doc(db, 'receptionAccounts', uid);
        const baseFields: Record<string, unknown> = {
          fullName: clampStr(account.fullName, 120, 'Reception Staff'),
          phone: clampStr(account.phone, 32, '00000'),
          branch: clampStr(account.branch, 140, 'M2 Grand'),
          status: ['active', 'suspended', 'revoked'].includes(account.status) ? account.status : 'active',
          passwordHash: clampStr(account.passwordHash, 128),
          passwordSalt: clampStr(account.passwordSalt, 128),
          passwordAlgo: 'PBKDF2-SHA256',
          passwordIterations: Math.max(100000, Math.min(600000, account.passwordIterations || 120000)),
          mustChangePassword: Boolean(account.mustChangePassword),
          failedLoginAttempts: Math.max(0, Math.min(50, Number(account.failedLoginAttempts) || 0)),
          updatedAt: serverTimestamp(),
        };
        if (account.email) baseFields.email = clampStr(account.email, 180);
        if (account.notes) baseFields.notes = clampStr(account.notes, 400);
        if (account.staffMemberId) baseFields.staffMemberId = clampStr(account.staffMemberId, 128);
        if (account.createdByManagerUid) baseFields.createdByManagerUid = clampStr(account.createdByManagerUid, 64);

        if (isNew) {
          await setDoc(ref, {
            ...baseFields,
            uid,
            role: 'reception',
            createdBy: clampStr(account.createdBy, 120, 'Manager'),
            createdAt: serverTimestamp(),
          });
        } else {
          const snap = await getDoc(ref);
          if (snap.exists()) {
            await updateDoc(ref, baseFields);
          } else {
            await setDoc(ref, {
              ...baseFields,
              uid,
              role: 'reception',
              createdBy: clampStr(account.createdBy, 120, 'Manager'),
              createdAt: serverTimestamp(),
            });
          }
        }
        return true;
      } catch (error) {
        console.warn('Cloud reception account sync skipped:', path, error);
        return false;
      }
    },
    [firebaseUser, isCloudAdmin]
  );

  const canWriteHotelTenant = useCallback(
    (hotelId: string) =>
      Boolean(
        firebaseUser?.emailVerified &&
          (isCloudAdmin ||
            (userProfile?.hotelId === hotelId &&
              (userProfile.role === 'manager' || userProfile.role === 'reception')))
      ),
    [firebaseUser, isCloudAdmin, userProfile]
  );

  const syncHotelWorkspaceToCloud = useCallback(
    async (branch: HotelBranch, baseUpdatedAt?: number): Promise<boolean> => {
      if (!firebaseUser?.emailVerified || !isCloudAdmin) return false;
      const hotelId = sanitizeId(getHotelId(branch.name, [branch]));
      const path = `hotels/${hotelId}`;
      try {
        const ref = doc(db, 'hotels', hotelId);
        const snap = await getDoc(ref);
        const status = ['active', 'inactive', 'maintenance'].includes(branch.status)
          ? branch.status
          : 'active';
        if (snap.exists()) {
          // Server-authoritative conflict resolution: do not overwrite strictly newer server doc
          if (baseUpdatedAt) {
            const serverMs = toServerMillis(snap.data()?.updatedAt);
            if (serverMs > baseUpdatedAt + CLOCK_SKEW_TOLERANCE_MS) {
              return true;
            }
          }
          await updateDoc(ref, {
            name: clampStr(branch.name, 140, 'Hotel Branch'),
            city: clampStr(branch.city, 80, 'Lagos'),
            status,
            totalRooms: Math.max(0, Math.min(10000, Number(branch.totalRooms) || 0)),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            hotelId,
            name: clampStr(branch.name, 140, 'Hotel Branch'),
            city: clampStr(branch.city, 80, 'Lagos'),
            status,
            totalRooms: Math.max(0, Math.min(10000, Number(branch.totalRooms) || 0)),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return true;
      } catch (error) {
        if (isTransientNetworkError(error)) return false;
        if (isAuthError(error)) throw new Error('permission-denied');
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [firebaseUser, isCloudAdmin]
  );

  const deleteHotelFromCloud = useCallback(
    async ({
      branch,
      managerUids = [],
      receptionUids = [],
    }: {
      branch: HotelBranch;
      managerUids?: string[];
      receptionUids?: string[];
    }): Promise<boolean> => {
      if (!firebaseUser?.emailVerified || !isCloudAdmin) return false;
      const hotelId = sanitizeId(getHotelId(branch.name, [branch]));
      const path = `hotels/${hotelId}`;
      try {
        // 1. Delete subcollection docs FIRST (rules check hotelExists(hotelId))
        const subcollections = ['rooms', 'services', 'schedules', 'records'];
        for (const sub of subcollections) {
          try {
            const q = query(
              collection(db, 'hotels', hotelId, sub),
              where('hotelId', '==', hotelId)
            );
            const snap = await getDocs(q);
            for (const d of snap.docs) {
              await deleteDoc(d.ref);
            }
          } catch {
            // Continue deleting remaining collections/docs
          }
        }

        // 2. Delete parent hotel workspace doc and matching legacy branch doc
        await deleteDoc(doc(db, 'hotels', hotelId));
        try {
          await deleteDoc(doc(db, 'branches', sanitizeId(branch.id)));
        } catch {
          // Legacy branch doc may not exist
        }
        try {
          await deleteDoc(doc(db, 'branches', hotelId));
        } catch {
          // Legacy branch doc may not exist
        }

        // 3. Delete linked manager & reception credential docs from Firestore
        for (const mUid of managerUids) {
          try {
            await deleteDoc(doc(db, 'managerAccounts', sanitizeId(mUid)));
          } catch {
            // Ignore if doc does not exist
          }
        }
        for (const rUid of receptionUids) {
          try {
            await deleteDoc(doc(db, 'receptionAccounts', sanitizeId(rUid)));
          } catch {
            // Ignore if doc does not exist
          }
        }

        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
        return false;
      }
    },
    [firebaseUser, isCloudAdmin]
  );

  const syncHotelRoomToCloud = useCallback(
    async (branchName: string, room: Room, branches: HotelBranch[] = [], baseUpdatedAt?: number): Promise<boolean> => {
      const hotelId = sanitizeId(getHotelId(branchName, branches));
      if (!canWriteHotelTenant(hotelId)) return false;
      const roomId = sanitizeId(room.id);
      const path = `hotels/${hotelId}/rooms/${roomId}`;
      try {
        const ref = doc(db, 'hotels', hotelId, 'rooms', roomId);
        if (baseUpdatedAt) {
          const existing = await getDoc(ref);
          if (existing.exists()) {
            const serverMs = toServerMillis(existing.data()?.updatedAt);
            if (serverMs > baseUpdatedAt + CLOCK_SKEW_TOLERANCE_MS) {
              return true;
            }
          }
        }
        const status = ['available', 'occupied', 'reserved', 'cleaning', 'maintenance'].includes(room.status)
          ? room.status
          : 'available';
        const payload: Record<string, unknown> = {
          hotelId,
          number: clampStr(room.number, 24, '101'),
          type: clampStr(room.type, 100, 'Room'),
          category: clampStr(room.category, 60, 'Standard Room'),
          branch: clampStr(branchName, 140, 'Hotel Branch'),
          floor: Math.max(-5, Math.min(200, Number(room.floor) || 1)),
          pricePerNight: Math.max(0, Math.min(100000000, Number(room.pricePerNight) || 0)),
          status,
          updatedAt: serverTimestamp(),
        };
        if (room.description) payload.description = clampStr(room.description, 600);
        if (room.coverImage && room.coverImage.startsWith('http')) {
          payload.coverImage = clampStr(room.coverImage, 500);
        }
        await setDoc(ref, payload);
        return true;
      } catch (error) {
        if (isTransientNetworkError(error)) return false;
        if (isAuthError(error)) throw new Error('permission-denied');
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [canWriteHotelTenant]
  );

  const syncHotelServiceToCloud = useCallback(
    async (branchName: string, item: RoomServiceItem, branches: HotelBranch[] = [], baseUpdatedAt?: number): Promise<boolean> => {
      const hotelId = sanitizeId(getHotelId(branchName, branches));
      if (!canWriteHotelTenant(hotelId)) return false;
      const serviceId = sanitizeId(item.id);
      const path = `hotels/${hotelId}/services/${serviceId}`;
      try {
        const ref = doc(db, 'hotels', hotelId, 'services', serviceId);
        if (baseUpdatedAt) {
          const existing = await getDoc(ref);
          if (existing.exists()) {
            const serverMs = toServerMillis(existing.data()?.updatedAt);
            if (serverMs > baseUpdatedAt + CLOCK_SKEW_TOLERANCE_MS) {
              return true;
            }
          }
        }
        const payload: Record<string, unknown> = {
          hotelId,
          branch: clampStr(branchName, 140, 'Hotel Branch'),
          title: clampStr(item.title, 140, 'Hotel Item'),
          category: item.category,
          price: Math.max(0, Math.min(100000000, Number(item.price) || 0)),
          status: 'active',
          updatedAt: serverTimestamp(),
        };
        if (item.description) payload.description = clampStr(item.description, 600);
        if (item.prepTime) payload.prepTime = clampStr(item.prepTime, 60);
        if (item.image && item.image.startsWith('http')) {
          payload.image = clampStr(item.image, 500);
        }
        await setDoc(ref, payload);
        return true;
      } catch (error) {
        if (isTransientNetworkError(error)) return false;
        if (isAuthError(error)) throw new Error('permission-denied');
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [canWriteHotelTenant]
  );

  const syncHotelScheduleToCloud = useCallback(
    async (branchName: string, schedule: HotelActivitySchedule, branches: HotelBranch[] = [], baseUpdatedAt?: number): Promise<boolean> => {
      const hotelId = sanitizeId(getHotelId(branchName, branches));
      if (!firebaseUser?.emailVerified || !canWriteHotelTenant(hotelId)) return false;
      const scheduleId = sanitizeId(schedule.id);
      const path = `hotels/${hotelId}/schedules/${scheduleId}`;
      try {
        const ref = doc(db, 'hotels', hotelId, 'schedules', scheduleId);
        const snap = await getDoc(ref);
        if (snap.exists() && baseUpdatedAt) {
          const serverMs = toServerMillis(snap.data()?.updatedAt);
          if (serverMs > baseUpdatedAt + CLOCK_SKEW_TOLERANCE_MS) {
            return true;
          }
        }
        const baseFields: Record<string, unknown> = {
          hotelId,
          branch: clampStr(branchName, 140, 'Hotel Branch'),
          title: clampStr(schedule.title, 140, 'Activity'),
          category: schedule.category,
          date: clampStr(schedule.date, 40, '2026-08-27'),
          startTime: clampStr(schedule.startTime, 20, '09:00'),
          endTime: clampStr(schedule.endTime, 20, '10:00'),
          status: schedule.status,
          updatedAt: serverTimestamp(),
        };
        if (schedule.location) baseFields.location = clampStr(schedule.location, 140);
        if (schedule.description) baseFields.description = clampStr(schedule.description, 600);
        if (snap.exists()) {
          await updateDoc(ref, baseFields);
        } else {
          await setDoc(ref, {
            ...baseFields,
            createdBy: sanitizeId(firebaseUser.uid),
            createdAt: serverTimestamp(),
          });
        }
        return true;
      } catch (error) {
        if (isTransientNetworkError(error)) return false;
        if (isAuthError(error)) throw new Error('permission-denied');
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [firebaseUser, canWriteHotelTenant]
  );

  const syncHotelRecordToCloud = useCallback(
    async (params: {
      branchName: string;
      recordId: string;
      recordType: 'booking' | 'order' | 'payment' | 'staff_log';
      title: string;
      summary?: string;
      amount?: number;
      status: 'pending' | 'active' | 'completed' | 'cancelled';
      branches?: HotelBranch[];
    }): Promise<boolean> => {
      if (!firebaseUser?.emailVerified) return false;
      const hotelId = sanitizeId(getHotelId(params.branchName, params.branches || []));
      const recordId = sanitizeId(params.recordId);
      const path = `hotels/${hotelId}/records/${recordId}`;
      try {
        const ref = doc(db, 'hotels', hotelId, 'records', recordId);
        // Duplicate prevention: acknowledge without recreating if record already exists on server
        const existing = await getDoc(ref);
        if (existing.exists()) {
          return true;
        }
        const payload: Record<string, unknown> = {
          hotelId,
          ownerId: sanitizeId(firebaseUser.uid),
          recordType: params.recordType,
          title: clampStr(params.title, 140, 'Hotel Record'),
          status: params.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (params.summary) payload.summary = clampStr(params.summary, 600);
        if (typeof params.amount === 'number' && params.amount >= 0) {
          payload.amount = Math.min(1000000000, params.amount);
        }
        await setDoc(ref, payload);
        return true;
      } catch (error) {
        if (isTransientNetworkError(error)) return false;
        if (isAuthError(error)) throw new Error('permission-denied');
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [firebaseUser]
  );

  return (
    <FirebaseContext.Provider
      value={{
        authReady,
        firebaseUser,
        userProfile,
        isCloudAdmin,
        isSyncingCloud,
        signInWithGoogle,
        signOutCloud,
        seedInitialCloudData,
        fetchCloudRooms,
        updateCloudRoomStatus,
        createCloudAuditLog,
        syncManagerAccountToCloud,
        syncReceptionAccountToCloud,
        syncHotelWorkspaceToCloud,
        deleteHotelFromCloud,
        syncHotelRoomToCloud,
        syncHotelServiceToCloud,
        syncHotelScheduleToCloud,
        syncHotelRecordToCloud,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used within a FirebaseProvider');
  }
  return ctx;
}
