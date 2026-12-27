import React, { useState, useEffect, useRef } from 'react';
import {
  Building2, RefreshCw, WifiOff, Bell, Sun, Moon,
  QrCode, LogOut, ChevronDown, Check, ShieldCheck, UserCheck,
  PanelLeftClose, PanelLeftOpen, ShoppingBag, Globe, Coins,
  Search, Cloud, CloudOff, TrendingUp, Lock
} from 'lucide-react';
import { useApp, CURRENCY_RATES } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { useFirebase } from '../../context/FirebaseContext';
import { useUas } from '../../context/UasContext';
import { useToast } from '../../context/ToastContext';
import { PWAInstallButton } from './PWAInstallButton';
import { CurrencyCode, PortalType } from '../../types';

interface HeaderProps {
  currentTabTitle: string;
  onOpenSearch?: () => void;
  onToggleMobileMenu?: () => void;
}

/**
 * Permanent, hardcoded role header palettes.
 * These are strictly immune to global skin changes so every role always has
 * an unmistakable color identity and high-contrast header controls.
 */
const ROLE_HEADER_STYLES: Record<PortalType, {
  header: string;
  control: string;
  brandBadge: string;
  roleBadge: string;
  divider: string;
  avatarBorder: string;
  exitBtn: string;
  syncLive: string;
  syncOffline: string;
}> = {
  super_admin: {
    header: 'bg-[#facc15] border-[#ca8a04] text-[#1a1400]',
    control: 'bg-black/10 hover:bg-black/20 border border-black/20 text-[#1a1400]',
    brandBadge: 'bg-[#1a1400] text-[#facc15] border border-black/30',
    roleBadge: 'bg-[#1a1400] text-[#facc15] border border-black/30',
    divider: 'border-black/25',
    avatarBorder: 'border-[#1a1400]/50',
    exitBtn: 'bg-[#991b1b] hover:bg-[#7f1d1d] text-white border border-[#7f1d1d]',
    syncLive: 'bg-black/12 border border-black/25 text-[#1a1400]',
    syncOffline: 'bg-[#7f1d1d] border border-[#991b1b] text-white'
  },
  reception: {
    header: 'bg-[#1d4ed8] border-[#1e3a8a] text-white',
    control: 'bg-white/15 hover:bg-white/25 border border-white/25 text-white',
    brandBadge: 'bg-white/20 text-white border border-white/30',
    roleBadge: 'bg-white text-[#1d4ed8] border border-white/80',
    divider: 'border-white/25',
    avatarBorder: 'border-white/60',
    exitBtn: 'bg-[#dc2626] hover:bg-[#b91c1c] text-white border border-white/25',
    syncLive: 'bg-white/18 border border-white/30 text-white',
    syncOffline: 'bg-amber-400 border border-amber-500 text-[#1a1400]'
  },
  user: {
    header: 'bg-[#15803d] border-[#166534] text-white',
    control: 'bg-white/15 hover:bg-white/25 border border-white/25 text-white',
    brandBadge: 'bg-white/20 text-white border border-white/30',
    roleBadge: 'bg-white text-[#15803d] border border-white/80',
    divider: 'border-white/25',
    avatarBorder: 'border-white/60',
    exitBtn: 'bg-[#dc2626] hover:bg-[#b91c1c] text-white border border-white/25',
    syncLive: 'bg-white/18 border border-white/30 text-white',
    syncOffline: 'bg-amber-400 border border-amber-500 text-[#1a1400]'
  },
  manager: {
    header: 'bg-[#0f766e] border-[#115e59] text-white',
    control: 'bg-white/15 hover:bg-white/25 border border-white/25 text-white',
    brandBadge: 'bg-white/20 text-white border border-white/30',
    roleBadge: 'bg-white text-[#0f766e] border border-white/80',
    divider: 'border-white/25',
    avatarBorder: 'border-white/60',
    exitBtn: 'bg-[#dc2626] hover:bg-[#b91c1c] text-white border border-white/25',
    syncLive: 'bg-white/18 border border-white/30 text-white',
    syncOffline: 'bg-amber-400 border border-amber-500 text-[#1a1400]'
  }
};

export const Header: React.FC<HeaderProps> = ({ onOpenSearch, onToggleMobileMenu }) => {
  const {
    currentRole, activePortal, currentUser, setIsLoggedIn,
    authenticatedManager, logoutManagerSession,
    authenticatedReception, logoutReceptionSession,
    isDarkMode, setIsDarkMode,
    isOfflineMode, toggleOfflineMode,
    isSyncing, triggerSync, setShowQRScanner,
    unreadNotificationCount, notifications, markNotificationsAsRead,
    isSidebarCollapsed, toggleSidebarCollapsed,
    selectedCurrency, setSelectedCurrency,
    selectedBranch, setSelectedBranch, branches,
    isCartOpen, setIsCartOpen, bookings, rooms
  } = useApp();
  const { t } = useLanguage();
  const { firebaseUser, userProfile, isCloudAdmin, isSyncingCloud, signInWithGoogle, signOutCloud, seedInitialCloudData } = useFirebase();
  const { notifications: uasNotifications, unreadNotificationCount: uasUnreadCount, markNotificationRead: markUasNotifRead } = useUas();
  const { showToast } = useToast();

  const [openMenu, setOpenMenu] = useState<'branch' | 'currency' | 'cloud' | 'notifications' | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const syncHeight = () => {
      document.documentElement.style.setProperty('--m2-header-h', `${el.offsetHeight}px`);
    };
    syncHeight();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncHeight);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', syncHeight);
    return () => window.removeEventListener('resize', syncHeight);
  }, []);

  const toggleMenu = (menu: 'branch' | 'currency' | 'cloud' | 'notifications') =>
    setOpenMenu(prev => (prev === menu ? null : menu));
  const closeMenus = () => setOpenMenu(null);

  const showNotificationsDropdown = openMenu === 'notifications';
  const showCurrencyDropdown = openMenu === 'currency';
  const showBranchDropdown = openMenu === 'branch';
  const showCloudDropdown = openMenu === 'cloud';

  const headerStyle = ROLE_HEADER_STYLES[activePortal] || ROLE_HEADER_STYLES.user;

  const handleCloudSignIn = async () => {
    try {
      const profile = await signInWithGoogle();
      if (profile) {
        showToast(`Connected to Cloud as ${profile.email}`, 'success');
        closeMenus();
      } else {
        showToast('Google Sign-In was cancelled.', 'info');
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Google Sign-In failed', 'error');
    }
  };

  const handleCloudSyncSeed = async () => {
    try {
      const result = await seedInitialCloudData(branches || [], rooms || []);
      showToast(
        `Synced ${result.branchesSynced} branches & ${result.roomsSynced} rooms to Firestore`,
        'success'
      );
      closeMenus();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Cloud sync failed', 'error');
    }
  };

  const guestActiveBookings = (bookings || []).filter(b =>
    (currentUser?.email && b.guestEmail === currentUser.email) ||
    (currentUser?.name && b.guestName === currentUser.name)
  );

  const roleLabel =
    activePortal === 'super_admin'
      ? t('role_admin')
      : activePortal === 'manager'
      ? t('role_manager')
      : activePortal === 'reception'
      ? t('role_reception')
      : t('role_guest');

  const RoleIcon =
    activePortal === 'super_admin'
      ? ShieldCheck
      : activePortal === 'manager'
      ? TrendingUp
      : activePortal === 'reception'
      ? UserCheck
      : ShoppingBag;

  const dropdownPanelClass =
    'absolute mt-2 rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 shadow-2xl p-2 z-50';

  return (
    <header
      ref={headerRef}
      data-role-header={activePortal}
      className={`sticky top-0 z-30 w-full max-w-full flex-shrink-0 border-b-2 px-2 sm:px-4 py-2 sm:py-2.5 shadow-lg transition-colors duration-200 ${headerStyle.header}`}
    >
      {/* Click-outside scrim so popovers close cleanly and never stack */}
      {openMenu && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40"
          onClick={closeMenus}
        />
      )}

      <div className="relative z-50 flex items-center justify-between gap-1.5 sm:gap-3 w-full min-w-0 max-w-7xl mx-auto">
        {/* Left: Sidebar Toggle, Brand, Permanent Role Badge & Branch Selector */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <button
            onClick={() => {
              if (onToggleMobileMenu && typeof window !== 'undefined' && window.innerWidth < 768) {
                onToggleMobileMenu();
              } else {
                toggleSidebarCollapsed();
              }
            }}
            className={`p-1.5 sm:p-2 rounded-xl transition-colors cursor-pointer flex items-center justify-center flex-shrink-0 ${headerStyle.control}`}
            title={isSidebarCollapsed ? 'Expand Navigation Menu' : 'Collapse Navigation Menu'}
            aria-label="Toggle Sidebar"
          >
            {isSidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          {/* Hotel Brand Badge */}
          <div className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-xl flex-shrink-0 ${headerStyle.brandBadge}`}>
            <Building2 className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="text-[11px] font-extrabold tracking-wider whitespace-nowrap">M2 HOTELS</span>
          </div>

          {/* Permanent Active Role Badge */}
          <div
            className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-xl text-[10px] sm:text-xs font-extrabold uppercase tracking-wide shadow-xs flex-shrink-0 max-w-[132px] sm:max-w-none ${headerStyle.roleBadge}`}
            title={`Active Portal: ${roleLabel}`}
          >
            <RoleIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0" />
            <span className="truncate">{roleLabel}</span>
          </div>

          {/* Multi-Branch Selector: Full Registered Hotels list ONLY for Super Admin and User; Manager & Reception see ONLY their own hotel */}
          <div className="relative min-w-0">
            {activePortal === 'manager' || activePortal === 'reception' ? (
              (() => {
                const lockedHotelName =
                  activePortal === 'manager'
                    ? authenticatedManager?.branch ||
                      (selectedBranch !== 'All Branches' ? selectedBranch : branches[0]?.name || 'M2 Grand Victoria (Lagos Island)')
                    : authenticatedReception?.branch ||
                      (selectedBranch !== 'All Branches' ? selectedBranch : branches[0]?.name || 'M2 Grand Victoria (Lagos Island)');
                return (
                  <div
                    className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-bold max-w-[118px] sm:max-w-[205px] lg:max-w-[250px] ${headerStyle.control}`}
                    title={`Your Hotel: ${lockedHotelName}`}
                  >
                    <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0" />
                    <span className="truncate text-[10px] sm:text-xs">{lockedHotelName}</span>
                  </div>
                );
              })()
            ) : (
              <button
                onClick={() => toggleMenu('branch')}
                className={`flex items-center gap-1 px-1.5 sm:px-2.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer max-w-[44px] sm:max-w-[170px] lg:max-w-[220px] ${headerStyle.control}`}
                title={`Registered Hotels: ${selectedBranch}`}
                aria-label="Select Registered Hotel"
              >
                <Globe className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="hidden sm:inline truncate text-[11px] sm:text-xs">{selectedBranch}</span>
                <ChevronDown className="w-3 h-3 opacity-80 flex-shrink-0 hidden sm:inline" />
              </button>
            )}

            {showBranchDropdown && (activePortal === 'super_admin' || activePortal === 'user') && (
              <div data-keep-light="true" className={`${dropdownPanelClass} left-0 w-[min(18rem,calc(100vw-1.5rem))] max-h-[70dvh] overflow-y-auto custom-scrollbar`}>
                <div className="px-3 py-1.5 border-b border-slate-200 dark:border-slate-700 mb-1 flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                    {activePortal === 'super_admin' ? 'All Registered Hotels' : 'Choose Registered Hotel'}
                  </p>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 font-bold flex-shrink-0">
                    {activePortal === 'super_admin'
                      ? branches.length
                      : branches.filter(b => b.status === 'active').length}
                  </span>
                </div>
                {activePortal === 'super_admin' && (
                  <button
                    onClick={() => { setSelectedBranch('All Branches'); closeMenus(); }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                      selectedBranch === 'All Branches' ? 'bg-slate-900 text-white dark:bg-sky-600 font-bold' : 'hover:bg-slate-100 dark:hover:bg-slate-700/70'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Globe className="w-3.5 h-3.5 flex-shrink-0" />
                      <span className="truncate">All Branches (Global Network)</span>
                    </div>
                    {selectedBranch === 'All Branches' && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
                  </button>
                )}
                {(activePortal === 'super_admin' ? branches : branches.filter(b => b.status === 'active')).map(b => (
                  <button
                    key={b.id}
                    onClick={() => { setSelectedBranch(b.name); closeMenus(); }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition text-left cursor-pointer ${
                      selectedBranch === b.name ? 'bg-slate-900 text-white dark:bg-sky-600 font-bold' : 'hover:bg-slate-100 dark:hover:bg-slate-700/70'
                    }`}
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="font-semibold text-xs truncate">{b.name}</span>
                      <span className="text-[10px] opacity-75 truncate">{b.city}</span>
                    </div>
                    {selectedBranch === b.name && <Check className="w-3.5 h-3.5 flex-shrink-0 ml-1" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Header Action Items */}
        <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
          {/* Currency Selector */}
          <div className="relative">
            <button
              onClick={() => toggleMenu('currency')}
              className={`flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${headerStyle.control}`}
              title="Select Payment & Display Currency"
              aria-label="Select Currency"
            >
              <Coins className="w-3.5 h-3.5 hidden sm:inline flex-shrink-0" />
              <span className="hidden xl:inline">{selectedCurrency}</span>
              <span className="leading-none">{CURRENCY_RATES[selectedCurrency].symbol}</span>
              <ChevronDown className="w-3 h-3 opacity-80 hidden sm:inline flex-shrink-0" />
            </button>

            {showCurrencyDropdown && (
              <div data-keep-light="true" className={`${dropdownPanelClass} right-0 w-[min(14rem,calc(100vw-1.5rem))]`}>
                <div className="px-3 py-1.5 border-b border-slate-200 dark:border-slate-700 mb-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Base Currency (Default Naira)</p>
                </div>
                {(Object.keys(CURRENCY_RATES) as CurrencyCode[]).map(curr => (
                  <button
                    key={curr}
                    onClick={() => { setSelectedCurrency(curr); closeMenus(); }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                      selectedCurrency === curr ? 'bg-slate-900 text-white dark:bg-sky-600 font-bold' : 'hover:bg-slate-100 dark:hover:bg-slate-700/70'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-extrabold text-sm flex-shrink-0">{CURRENCY_RATES[curr].symbol}</span>
                      <span className="truncate">{CURRENCY_RATES[curr].name}</span>
                    </div>
                    {selectedCurrency === curr && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Guest Cart Button */}
          {activePortal === 'user' && (
            <button
              onClick={() => setIsCartOpen(!isCartOpen)}
              className={`relative p-1.5 sm:p-2 rounded-xl transition cursor-pointer flex items-center gap-1 text-xs font-bold ${headerStyle.control}`}
              title="My Bookings & Receipts Cart"
              aria-label="Open Cart"
            >
              <ShoppingBag className="w-4 h-4 flex-shrink-0" />
              <span className="hidden lg:inline">Cart</span>
              {guestActiveBookings.length > 0 && (
                <span className="w-4 h-4 rounded-full bg-amber-400 text-[#1a1400] text-[10px] font-extrabold flex items-center justify-center flex-shrink-0">
                  {guestActiveBookings.length}
                </span>
              )}
            </button>
          )}

          {/* QR Scanner */}
          {(currentRole === 'reception' || currentRole === 'guest') && (
            <button
              onClick={() => setShowQRScanner(true)}
              className={`p-2 rounded-xl transition cursor-pointer hidden sm:flex ${headerStyle.control}`}
              title="Scan QR Booking / Check-in Code"
            >
              <QrCode className="w-4 h-4" />
            </button>
          )}

          {/* Global Quick Search */}
          {onOpenSearch && (
            <button
              onClick={onOpenSearch}
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${headerStyle.control}`}
              title="Quick Search (Ctrl+K / ⌘K)"
              aria-label="Quick Search"
            >
              <Search className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="hidden lg:inline text-[11px]">⌘K</span>
            </button>
          )}

          <div className="hidden sm:flex items-center">
            <PWAInstallButton />
          </div>

          {/* Cloud Firestore Menu */}
          <div className="relative">
            <button
              onClick={() => toggleMenu('cloud')}
              className={`flex items-center gap-1 px-1.5 sm:px-2.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${headerStyle.control}`}
              title={firebaseUser ? `Cloud connected: ${firebaseUser.email}` : 'Connect Google Cloud Database'}
              aria-label="Cloud Sync Status"
            >
              {firebaseUser ? <Cloud className="w-3.5 h-3.5 flex-shrink-0" /> : <CloudOff className="w-3.5 h-3.5 flex-shrink-0" />}
              <span className="hidden xl:inline">{firebaseUser ? 'Cloud' : 'Connect'}</span>
            </button>

            {showCloudDropdown && (
              <div data-keep-light="true" className={`${dropdownPanelClass} right-0 w-[min(18rem,calc(100vw-1.5rem))] p-3 space-y-2.5`}>
                {firebaseUser ? (
                  <>
                    <div className="pb-2 border-b border-slate-200 dark:border-slate-700">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        Firebase Cloud Connected
                      </p>
                      <p className="text-xs font-bold truncate mt-0.5">
                        {userProfile?.displayName || firebaseUser.displayName || 'User'}
                      </p>
                      <p className="text-[11px] opacity-75 truncate">{firebaseUser.email}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold uppercase">
                        Cloud Role: {userProfile?.role || 'guest'}
                      </span>
                    </div>

                    {isCloudAdmin && (
                      <button
                        onClick={handleCloudSyncSeed}
                        disabled={isSyncingCloud}
                        className="w-full py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
                      >
                        {isSyncingCloud ? 'Syncing...' : 'Sync Branches & Rooms to Cloud'}
                      </button>
                    )}

                    <button
                      onClick={async () => {
                        await signOutCloud();
                        closeMenus();
                        showToast('Signed out of Google Cloud', 'info');
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-slate-200 dark:bg-slate-700 hover:opacity-90 text-xs font-bold transition cursor-pointer"
                    >
                      Disconnect Cloud Account
                    </button>
                  </>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs font-bold">Connect Firebase Cloud</p>
                    <p className="text-[11px] opacity-75 leading-snug">
                      Sign in with Google to enable live Firestore sync and verified admin permissions.
                    </p>
                    <button
                      onClick={handleCloudSignIn}
                      className="w-full py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition cursor-pointer"
                    >
                      Sign in with Google
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sync Status Pill */}
          <button
            onClick={toggleOfflineMode}
            className={`hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              isOfflineMode ? headerStyle.syncOffline : headerStyle.syncLive
            }`}
            title={isOfflineMode ? 'Switch to Online Real-time Cloud Sync' : 'Switch to Offline Local Cache'}
          >
            {isOfflineMode ? (
              <>
                <WifiOff className="w-3.5 h-3.5" />
                <span>{t('offline')}</span>
              </>
            ) : (
              <>
                <span className={`w-2 h-2 rounded-full animate-pulse ${activePortal === 'super_admin' ? 'bg-[#15803d]' : 'bg-emerald-300'}`} />
                <span>{t('live_sync')}</span>
              </>
            )}
          </button>

          {/* Sync Refresh */}
          <button
            onClick={triggerSync}
            disabled={isSyncing || isOfflineMode}
            className={`p-2 rounded-xl transition cursor-pointer disabled:opacity-50 hidden sm:flex ${headerStyle.control}`}
            title="Force Real-Time Sync"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => {
                toggleMenu('notifications');
                if (unreadNotificationCount > 0) markNotificationsAsRead();
              }}
              className={`relative p-1.5 sm:p-2 rounded-xl transition cursor-pointer ${headerStyle.control}`}
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4 flex-shrink-0" />
              {unreadNotificationCount + (activePortal === 'manager' || activePortal === 'super_admin' ? uasUnreadCount : 0) > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                  {unreadNotificationCount + (activePortal === 'manager' || activePortal === 'super_admin' ? uasUnreadCount : 0)}
                </span>
              )}
            </button>

            {showNotificationsDropdown && (
              <div data-keep-light="true" className={`${dropdownPanelClass} right-0 w-[min(22rem,calc(100vw-1.5rem))] p-4`}>
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-3 mb-3">
                  <h3 className="font-bold text-sm flex items-center gap-2 min-w-0">
                    <Bell className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">Notifications</span>
                  </h3>
                  <span className="text-[11px] opacity-70 flex-shrink-0">
                    {notifications.length + (activePortal === 'manager' || activePortal === 'super_admin' ? uasNotifications.length : 0)} alerts
                  </span>
                </div>
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
                  {(activePortal === 'manager' || activePortal === 'super_admin') &&
                    uasNotifications.slice(0, 6).map((un) => (
                      <div
                        key={un.id}
                        onClick={() => markUasNotifRead(un.id)}
                        className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-xs cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-bold text-amber-900 dark:text-amber-200 truncate">{un.title}</span>
                          <span className="text-[10px] text-amber-700 dark:text-amber-300 flex-shrink-0">UAS</span>
                        </div>
                        <p className="text-amber-950/85 dark:text-amber-100/85 leading-snug break-words">{un.message}</p>
                      </div>
                    ))}
                  {notifications.map((n, index) => (
                    <div key={`${n.id || 'notif'}-${index}`} className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold truncate">{n.title}</span>
                        <span className="text-[10px] opacity-70 flex-shrink-0">{n.timestamp}</span>
                      </div>
                      <p className="opacity-85 leading-snug break-words">{n.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Dark / Light Toggle */}
          <button
            onClick={() => setIsDarkMode((prev: boolean) => !prev)}
            className={`p-1.5 sm:p-2 rounded-xl transition cursor-pointer ${headerStyle.control}`}
            title="Toggle Dark / Light Mode"
            aria-label="Toggle Dark or Light Mode"
          >
            {isDarkMode ? <Sun className="w-4 h-4 flex-shrink-0" /> : <Moon className="w-4 h-4 flex-shrink-0" />}
          </button>

          {/* Avatar & Exit */}
          <div className={`flex items-center gap-1.5 sm:gap-2 pl-1.5 sm:pl-2 border-l ${headerStyle.divider}`}>
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl object-cover border-2 shadow-xs hidden sm:block flex-shrink-0 ${headerStyle.avatarBorder}`}
            />
            <button
              onClick={() => {
                if (authenticatedManager) logoutManagerSession();
                else if (authenticatedReception) logoutReceptionSession();
                else setIsLoggedIn(false);
              }}
              className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl transition cursor-pointer flex items-center gap-1 text-xs font-extrabold shadow-xs flex-shrink-0 ${headerStyle.exitBtn}`}
              title="Exit Terminal / Log Out"
              aria-label="Log Out"
            >
              <LogOut className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="hidden md:inline">{t('exit')}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
