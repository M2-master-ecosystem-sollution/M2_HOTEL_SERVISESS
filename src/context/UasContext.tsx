import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import {
  approvePaymentRequest,
  createUasSession,
  fetchAdminOverview,
  fetchMyPaymentRequests,
  fetchMySubscriptionSummary,
  fetchProtectedBankDetails,
  fetchUasNotifications,
  markUasNotificationRead,
  registerOrganizationSubscription,
  rejectPaymentRequest,
  renewOrganizationSubscription,
  setUasSessionToken,
  submitPaymentRequest,
  syncOrganizationsToUas,
  updateAppPlanConfig,
  UpdatePlanConfigResponse,
} from '../uas/client';
import {
  UasAdminOverviewResponse,
  UasAppId,
  UasBankDetails,
  UasCurrencyCode,
  UasNotification,
  UasPaymentRequest,
  UasRoleSummaryResponse,
} from '../uas/types';
import { getHotelId } from '../utils/hotelIsolation';
import { useApp } from './AppContext';
import { useFirebase } from './FirebaseContext';

interface UasContextValue {
  isReady: boolean;
  isLoading: boolean;
  authMode: 'firebase_verified' | 'm2_portal_scoped' | null;
  needsSuperAdminGoogleAuth: boolean;
  error: string | null;
  summary: UasRoleSummaryResponse | null;
  myRequests: UasPaymentRequest[];
  bankDetails: UasBankDetails | null;
  notifications: UasNotification[];
  unreadNotificationCount: number;
  adminOverview: UasAdminOverviewResponse | null;
  refreshSubscription: (includeBank?: boolean) => Promise<void>;
  loadBankDetails: () => Promise<UasBankDetails | null>;
  refreshAdminOverview: (filters?: { appId?: string; status?: string; search?: string }) => Promise<void>;
  submitManualPayment: (params: {
    transactionReference: string;
    paymentDate: string;
    file: File;
    notes?: string;
  }) => Promise<UasPaymentRequest>;
  markNotificationRead: (id: string) => Promise<void>;
  savePlanConfig: (
    appId: UasAppId,
    payload: {
      annualPrice: number;
      currency: UasCurrencyCode;
      bankDetails: {
        bankName: string;
        accountName: string;
        accountNumber: string;
        branchOrSwift?: string;
        paymentInstructions?: string;
      };
      supportContactName?: string;
      supportContactEmail?: string;
      supportContactPhone?: string;
    }
  ) => Promise<UpdatePlanConfigResponse>;
  registerOrg: (payload: { appId: UasAppId; orgId: string; orgName: string }) => Promise<void>;
  approvePayment: (requestId: string, paymentVerified: boolean, note?: string) => Promise<void>;
  rejectPayment: (requestId: string, reason: string) => Promise<void>;
  renewOrgSubscription: (appId: UasAppId, orgId: string, note?: string) => Promise<void>;
}

const UasContext = createContext<UasContextValue | null>(null);

export const UasProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    isLoggedIn,
    activePortal,
    authenticatedManager,
    authenticatedReception,
    selectedBranch,
    branches,
    currentUser,
  } = useApp();
  const { firebaseUser, isCloudAdmin } = useFirebase();

  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authMode, setAuthMode] = useState<'firebase_verified' | 'm2_portal_scoped' | null>(null);
  const [needsSuperAdminGoogleAuth, setNeedsSuperAdminGoogleAuth] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<UasRoleSummaryResponse | null>(null);
  const [myRequests, setMyRequests] = useState<UasPaymentRequest[]>([]);
  const [bankDetails, setBankDetails] = useState<UasBankDetails | null>(null);
  const [notifications, setNotifications] = useState<UasNotification[]>([]);
  const [adminOverview, setAdminOverview] = useState<UasAdminOverviewResponse | null>(null);

  const sessionKeyRef = useRef<string | null>(null);

  const resolveActiveBranch = useCallback(() => {
    const branchName =
      activePortal === 'manager' && authenticatedManager?.branch
        ? authenticatedManager.branch
        : activePortal === 'reception' && authenticatedReception?.branch
          ? authenticatedReception.branch
          : selectedBranch !== 'All Branches'
            ? selectedBranch
            : branches[0]?.name || 'M2 Grand Victoria (Lagos Island)';

    const matched = branches.find((b) => b.name === branchName);
    const orgId = matched?.id || getHotelId(branchName, branches);
    return { orgId, orgName: branchName };
  }, [activePortal, authenticatedManager, authenticatedReception, selectedBranch, branches]);

  const refreshSubscription = useCallback(async (includeBank = true) => {
    if (!isLoggedIn || activePortal === 'super_admin') return;
    try {
      const shouldIncludeBank = includeBank && activePortal === 'manager';
      const data = await fetchMySubscriptionSummary(shouldIncludeBank);
      setSummary(data);
      if (data.bankDetails) {
        setBankDetails(data.bankDetails);
      }
      if (activePortal === 'manager') {
        const [reqRes, notifRes] = await Promise.all([
          fetchMyPaymentRequests(),
          fetchUasNotifications(),
        ]);
        setMyRequests(reqRes.requests);
        setNotifications(notifRes.notifications);
      } else {
        setMyRequests([]);
        setNotifications([]);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load subscription status.');
    }
  }, [isLoggedIn, activePortal]);

  const loadBankDetails = useCallback(async (): Promise<UasBankDetails | null> => {
    if (!isLoggedIn || (activePortal !== 'manager' && activePortal !== 'super_admin')) {
      return null;
    }
    try {
      const { orgId } = resolveActiveBranch();
      const res = await fetchProtectedBankDetails(
        'm2_hotels',
        activePortal === 'manager' ? orgId : undefined
      );
      setBankDetails(res.bankDetails);
      return res.bankDetails;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load bank details.');
      return null;
    }
  }, [isLoggedIn, activePortal, resolveActiveBranch]);

  const refreshAdminOverview = useCallback(
    async (filters?: { appId?: string; status?: string; search?: string }) => {
      if (!isLoggedIn || activePortal !== 'super_admin') return;
      try {
        const data = await fetchAdminOverview(filters);
        setAdminOverview(data);
        setNotifications(data.notifications);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load subscription overview.');
      }
    },
    [isLoggedIn, activePortal]
  );

  // Establish scoped bearer session automatically on login / portal / branch switch
  useEffect(() => {
    if (!isLoggedIn) {
      setUasSessionToken(null);
      sessionKeyRef.current = null;
      setAuthMode(null);
      setNeedsSuperAdminGoogleAuth(false);
      setSummary(null);
      setMyRequests([]);
      setBankDetails(null);
      setNotifications([]);
      setAdminOverview(null);
      setError(null);
      setIsReady(false);
      return;
    }

    const { orgId, orgName } = resolveActiveBranch();
    const actorId =
      activePortal === 'super_admin'
        ? firebaseUser?.uid || 'unverified'
        : activePortal === 'manager'
          ? authenticatedManager?.uid || currentUser.id
          : activePortal === 'reception'
            ? authenticatedReception?.uid || currentUser.id
            : currentUser.id;

    const nextKey = `${activePortal}:${orgId}:${actorId}:${isCloudAdmin ? 'cloud' : 'local'}`;
    if (sessionKeyRef.current === nextKey) return;

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    (async () => {
      try {
        if (activePortal === 'super_admin') {
          if (!firebaseUser || !isCloudAdmin) {
            if (!cancelled) {
              setUasSessionToken(null);
              setAuthMode(null);
              setNeedsSuperAdminGoogleAuth(true);
              setAdminOverview(null);
              setIsReady(true);
              setIsLoading(false);
            }
            return;
          }

          const idToken = await firebaseUser.getIdToken();
          const sess = await createUasSession({
            portal: 'super_admin',
            appId: 'm2_hotels',
            firebaseIdToken: idToken,
          });
          if (cancelled) return;
          sessionKeyRef.current = nextKey;
          setAuthMode(sess.authMode);
          setNeedsSuperAdminGoogleAuth(false);
          if (branches.length > 0) {
            try {
              await syncOrganizationsToUas(
                'm2_hotels',
                branches.map((b) => ({ orgId: b.id, orgName: b.name }))
              );
            } catch {
              // Non-blocking sync
            }
          }
          const overview = await fetchAdminOverview();
          if (cancelled) return;
          setAdminOverview(overview);
          setNotifications(overview.notifications);
          setSummary(null);
          setBankDetails(null);
        } else {
          const sess = await createUasSession({
            portal: activePortal,
            appId: 'm2_hotels',
            orgId,
            orgName,
            actorId,
            actorName:
              activePortal === 'manager'
                ? authenticatedManager?.fullName || currentUser.name
                : activePortal === 'reception'
                  ? authenticatedReception?.fullName || currentUser.name
                  : currentUser.name,
          });
          if (cancelled) return;
          sessionKeyRef.current = nextKey;
          setAuthMode(sess.authMode);
          setNeedsSuperAdminGoogleAuth(false);

          const isManagerPortal = activePortal === 'manager';
          const data = await fetchMySubscriptionSummary(isManagerPortal);
          if (cancelled) return;
          setSummary(data);
          setBankDetails(data.bankDetails || null);

          if (isManagerPortal) {
            const [reqRes, notifRes] = await Promise.all([
              fetchMyPaymentRequests(),
              fetchUasNotifications(),
            ]);
            if (cancelled) return;
            setMyRequests(reqRes.requests);
            setNotifications(notifRes.notifications);
          } else {
            setMyRequests([]);
            setNotifications([]);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Subscription service unavailable.');
        }
      } finally {
        if (!cancelled) {
          setIsReady(true);
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    isLoggedIn,
    activePortal,
    firebaseUser,
    isCloudAdmin,
    authenticatedManager,
    authenticatedReception,
    currentUser,
    resolveActiveBranch,
    branches,
  ]);

  // Keep hotel managers synced in real time when Super Admin pushes updated pricing & bank details
  useEffect(() => {
    if (!isLoggedIn || activePortal !== 'manager' || !isReady) return;
    const handleFocus = () => {
      refreshSubscription(true);
    };
    window.addEventListener('focus', handleFocus);
    const timer = window.setInterval(() => {
      refreshSubscription(true);
    }, 25000);
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.clearInterval(timer);
    };
  }, [isLoggedIn, activePortal, isReady, refreshSubscription]);

  // Auto-sync newly registered hotel branches when Super Admin adds/removes hotels
  const branchesKey = branches.map((b) => `${b.id}:${b.name}`).join('|');
  useEffect(() => {
    if (!isLoggedIn || activePortal !== 'super_admin' || !isReady || needsSuperAdminGoogleAuth || branches.length === 0) {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await syncOrganizationsToUas(
          'm2_hotels',
          branches.map((b) => ({ orgId: b.id, orgName: b.name }))
        );
        if (!cancelled && res.syncedCount > 0) {
          await refreshAdminOverview();
        }
      } catch {
        // Non-blocking background sync
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, activePortal, isReady, needsSuperAdminGoogleAuth, branchesKey, branches, refreshAdminOverview]);

  const submitManualPayment = useCallback(
    async (params: {
      transactionReference: string;
      paymentDate: string;
      file: File;
      notes?: string;
    }) => {
      const res = await submitPaymentRequest(params);
      await refreshSubscription(true);
      return res.paymentRequest;
    },
    [refreshSubscription]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      await markUasNotificationRead(id);
      const actorKey =
        activePortal === 'super_admin'
          ? firebaseUser?.uid || 'super_admin'
          : authenticatedManager?.uid || currentUser.id;
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id && !n.readBy.includes(actorKey)
            ? { ...n, readBy: [...n.readBy, actorKey] }
            : n
        )
      );
    },
    [activePortal, firebaseUser, authenticatedManager, currentUser]
  );

  const savePlanConfig = useCallback<UasContextValue['savePlanConfig']>(
    async (appId, payload) => {
      const knownOrgs =
        appId === 'm2_hotels'
          ? branches.map((b) => ({ orgId: b.id, orgName: b.name }))
          : undefined;

      let result: UpdatePlanConfigResponse;
      try {
        result = await updateAppPlanConfig(appId, { ...payload, knownOrgs });
      } catch (err) {
        const status = (err as { status?: number })?.status;
        if (status === 401 && firebaseUser && isCloudAdmin) {
          const freshIdToken = await firebaseUser.getIdToken(true);
          await createUasSession({
            portal: 'super_admin',
            appId: 'm2_hotels',
            firebaseIdToken: freshIdToken,
          });
          result = await updateAppPlanConfig(appId, { ...payload, knownOrgs });
        } else {
          throw err;
        }
      }

      // Cloud durability backup to Firestore uasConfigs/{appId} when Firebase admin is active
      if (firebaseUser?.emailVerified && isCloudAdmin && result.config) {
        try {
          const c = result.config;
          await setDoc(doc(db, 'uasConfigs', appId), {
            appId: c.appId,
            appName: c.appName,
            planName: 'Annual Subscription',
            durationMonths: 12,
            unlimitedUsers: true,
            annualPrice: c.annualPrice,
            currency: c.currency,
            bankName: c.bankDetails.bankName,
            accountName: c.bankDetails.accountName,
            accountNumber: c.bankDetails.accountNumber,
            branchOrSwift: c.bankDetails.branchOrSwift || '',
            paymentInstructions: c.bankDetails.paymentInstructions || '',
            supportContactName: c.supportContactName || 'M2 Super Admin Desk',
            supportContactEmail: c.supportContactEmail || 'm2premium.bus@gmail.com',
            supportContactPhone: c.supportContactPhone || '+234 800 000 0000',
            updatedAt: serverTimestamp(),
            updatedBy: firebaseUser.uid.slice(0, 128),
          });
        } catch (cloudErr) {
          console.warn('Cloud UAS config backup skipped:', cloudErr);
        }
      }

      await refreshAdminOverview();
      return result;
    },
    [branches, firebaseUser, isCloudAdmin, refreshAdminOverview]
  );

  const registerOrg = useCallback<UasContextValue['registerOrg']>(
    async (payload) => {
      await registerOrganizationSubscription(payload);
      await refreshAdminOverview();
    },
    [refreshAdminOverview]
  );

  const approvePayment = useCallback<UasContextValue['approvePayment']>(
    async (requestId, paymentVerified, note) => {
      const idempotencyKey = `approve:${requestId}:${Date.now()}`;
      await approvePaymentRequest(requestId, { paymentVerified, note, idempotencyKey });
      await refreshAdminOverview();
    },
    [refreshAdminOverview]
  );

  const rejectPayment = useCallback<UasContextValue['rejectPayment']>(
    async (requestId, reason) => {
      await rejectPaymentRequest(requestId, { reason });
      await refreshAdminOverview();
    },
    [refreshAdminOverview]
  );

  const renewOrgSubscription = useCallback<UasContextValue['renewOrgSubscription']>(
    async (appId, orgId, note) => {
      const idempotencyKey = `renew:${appId}:${orgId}:${Date.now()}`;
      await renewOrganizationSubscription(appId, orgId, { idempotencyKey, note });
      await refreshAdminOverview();
    },
    [refreshAdminOverview]
  );

  const currentActorId =
    activePortal === 'super_admin'
      ? firebaseUser?.uid || 'super_admin'
      : authenticatedManager?.uid || currentUser.id;

  const unreadNotificationCount = notifications.filter(
    (n) => !n.readBy.includes(currentActorId)
  ).length;

  return (
    <UasContext.Provider
      value={{
        isReady,
        isLoading,
        authMode,
        needsSuperAdminGoogleAuth,
        error,
        summary,
        myRequests,
        bankDetails,
        notifications,
        unreadNotificationCount,
        adminOverview,
        refreshSubscription,
        loadBankDetails,
        refreshAdminOverview,
        submitManualPayment,
        markNotificationRead,
        savePlanConfig,
        registerOrg,
        approvePayment,
        rejectPayment,
        renewOrgSubscription,
      }}
    >
      {children}
    </UasContext.Provider>
  );
};

export function useUas(): UasContextValue {
  const ctx = useContext(UasContext);
  if (!ctx) {
    throw new Error('useUas must be used inside a UasProvider');
  }
  return ctx;
}
