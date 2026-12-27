import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { FirebaseProvider } from './context/FirebaseContext';
import { UasProvider } from './context/UasContext';
import { LanguageProvider } from './context/LanguageContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { LoadingFallback } from './components/common/LoadingFallback';
import { UniversalSplashScreen } from './components/common/UniversalSplashScreen';
import { ACTIVE_M2_APP_KEY, M2_APPS_SPLASH_CONFIG } from './config/m2AppsSplashConfig';
import { LoginScreen } from './components/LoginScreen';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { MobileBottomNav } from './components/common/MobileBottomNav';
import { FooterNavigation } from './components/common/FooterNavigation';
import { ModuleGuardBanner } from './components/common/ModuleGuardBanner';

const SyncModal = lazy(() =>
  import('./components/common/SyncModal').then((m) => ({ default: m.SyncModal }))
);
const ExportShareModal = lazy(() =>
  import('./components/common/ExportShareModal').then((m) => ({ default: m.ExportShareModal }))
);
const QRScannerModal = lazy(() =>
  import('./components/common/QRScannerModal').then((m) => ({ default: m.QRScannerModal }))
);
const CommandPalette = lazy(() =>
  import('./components/common/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
const GuestCartModal = lazy(() =>
  import('./components/guest/GuestCartModal').then((m) => ({ default: m.GuestCartModal }))
);
const GuestDashboard = lazy(() =>
  import('./components/guest/GuestDashboard').then((m) => ({ default: m.GuestDashboard }))
);
const ReceptionDashboard = lazy(() =>
  import('./components/reception/ReceptionDashboard').then((m) => ({ default: m.ReceptionDashboard }))
);
const ManagerDashboard = lazy(() =>
  import('./components/manager/ManagerDashboard').then((m) => ({ default: m.ManagerDashboard }))
);
const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
import {
  FooterNavConfigItem,
  getActiveFooterItemId,
  isValidTabForPortal,
  resolveFooterRoute
} from './config/footerNavigation';
import { FooterNavItemId } from './types';
import {
  buildAppHash,
  clearBackOverlayStack,
  consumeBackNavigationEvent,
  isM2HistoryState,
  parseAppHash,
  useBackHandler
} from './hooks/useBackNavigation';

const ACTIVE_TAB_STORAGE_KEY = 'm2_active_tab';

const MainLayout: React.FC = () => {
  const {
    isLoggedIn,
    currentRole,
    activePortal,
    pendingDestination,
    setPendingDestination,
    setPendingServiceFilter,
    showSyncModal,
    setShowSyncModal,
    showExportModal,
    setShowExportModal,
    showQRScanner,
    setShowQRScanner,
    isCartOpen,
    setIsCartOpen,
    getLiveModuleForTab
  } = useApp();
  const { showToast } = useToast();

  const defaultTabForPortal = activePortal === 'user' ? 'home' : 'dashboard';

  // Restore last active tab from URL hash first, then sessionStorage, if valid for this portal
  const [activeTab, setActiveTabState] = useState<string>(() => {
    try {
      if (typeof window !== 'undefined') {
        const parsed = parseAppHash(window.location.hash);
        if (parsed && parsed.portal === activePortal && isValidTabForPortal(parsed.tab, activePortal)) {
          return parsed.tab;
        }
      }
      const saved = sessionStorage.getItem(ACTIVE_TAB_STORAGE_KEY);
      if (saved && isValidTabForPortal(saved, activePortal)) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return defaultTabForPortal;
  });

  const [lastFooterItemId, setLastFooterItemId] = useState<FooterNavItemId | null>(null);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [hasEnteredPortal, setHasEnteredPortal] = useState<boolean>(false);

  const [splashKey, setSplashKey] = useState(0);

  const handleEnterPortal = useCallback(() => {
    setHasEnteredPortal(true);
  }, []);

  const handleShowSplash = useCallback(() => {
    setSplashKey(prev => prev + 1);
    setHasEnteredPortal(false);
  }, []);

  const historyInitializedForSessionRef = useRef<string | null>(null);
  const prevLoggedInRef = useRef<boolean>(isLoggedIn);
  const scrollPositionsRef = useRef<Record<string, number>>({});
  const rootExitArmedAtRef = useRef<number>(0);

  // Register global modals, drawers, and overlays with phone hardware Back button
  useBackHandler(isLoggedIn && isMobileMenuOpen, () => setIsMobileMenuOpen(false), 'mobile-menu');
  useBackHandler(isLoggedIn && isCommandOpen, () => setIsCommandOpen(false), 'command-palette');
  useBackHandler(isLoggedIn && showSyncModal, () => setShowSyncModal(false), 'sync-modal');
  useBackHandler(isLoggedIn && showExportModal, () => setShowExportModal(false), 'export-modal');
  useBackHandler(isLoggedIn && showQRScanner, () => setShowQRScanner(false), 'qr-scanner');
  useBackHandler(isLoggedIn && isCartOpen, () => setIsCartOpen(false), 'guest-cart');

  // Route guard preventing navigation to nonexistent tabs + push browser/phone history entry
  const setActiveTab = useCallback(
    (tab: string, options?: { replace?: boolean; fromPopstate?: boolean }) => {
      if (!isValidTabForPortal(tab, activePortal)) {
        showToast('That module is not available for this portal.', 'error');
        return;
      }

      const prevTab = activeTab;
      if (!options?.fromPopstate && typeof window !== 'undefined') {
        scrollPositionsRef.current[`${activePortal}:${prevTab}`] = window.scrollY;
      }

      setActiveTabState(tab);
      try {
        sessionStorage.setItem(ACTIVE_TAB_STORAGE_KEY, tab);
      } catch {
        // ignore storage errors
      }

      if (typeof window !== 'undefined' && !options?.fromPopstate && tab !== prevTab) {
        const nextState = { __m2: true as const, view: 'app' as const, portal: activePortal, tab };
        const nextHash = buildAppHash(activePortal, tab);
        try {
          if (options?.replace) {
            window.history.replaceState(nextState, '', nextHash);
          } else {
            window.history.pushState(nextState, '', nextHash);
          }
        } catch {
          // ignore sandboxed history errors
        }
      }

      if (typeof window !== 'undefined') {
        if (options?.fromPopstate) {
          const savedY = scrollPositionsRef.current[`${activePortal}:${tab}`] ?? 0;
          requestAnimationFrame(() => window.scrollTo({ top: savedY, behavior: 'auto' }));
        } else {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }
    },
    [activePortal, activeTab, showToast]
  );

  // Sync login/logout transitions with History API so phone Back works cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const wasLoggedIn = prevLoggedInRef.current;
    prevLoggedInRef.current = isLoggedIn;

    if (!isLoggedIn) {
      clearBackOverlayStack();
      historyInitializedForSessionRef.current = null;
      rootExitArmedAtRef.current = 0;
      if (wasLoggedIn) {
        setIsMobileMenuOpen(false);
        setIsCommandOpen(false);
      }
      try {
        window.history.replaceState({ __m2: true, view: 'login' }, '', '#/login');
      } catch {
        // ignore sandboxed history errors
      }
      return;
    }

    const sessionKey = `${activePortal}`;
    if (historyInitializedForSessionRef.current !== sessionKey) {
      historyInitializedForSessionRef.current = sessionKey;
      clearBackOverlayStack();
      rootExitArmedAtRef.current = 0;

      const resolvedTab = isValidTabForPortal(activeTab, activePortal)
        ? activeTab
        : defaultTabForPortal;

      try {
        // Plant a root guard entry right beneath the portal root tab
        // so first Back press at home shows an exit toast instead of abruptly leaving.
        window.history.replaceState(
          { __m2: true, view: 'app', portal: activePortal, tab: defaultTabForPortal, __m2RootGuard: true },
          '',
          buildAppHash(activePortal, defaultTabForPortal)
        );
        window.history.pushState(
          { __m2: true, view: 'app', portal: activePortal, tab: defaultTabForPortal },
          '',
          buildAppHash(activePortal, defaultTabForPortal)
        );
        if (resolvedTab !== defaultTabForPortal) {
          window.history.pushState(
            { __m2: true, view: 'app', portal: activePortal, tab: resolvedTab },
            '',
            buildAppHash(activePortal, resolvedTab)
          );
        }
      } catch {
        // ignore sandboxed history errors
      }
    }
  }, [isLoggedIn, activePortal, activeTab, defaultTabForPortal]);

  // Central popstate handler for phone hardware Back button & iOS/Android edge swipe
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = (event: PopStateEvent) => {
      // 1) First priority: close topmost open modal/drawer/overlay or consume synthetic self-pop
      if (consumeBackNavigationEvent()) {
        return;
      }

      if (!isLoggedIn) {
        return;
      }

      const state = event.state;

      // 2) If user hit the root guard behind the home/dashboard tab
      if (isM2HistoryState(state) && state.__m2RootGuard) {
        const now = Date.now();
        if (now - rootExitArmedAtRef.current <= 2200) {
          // Second Back press within 2.2s exits gracefully
          rootExitArmedAtRef.current = 0;
          try {
            window.history.back();
          } catch {
            // ignore
          }
          return;
        }
        rootExitArmedAtRef.current = now;
        try {
          window.history.pushState(
            { __m2: true, view: 'app', portal: activePortal, tab: defaultTabForPortal },
            '',
            buildAppHash(activePortal, defaultTabForPortal)
          );
        } catch {
          // ignore
        }
        if (activeTab !== defaultTabForPortal) {
          setActiveTab(defaultTabForPortal, { fromPopstate: true });
        }
        showToast('Press Back again to exit.', 'info');
        return;
      }

      // 3) Navigate back to the stored app tab inside the active portal
      if (
        isM2HistoryState(state) &&
        state.view === 'app' &&
        state.portal === activePortal &&
        state.tab &&
        isValidTabForPortal(state.tab, activePortal)
      ) {
        rootExitArmedAtRef.current = 0;
        setActiveTab(state.tab, { fromPopstate: true });
        return;
      }

      // 4) Fallback: parse URL hash (#/portal/tab)
      const parsed = parseAppHash(window.location.hash);
      if (parsed && parsed.portal === activePortal && isValidTabForPortal(parsed.tab, activePortal)) {
        rootExitArmedAtRef.current = 0;
        setActiveTab(parsed.tab, { fromPopstate: true });
        return;
      }

      // 5) Prevent logged-in user from slipping back to LoginScreen via Back button
      if (activeTab !== defaultTabForPortal) {
        setActiveTab(defaultTabForPortal, { fromPopstate: true });
        try {
          window.history.pushState(
            { __m2: true, view: 'app', portal: activePortal, tab: defaultTabForPortal },
            '',
            buildAppHash(activePortal, defaultTabForPortal)
          );
        } catch {
          // ignore
        }
      } else {
        try {
          window.history.pushState(
            { __m2: true, view: 'app', portal: activePortal, tab: defaultTabForPortal },
            '',
            buildAppHash(activePortal, defaultTabForPortal)
          );
        } catch {
          // ignore
        }
        showToast('Press Back again to exit.', 'info');
        rootExitArmedAtRef.current = Date.now();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isLoggedIn, activePortal, activeTab, defaultTabForPortal, setActiveTab, showToast]);

  // Ensure activeTab remains valid when switching portals (preserving valid refresh state)
  useEffect(() => {
    if (!isValidTabForPortal(activeTab, activePortal)) {
      setActiveTabState(defaultTabForPortal);
      try {
        sessionStorage.setItem(ACTIVE_TAB_STORAGE_KEY, defaultTabForPortal);
      } catch {
        // ignore
      }
    }
    setIsMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activePortal, defaultTabForPortal, activeTab]);

  // Post-authentication redirect: send user straight to requested footer destination
  useEffect(() => {
    if (!isLoggedIn || !pendingDestination) return;

    const resolution = resolveFooterRoute(pendingDestination.itemId, activePortal);
    if (resolution.allowed && resolution.tab) {
      if (resolution.serviceFilter || pendingDestination.serviceFilter) {
        setPendingServiceFilter(pendingDestination.serviceFilter || resolution.serviceFilter || null);
      }
      setLastFooterItemId(pendingDestination.itemId);
      setActiveTab(resolution.tab);
      showToast(`Opened ${pendingDestination.label}.`, 'success');
    } else if (resolution.reason === 'forbidden') {
      showToast(
        `${pendingDestination.label} is restricted to ${pendingDestination.requiredPortals
          .map(p => p.replace('_', ' '))
          .join(', ')} portals.`,
        'error'
      );
    }
    setPendingDestination(null);
  }, [isLoggedIn, activePortal, pendingDestination, setPendingDestination, setPendingServiceFilter, showToast]);

  // Handle functional footer click inside authenticated app shell
  const handleAuthenticatedFooterSelect = (item: FooterNavConfigItem) => {
    const resolution = resolveFooterRoute(item.id, activePortal);
    if (!resolution.allowed || !resolution.tab) {
      if (resolution.reason === 'forbidden') {
        showToast(
          `${item.label} is restricted to ${item.allowedPortals
            .map(p => p.replace('_', ' '))
            .join(', ')} portals.`,
          'error'
        );
      } else {
        showToast(`${item.label} module is currently unavailable.`, 'error');
      }
      return;
    }

    if (resolution.serviceFilter) {
      setPendingServiceFilter(resolution.serviceFilter);
    }
    setLastFooterItemId(item.id);
    setActiveTab(resolution.tab);
  };

  // Global Ctrl+K / Cmd+K Quick Search Shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!isLoggedIn) {
    if (!hasEnteredPortal) {
      return (
        <UniversalSplashScreen
          key={splashKey}
          config={M2_APPS_SPLASH_CONFIG[ACTIVE_M2_APP_KEY]}
          onEnterPortal={handleEnterPortal}
        />
      );
    }
    return <LoginScreen onShowSplash={handleShowSplash} />;
  }

  const activeFooterItemId = getActiveFooterItemId(activeTab, activePortal, lastFooterItemId);

  return (
    <div
      data-m2-shell="true"
      className="min-h-[100dvh] w-full max-w-full bg-[#f8f5f0] dark:bg-[#181f19] text-[#3d3d3d] dark:text-[#ede8e0] flex flex-col font-sans transition-colors duration-300 overflow-x-clip"
    >
      {/* Top Permanent Role-Colored Header */}
      <Header
        currentTabTitle={activeTab.replace(/_/g, ' ')}
        onOpenSearch={() => setIsCommandOpen(true)}
        onToggleMobileMenu={() => setIsMobileMenuOpen(prev => !prev)}
      />

      {/* Main Workspace Body — Natural Document Scroll for all 4 roles */}
      <div className="flex-1 flex items-stretch min-w-0 w-full relative">
        {/* Desktop / Tablet Sticky Sidebar */}
        <div
          className="hidden md:flex flex-shrink-0 self-start sticky z-20"
          style={{
            top: 'var(--m2-header-h, 54px)',
            height: 'calc(100dvh - var(--m2-header-h, 54px))'
          }}
        >
          <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        </div>

        {/* Mobile Slide-Over Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="relative z-10 h-full w-72 max-w-[82vw] shadow-2xl overflow-y-auto overscroll-y-contain">
              <Sidebar
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                isMobileOpen={isMobileMenuOpen}
                setIsMobileOpen={setIsMobileMenuOpen}
              />
            </div>
          </div>
        )}

        {/* Dynamic Main Workspace Content (Expands naturally so touch/wheel/iframe scroll never traps) */}
        <main
          data-m2-main="true"
          className="flex-1 w-full min-w-0 p-3 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:p-5 md:pb-10 lg:p-7 transition-colors duration-300"
        >
          <div className="w-full min-w-0 max-w-7xl mx-auto space-y-5 sm:space-y-6">
            {(() => {
              const activeMod =
                currentRole !== 'admin' && activeTab !== 'dashboard' && activeTab !== 'home'
                  ? getLiveModuleForTab(activeTab)
                  : undefined;
              if (activeMod && (activeMod.status === 'frozen' || activeMod.status === 'maintenance')) {
                return (
                  <ModuleGuardBanner
                    moduleConfig={activeMod}
                    onGoHome={() => setActiveTab(defaultTabForPortal)}
                  />
                );
              }
              return (
                <Suspense fallback={<LoadingFallback label="Loading portal..." />}>
                  {currentRole === 'guest' && (
                    <GuestDashboard activeTab={activeTab} setActiveTab={setActiveTab} />
                  )}

                  {currentRole === 'reception' && (
                    <ReceptionDashboard activeTab={activeTab} setActiveTab={setActiveTab} />
                  )}

                  {currentRole === 'manager' && (
                    <ManagerDashboard activeTab={activeTab} setActiveTab={setActiveTab} />
                  )}

                  {currentRole === 'admin' && (
                    <AdminDashboard activeTab={activeTab} setActiveTab={setActiveTab} />
                  )}
                </Suspense>
              );
            })()}

            {/* Reusable Functional Footer Navigation inside authenticated app shell */}
            <div className="pt-4">
              <FooterNavigation
                activeItemId={activeFooterItemId}
                onSelectItem={handleAuthenticatedFooterSelect}
                isAuthenticated={true}
                currentPortal={activePortal}
              />
            </div>
          </div>
        </main>
      </div>

      {/* Native-Style Mobile Bottom Navigation */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenMenu={() => setIsMobileMenuOpen(true)}
      />

      {/* Global Modals & Overlays */}
      <Suspense fallback={null}>
        {showSyncModal && <SyncModal />}
        {showExportModal && <ExportShareModal />}
        {showQRScanner && <QRScannerModal />}
        {isCartOpen && <GuestCartModal />}
        {isCommandOpen && (
          <CommandPalette
            isOpen={isCommandOpen}
            onClose={() => setIsCommandOpen(false)}
            setActiveTab={setActiveTab}
          />
        )}
      </Suspense>
      <OfflineIndicator />
    </div>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <ToastProvider>
          <FirebaseProvider>
            <AppProvider>
              <UasProvider>
                <MainLayout />
              </UasProvider>
            </AppProvider>
          </FirebaseProvider>
        </ToastProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}

export default App;
