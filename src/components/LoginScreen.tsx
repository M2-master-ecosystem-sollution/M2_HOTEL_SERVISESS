import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Building2, ShieldCheck, ArrowRight,
  Users, ConciergeBell, UserCheck,
  RefreshCw, Bell, Lock, X, KeyRound, AlertCircle, CheckCircle2,
  TrendingUp, Settings, BedDouble, Utensils, Flower2, Star
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FooterNavigation } from './common/FooterNavigation';
import { FooterNavConfigItem } from '../config/footerNavigation';
import {
  DEFAULT_ROLE_PASSWORD,
  getStoredSuperAdminPassword,
  validatePasswordStrength,
  verifyPasswordPBKDF2
} from '../services/managerAuthService';
import { FooterNavItemId, PortalType } from '../types';
import { useBackHandler } from '../hooks/useBackNavigation';
import { ROLE_NAV_CLASSES } from '../config/roleColors';

const PORTAL_META: Array<{
  id: PortalType;
  title: string;
  description: string;
  cta: string;
  cardClass: string;
  iconBgClass: string;
  buttonClass: string;
  ringClass: string;
  icon: React.ComponentType<{ className?: string }>;
  cornerIcon: React.ComponentType<{ className?: string }>;
  cornerColor: string;
}> = [
  {
    id: 'user',
    title: 'User',
    description: 'No registration needed. Browse freely and pick your registered hotel for bookings & services.',
    cta: 'Login as User',
    cardClass: 'bg-gradient-to-br from-[#15803d]/85 via-[#14532d]/88 to-[#052e16]/95 border-[#4ade80]/75 hover:border-[#86efac]',
    iconBgClass: 'bg-[#15803d] border-white/35',
    buttonClass: ROLE_NAV_CLASSES.user.loginButton,
    ringClass: 'ring-2 ring-[#86efac] shadow-[0_0_28px_rgba(21,128,61,0.55)]',
    icon: Users,
    cornerIcon: BedDouble,
    cornerColor: 'text-[#86efac]/30'
  },
  {
    id: 'reception',
    title: 'Reception',
    description: 'Front desk & operations. Check-in, check-out, room service, housekeeping, and payments.',
    cta: 'Login as Reception',
    cardClass: 'bg-gradient-to-br from-[#1d4ed8]/85 via-[#1e3a8a]/88 to-[#0f172a]/95 border-[#60a5fa]/80 hover:border-[#93c5fd]',
    iconBgClass: 'bg-[#1d4ed8] border-white/35',
    buttonClass: ROLE_NAV_CLASSES.reception.loginButton,
    ringClass: 'ring-2 ring-[#93c5fd] shadow-[0_0_28px_rgba(29,78,216,0.55)]',
    icon: ConciergeBell,
    cornerIcon: Building2,
    cornerColor: 'text-[#93c5fd]/28'
  },
  {
    id: 'manager',
    title: 'Manager',
    description: 'Hotel management & oversight. Operations, staff supervision, inventory, and reports.',
    cta: 'Login as Manager',
    cardClass: 'bg-gradient-to-br from-[#0f766e]/85 via-[#115e59]/88 to-[#042f2e]/95 border-[#2dd4bf]/80 hover:border-[#5eead4]',
    iconBgClass: 'bg-[#0f766e] border-white/35',
    buttonClass: ROLE_NAV_CLASSES.manager.loginButton,
    ringClass: 'ring-2 ring-[#5eead4] shadow-[0_0_28px_rgba(15,118,110,0.55)]',
    icon: UserCheck,
    cornerIcon: TrendingUp,
    cornerColor: 'text-[#5eead4]/30'
  },
  {
    id: 'super_admin',
    title: 'Super Admin',
    description: 'Full control & setup. Branches, users, hotel configuration, reports, and security.',
    cta: 'Login as Super Admin',
    cardClass: 'bg-gradient-to-br from-[#ca8a04]/85 via-[#854d0e]/88 to-[#271504]/95 border-[#facc15]/85 hover:border-[#fde047]',
    iconBgClass: 'bg-[#facc15] text-[#1a1400] border-[#ca8a04]',
    buttonClass: ROLE_NAV_CLASSES.super_admin.loginButton,
    ringClass: 'ring-2 ring-[#fde047] shadow-[0_0_28px_rgba(250,204,21,0.55)]',
    icon: ShieldCheck,
    cornerIcon: Settings,
    cornerColor: 'text-[#fde047]/30'
  }
];

interface LoginScreenProps {
  onShowSplash?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onShowSplash }) => {
  const {
    loginToPortal,
    authenticateManager,
    changeManagerPassword,
    managerAccounts,
    authenticateReception,
    changeReceptionPassword,
    receptionAccounts,
    pendingDestination,
    setPendingDestination,
    rooms,
    roomServices,
    formatCurrency
  } = useApp();

  const portalSectionRef = useRef<HTMLDivElement>(null);

  const [selectedPortal, setSelectedPortal] = useState<PortalType | null>(null);
  const [publicPreviewItem, setPublicPreviewItem] = useState<FooterNavItemId | null>(null);
  const [isEntering, setIsEntering] = useState(false);

  // Manager UID + Password Authentication Modal State
  const [showManagerLogin, setShowManagerLogin] = useState(false);
  const [mgrUid, setMgrUid] = useState('');
  const [mgrPassword, setMgrPassword] = useState('');
  const [mgrError, setMgrError] = useState<string | null>(null);
  const [mgrBusy, setMgrBusy] = useState(false);
  const [forceChangeStep, setForceChangeStep] = useState(false);
  const [mgrNewPassword, setMgrNewPassword] = useState('');
  const [mgrConfirmPassword, setMgrConfirmPassword] = useState('');
  const [mgrVerifiedBranch, setMgrVerifiedBranch] = useState<string>('');
  const [mgrVerifiedName, setMgrVerifiedName] = useState<string>('');

  // Reception Staff UID + Password Authentication Modal State
  const [showReceptionLogin, setShowReceptionLogin] = useState(false);
  const [recUid, setRecUid] = useState('');
  const [recPassword, setRecPassword] = useState('');
  const [recError, setRecError] = useState<string | null>(null);
  const [recBusy, setRecBusy] = useState(false);
  const [recForceChangeStep, setRecForceChangeStep] = useState(false);
  const [recNewPassword, setRecNewPassword] = useState('');
  const [recConfirmPassword, setRecConfirmPassword] = useState('');
  const [recVerifiedBranch, setRecVerifiedBranch] = useState<string>('');
  const [recVerifiedName, setRecVerifiedName] = useState<string>('');

  // Super Admin Custom Password Modal State (only shown once Super Admin sets their own password)
  const [showAdminPasswordModal, setShowAdminPasswordModal] = useState(false);
  const [adminPwdInput, setAdminPwdInput] = useState('');
  const [adminPwdError, setAdminPwdError] = useState<string | null>(null);
  const [adminPwdBusy, setAdminPwdBusy] = useState(false);

  // Support phone hardware Back button & swipe-back for Login modals and multi-step flows
  useBackHandler(Boolean(publicPreviewItem), () => setPublicPreviewItem(null), 'public-preview');
  useBackHandler(showManagerLogin, () => setShowManagerLogin(false), 'manager-login');
  useBackHandler(
    showManagerLogin && forceChangeStep,
    () => setForceChangeStep(false),
    'manager-force-change'
  );
  useBackHandler(showReceptionLogin, () => setShowReceptionLogin(false), 'reception-login');
  useBackHandler(
    showReceptionLogin && recForceChangeStep,
    () => setRecForceChangeStep(false),
    'reception-force-change'
  );
  useBackHandler(showAdminPasswordModal, () => setShowAdminPasswordModal(false), 'admin-password-login');

  const heroImageUrl =
    rooms[0]?.images?.[0] ||
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80';

  const handleSelectPortal = (portal: PortalType) => {
    if (isEntering) return;

    // Manager portal enforces real UID + password verification against hashed DB records
    if (portal === 'manager') {
      setSelectedPortal('manager');
      setMgrError(null);
      setForceChangeStep(false);
      setMgrNewPassword('');
      setMgrConfirmPassword('');
      setShowManagerLogin(true);
      return;
    }

    // Reception portal enforces real M2-REC UID + password verification provisioned by Manager
    if (portal === 'reception') {
      setSelectedPortal('reception');
      setRecError(null);
      setRecForceChangeStep(false);
      setRecNewPassword('');
      setRecConfirmPassword('');
      setShowReceptionLogin(true);
      return;
    }

    // Super Admin uses their own custom password set inside Admin Profile & 2FA Security (never '12345')
    if (portal === 'super_admin') {
      const storedAdminPwd = getStoredSuperAdminPassword();
      if (storedAdminPwd) {
        setSelectedPortal('super_admin');
        setAdminPwdInput('');
        setAdminPwdError(null);
        setShowAdminPasswordModal(true);
        return;
      }
    }

    setSelectedPortal(portal);
    setIsEntering(true);

    setTimeout(() => {
      loginToPortal(portal);
      setIsEntering(false);
    }, 240);
  };

  const handleAdminPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminPwdError(null);
    if (!adminPwdInput) {
      setAdminPwdError('Please enter your Super Admin password.');
      return;
    }
    if (adminPwdInput === DEFAULT_ROLE_PASSWORD) {
      setAdminPwdError(`Super Admin does not use the default password "${DEFAULT_ROLE_PASSWORD}". Enter your private password.`);
      return;
    }
    const stored = getStoredSuperAdminPassword();
    if (!stored) {
      setShowAdminPasswordModal(false);
      loginToPortal('super_admin');
      return;
    }
    setAdminPwdBusy(true);
    try {
      const ok = await verifyPasswordPBKDF2(
        adminPwdInput,
        stored.passwordHash,
        stored.passwordSalt,
        stored.passwordIterations
      );
      if (!ok) {
        setAdminPwdError('Incorrect Super Admin password.');
        return;
      }
      setShowAdminPasswordModal(false);
      setAdminPwdInput('');
      loginToPortal('super_admin');
    } finally {
      setAdminPwdBusy(false);
    }
  };

  const handleManagerLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMgrError(null);
    setMgrBusy(true);
    try {
      const res = await authenticateManager(mgrUid, mgrPassword);
      if (!res.ok) {
        setMgrError(res.error || 'Authentication failed.');
        return;
      }
      if (res.mustChangePassword && res.session) {
        setMgrVerifiedBranch(res.session.branch);
        setMgrVerifiedName(res.session.fullName);
        setForceChangeStep(true);
        return;
      }
      setShowManagerLogin(false);
    } finally {
      setMgrBusy(false);
    }
  };

  const handleForceChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMgrError(null);
    if (mgrNewPassword !== mgrConfirmPassword) {
      setMgrError('New password and confirmation do not match.');
      return;
    }
    const strength = validatePasswordStrength(mgrNewPassword);
    if (!strength.valid) {
      setMgrError(strength.errors.join('. '));
      return;
    }
    setMgrBusy(true);
    try {
      const res = await changeManagerPassword(mgrUid, mgrPassword, mgrNewPassword, true);
      if (!res.ok) {
        setMgrError(res.error || 'Could not update password.');
        return;
      }
      setShowManagerLogin(false);
      setForceChangeStep(false);
      setMgrPassword('');
      setMgrNewPassword('');
      setMgrConfirmPassword('');
    } finally {
      setMgrBusy(false);
    }
  };

  const handleReceptionLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecError(null);
    setRecBusy(true);
    try {
      const res = await authenticateReception(recUid, recPassword);
      if (!res.ok) {
        setRecError(res.error || 'Authentication failed.');
        return;
      }
      if (res.mustChangePassword && res.session) {
        setRecVerifiedBranch(res.session.branch);
        setRecVerifiedName(res.session.fullName);
        setRecForceChangeStep(true);
        return;
      }
      setShowReceptionLogin(false);
    } finally {
      setRecBusy(false);
    }
  };

  const handleReceptionForceChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecError(null);
    if (recNewPassword !== recConfirmPassword) {
      setRecError('New password and confirmation do not match.');
      return;
    }
    const strength = validatePasswordStrength(recNewPassword);
    if (!strength.valid) {
      setRecError(strength.errors.join('. '));
      return;
    }
    setRecBusy(true);
    try {
      const res = await changeReceptionPassword(recUid, recPassword, recNewPassword, true);
      if (!res.ok) {
        setRecError(res.error || 'Could not update password.');
        return;
      }
      setShowReceptionLogin(false);
      setRecForceChangeStep(false);
      setRecPassword('');
      setRecNewPassword('');
      setRecConfirmPassword('');
    } finally {
      setRecBusy(false);
    }
  };

  // Functional Footer Navigation handler for unauthenticated landing page
  const handleFooterSelect = (item: FooterNavConfigItem) => {
    if (item.isPublicPreview) {
      setPublicPreviewItem(item.id);
      return;
    }

    // Private / Restricted modules (Payments, Reports): never expose publicly!
    setPendingDestination({
      itemId: item.id,
      label: item.label,
      requiredPortals: item.allowedPortals
    });
    setPublicPreviewItem(null);
    portalSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleContinueFromPreview = (portal: PortalType = 'user') => {
    if (!publicPreviewItem) return;
    const labelMap: Record<FooterNavItemId, string> = {
      rooms: 'Rooms',
      dining: 'Dining',
      spa: 'Spa',
      services: 'Services',
      payments: 'Payments',
      reports: 'Reports'
    };
    const filterMap: Partial<Record<FooterNavItemId, string>> = {
      dining: 'Dining',
      spa: 'Spa',
      services: 'All'
    };
    setPendingDestination({
      itemId: publicPreviewItem,
      label: labelMap[publicPreviewItem],
      requiredPortals: ['user', 'reception', 'manager', 'super_admin'],
      serviceFilter: filterMap[publicPreviewItem]
    });
    setPublicPreviewItem(null);
    setSelectedPortal(portal);
    portalSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const publicDiningItems = roomServices.filter(s =>
    ['Food', 'Beverage', 'Restaurant', 'Room Service'].includes(s.category)
  );
  const publicSpaItems = roomServices.filter(s => s.category === 'Spa');
  const publicServiceItems = roomServices.filter(s =>
    ['Laundry', 'Transport', 'Airport Pickup', 'Tour', 'Tour Guide', 'Room Service'].includes(s.category)
  );

  return (
    <div
      data-m2-login="true"
      className="relative min-h-[100dvh] w-full flex flex-col bg-[#040d21] text-white overflow-x-clip select-none"
    >
      {/* Background Twilight Navy & Electric Blue Glows */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-28 left-1/4 w-[520px] h-[520px] rounded-full bg-[#0284c7]/22 blur-[130px]" />
        <div className="absolute top-1/3 -right-20 w-[440px] h-[440px] rounded-full bg-[#2563eb]/20 blur-[130px]" />
        <div className="absolute -bottom-24 left-1/3 w-[520px] h-[300px] rounded-full bg-[#6d28d9]/22 blur-[110px]" />
        <div className="absolute inset-0 bg-[radial-gradient(rgba(125,211,252,0.06)_1px,transparent_1px)] [background-size:26px_26px]" />
      </div>

      {/* Compact Sticky Top Bar (prevents text/button overlap when scrolling on short screens) */}
      <header className="sticky top-0 z-30 w-full bg-[#040d21]/90 backdrop-blur-md border-b border-[#38bdf8]/15 flex-shrink-0">
        <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 sm:gap-3 min-w-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#0284c7] to-[#1d4ed8] border border-[#38bdf8]/70 shadow-[0_0_18px_rgba(56,189,248,0.45)] flex items-center justify-center flex-shrink-0">
              <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg font-black tracking-tight uppercase leading-tight truncate">
                <span className="text-white">M2 </span>
                <span className="text-[#38bdf8]">HOTEL SERVICES</span>
              </h1>
              <p className="text-[10px] text-[#93c5fd] tracking-wide truncate hidden sm:block">
                Presidential Penthouse & Diplomatic Grandeur
              </p>
            </div>
          </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => {
              if (onShowSplash) {
                onShowSplash();
              } else {
                try {
                  sessionStorage.removeItem('m2_splash_entered_v1');
                } catch {
                  // ignore storage errors
                }
                window.location.reload();
              }
            }}
            aria-label="Refresh app and show welcome loading page"
            title="Show Welcome / Refresh App"
            className="h-8 inline-flex items-center justify-center gap-1.5 px-2.5 rounded-full bg-[#0a2149]/90 hover:bg-[#0f2f66] border border-[#38bdf8]/45 text-[11px] font-bold text-white whitespace-nowrap transition cursor-pointer active:scale-95"
          >
            <RefreshCw className="w-3 h-3 text-[#38bdf8] flex-shrink-0" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => portalSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
            aria-label="Portal status"
            className="relative w-8 h-8 inline-flex items-center justify-center rounded-full bg-[#0a2149]/90 hover:bg-[#0f2f66] border border-[#38bdf8]/45 text-white transition cursor-pointer flex-shrink-0"
          >
            <Bell className="w-3.5 h-3.5" />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-rose-500" />
          </button>
        </div>
        </div>
      </header>

      {/* Main Content — natural top-down scroll flow so ALL 4 roles are always reachable on any screen height */}
      <main className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-5 pb-6 flex-1 flex flex-col justify-start gap-4">
        {/* Compact Welcome Hero Banner */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-center">
          <div className="lg:col-span-7 space-y-2">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
              <span className="block text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#bae6fd] mb-0.5">
                Welcome to
              </span>
              <span>M2 Hotel </span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#38bdf8] to-[#22d3ee]">
                Services
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-[#bfdbfe] max-w-lg leading-relaxed">
              A smart multi-branch hotel management and luxury guest experience platform.
            </p>
          </div>

          <div className="hidden lg:block lg:col-span-5">
            <div className="relative h-28 rounded-2xl overflow-hidden border border-[#38bdf8]/45 shadow-[0_0_24px_rgba(14,165,233,0.24)]">
              <img
                src={heroImageUrl}
                alt="M2 Hotel Services luxury suite"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#040d21]/82 via-[#040d21]/25 to-transparent" />
              <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-lg bg-[#041430]/85 border border-[#38bdf8]/50 text-[10px] font-extrabold tracking-widest uppercase text-white backdrop-blur-md">
                  M2 HOTEL
                </span>
                <span className="text-[10px] font-semibold text-[#fde68a] flex items-center gap-1 bg-black/45 px-2 py-0.5 rounded-lg backdrop-blur-md">
                  <Star className="w-2.5 h-2.5 fill-[#fde68a]" /> 5-Star Hospitality
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Pending Destination Redirect Banner */}
        <AnimatePresence>
          {pendingDestination && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[#0a2552]/92 border border-[#fbbf24]/70 text-xs shadow-[0_0_18px_rgba(251,191,36,0.22)] flex-shrink-0"
            >
              <div className="flex items-center gap-2 text-[#fef3c7]">
                <Lock className="w-3.5 h-3.5 text-[#fbbf24] flex-shrink-0" />
                <span>
                  Select{' '}
                  <strong className="text-white">
                    {pendingDestination.requiredPortals
                      .map(p => p.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()))
                      .join(', ')}
                  </strong>{' '}
                  to open <strong className="text-[#38bdf8]">{pendingDestination.label}</strong>.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPendingDestination(null)}
                className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white cursor-pointer flex items-center gap-1"
              >
                <X className="w-3 h-3" /> Dismiss
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 4-PORTAL SELECTION CONTAINER (Compact sleek buttons) */}
        <section
          ref={portalSectionRef}
          aria-label="Select your login portal"
          className="relative rounded-2xl sm:rounded-3xl p-3 sm:p-4 bg-gradient-to-b from-[#071f4d]/82 via-[#051636]/90 to-[#040f27]/94 border-2 border-[#1ea7ff]/75 shadow-[0_0_32px_rgba(14,165,233,0.26),inset_0_1px_0_rgba(186,230,253,0.35)] backdrop-blur-xl space-y-3"
        >
          {/* Portal Container Title */}
          <div className="flex items-center justify-center gap-2.5 text-center">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0284c7] to-[#1d4ed8] border border-[#7dd3fc]/70 flex items-center justify-center shadow-[0_0_12px_rgba(56,189,248,0.45)] flex-shrink-0">
              <Building2 className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="text-left min-w-0">
              <h3 className="text-sm sm:text-lg font-extrabold tracking-tight leading-tight">
                Select Your <span className="text-[#38bdf8]">Login Portal</span>
              </h3>
              <p className="text-[10px] sm:text-[11px] text-[#bae6fd] leading-snug">Choose your access based on your role</p>
            </div>
          </div>

          {/* 2x2 Grid of 4 Official Portals — smaller, tighter, zero overlap */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 items-stretch">
            {PORTAL_META.map(portal => {
              const Icon = portal.icon;
              const CornerIcon = portal.cornerIcon;
              const isSelected = selectedPortal === portal.id;
              const isHighlightedByRedirect = pendingDestination
                ? pendingDestination.requiredPortals.includes(portal.id)
                : false;
              const isDimmedByRedirect = pendingDestination
                ? !pendingDestination.requiredPortals.includes(portal.id)
                : false;

              return (
                <motion.button
                  key={portal.id}
                  type="button"
                  disabled={isEntering}
                  whileHover={isDimmedByRedirect ? undefined : { y: -1.5 }}
                  whileTap={isDimmedByRedirect ? undefined : { scale: 0.99 }}
                  onClick={() => handleSelectPortal(portal.id)}
                  className={`group relative w-full h-full min-w-0 min-h-[108px] sm:min-h-[116px] overflow-hidden rounded-xl sm:rounded-2xl border p-3 sm:p-3.5 text-left transition-all duration-200 cursor-pointer flex flex-col justify-between gap-2.5 shadow-md ${portal.cardClass} ${
                    isSelected || isHighlightedByRedirect ? portal.ringClass : ''
                  } ${isDimmedByRedirect ? 'opacity-45 hover:opacity-80' : ''}`}
                >
                  <CornerIcon
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-2.5 right-2.5 w-8 h-8 sm:w-10 sm:h-10 opacity-75 ${portal.cornerColor}`}
                  />

                  <div className="relative z-10 flex items-start gap-2.5 pr-9 sm:pr-12 min-w-0">
                    <div
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border flex items-center justify-center shadow-sm flex-shrink-0 ${portal.iconBgClass}`}
                    >
                      <Icon className={`w-4 h-4 ${portal.id === 'super_admin' ? 'text-[#1a1400]' : 'text-white'}`} />
                    </div>
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm sm:text-base font-extrabold text-white leading-snug">
                          {portal.title}
                        </span>
                        {(portal.id === 'manager' || portal.id === 'reception') && (
                          <span className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-full bg-black/35 border border-white/25 whitespace-nowrap inline-flex items-center gap-0.5 ${portal.id === 'manager' ? 'text-emerald-100' : 'text-sky-100'}`}>
                            <Lock className="w-2.5 h-2.5" /> UID
                          </span>
                        )}
                        {isHighlightedByRedirect && (
                          <span className="text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-full bg-white text-slate-900 whitespace-nowrap">
                            Authorized
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-white/88 leading-snug">{portal.description}</p>
                    </div>
                  </div>

                  <div className="relative z-10 flex justify-end sm:justify-start mt-auto">
                    <span
                      data-role-login-btn={portal.id}
                      className={`min-h-[30px] sm:min-h-[32px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-extrabold whitespace-nowrap shadow-sm border transition ${portal.buttonClass}`}
                    >
                      <span className="truncate">{portal.cta}</span>
                      <ArrowRight className="w-3 h-3 flex-shrink-0 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Compact Functional Footer Navigation Bar */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-1 pb-3 flex-shrink-0">
        <FooterNavigation
          activeItemId={publicPreviewItem}
          onSelectItem={handleFooterSelect}
          isAuthenticated={false}
          compact={true}
        />
      </div>

      {/* Public Read-Only Catalog Preview Modal */}
      <AnimatePresence>
        {publicPreviewItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setPublicPreviewItem(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[85dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-[#071836] border border-[#38bdf8]/60 shadow-[0_0_50px_rgba(14,165,233,0.35)] p-5 sm:p-6 space-y-4 text-white"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#38bdf8]/25 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[#0284c7] text-white">
                    {publicPreviewItem === 'rooms' && <BedDouble className="w-5 h-5" />}
                    {publicPreviewItem === 'dining' && <Utensils className="w-5 h-5" />}
                    {publicPreviewItem === 'spa' && <Flower2 className="w-5 h-5" />}
                    {publicPreviewItem === 'services' && <ConciergeBell className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold capitalize">
                      M2 {publicPreviewItem} Showcase
                    </h3>
                    <p className="text-xs text-[#93c5fd]">
                      Public preview — select a portal to book, order, or manage operations.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPublicPreviewItem(null)}
                  aria-label="Close preview"
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {publicPreviewItem === 'rooms' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {rooms.slice(0, 4).map(room => (
                    <div key={room.id} className="rounded-2xl bg-[#0c234d] border border-[#1d4585] overflow-hidden">
                      <img src={room.images[0]} alt={room.type} className="w-full h-36 object-cover" />
                      <div className="p-3.5 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold">{room.type}</span>
                          <span className="text-xs font-bold text-[#38bdf8]">{formatCurrency(room.pricePerNight)}/nt</span>
                        </div>
                        <p className="text-[11px] text-[#93c5fd] line-clamp-2">{room.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {publicPreviewItem === 'dining' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {publicDiningItems.slice(0, 6).map(item => (
                    <div key={item.id} className="flex gap-3 p-3 rounded-2xl bg-[#0c234d] border border-[#1d4585]">
                      <img src={item.image} alt={item.title} className="w-16 h-16 rounded-xl object-cover flex-shrink-0" />
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold truncate">{item.title}</h4>
                        <p className="text-[11px] text-[#93c5fd] line-clamp-2">{item.description}</p>
                        <span className="text-xs font-extrabold text-[#38bdf8]">${item.price}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {publicPreviewItem === 'spa' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {publicSpaItems.slice(0, 6).map(item => (
                    <div key={item.id} className="flex gap-3 p-3 rounded-2xl bg-[#0c234d] border border-[#1d4585]">
                      <img src={item.image} alt={item.title} className="w-16 h-16 rounded-xl object-cover flex-shrink-0" />
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold truncate">{item.title}</h4>
                        <p className="text-[11px] text-[#93c5fd] line-clamp-2">{item.description}</p>
                        <span className="text-xs font-extrabold text-[#38bdf8]">${item.price}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {publicPreviewItem === 'services' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {publicServiceItems.slice(0, 6).map(item => (
                    <div key={item.id} className="flex gap-3 p-3 rounded-2xl bg-[#0c234d] border border-[#1d4585]">
                      <img src={item.image} alt={item.title} className="w-16 h-16 rounded-xl object-cover flex-shrink-0" />
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold truncate">{item.title}</h4>
                        <p className="text-[11px] text-[#93c5fd] line-clamp-2">{item.description}</p>
                        <span className="text-xs font-extrabold text-[#38bdf8]">${item.price}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[#38bdf8]/20">
                <button
                  type="button"
                  onClick={() => setPublicPreviewItem(null)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  Close Preview
                </button>
                <button
                  type="button"
                  onClick={() => handleContinueFromPreview('user')}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#2563eb] hover:from-[#0369a1] hover:to-[#1d4ed8] text-white text-xs font-extrabold whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 shadow-lg"
                >
                  <span>Select Portal to Open Full Module</span>
                  <ArrowRight className="w-3.5 h-3.5 flex-shrink-0" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Manager UID + Password Authentication & Mandatory First-Login Reset Modal */}
      <AnimatePresence>
        {showManagerLogin && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => {
              if (!mgrBusy) {
                setShowManagerLogin(false);
                setForceChangeStep(false);
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-md max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-[#071836] border-2 border-emerald-400/60 shadow-[0_0_45px_rgba(16,185,129,0.3)] p-5 sm:p-6 space-y-4 text-white"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#059669] to-[#0f766e] flex items-center justify-center flex-shrink-0">
                    <KeyRound className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h3 className="text-base font-black">
                      {forceChangeStep ? 'Set New Manager Password' : 'Manager Portal Sign-In'}
                    </h3>
                    <p className="text-[11px] text-emerald-200/85">
                      {forceChangeStep
                        ? `First-login security requirement for ${mgrVerifiedName}`
                        : 'Verify your M2-MGR UID and password'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowManagerLogin(false);
                    setForceChangeStep(false);
                  }}
                  aria-label="Close manager sign in"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {mgrError && (
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-100 text-xs">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-300" />
                  <span>{mgrError}</span>
                </div>
              )}

              {!forceChangeStep ? (
                <form onSubmit={handleManagerLoginSubmit} className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-200 mb-1">
                      Manager UID
                    </label>
                    <input
                      required
                      type="text"
                      value={mgrUid}
                      onChange={e => setMgrUid(e.target.value.toUpperCase())}
                      placeholder="M2-MGR-LAG-XXXXXX"
                      autoComplete="username"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#041026] border border-emerald-400/35 text-xs font-mono text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-200 mb-1">
                      Password
                    </label>
                    <input
                      required
                      type="password"
                      value={mgrPassword}
                      onChange={e => setMgrPassword(e.target.value)}
                      placeholder={`Enter password (default: ${DEFAULT_ROLE_PASSWORD})`}
                      autoComplete="current-password"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#041026] border border-emerald-400/35 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                  </div>

                  {managerAccounts.length === 0 ? (
                    <p className="text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-400/30 rounded-xl p-2.5 leading-snug">
                      No Manager accounts have been created yet. Sign in to <strong>Super Admin → Manager Accounts</strong> to generate a unique UID (default password: <strong>{DEFAULT_ROLE_PASSWORD}</strong>).
                    </p>
                  ) : (
                    <p className="text-[11px] text-emerald-200/85 bg-emerald-500/10 border border-emerald-400/25 rounded-xl p-2.5 leading-snug">
                      Sign in with your generated <strong>M2-MGR UID</strong> and password (default: <strong>{DEFAULT_ROLE_PASSWORD}</strong>).
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowManagerLogin(false)}
                      className="h-9 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      data-role-login-btn="manager"
                      disabled={mgrBusy}
                      className="h-9 px-5 rounded-xl bg-[#0f766e] hover:bg-[#115e59] border border-[#115e59] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                      <span>{mgrBusy ? 'Verifying...' : 'Sign In'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleForceChangeSubmit} className="space-y-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-[11px] text-emerald-100 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 flex-shrink-0" />
                    <span>
                      Verified for branch <strong>{mgrVerifiedBranch}</strong>. Create a permanent password to continue.
                    </span>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-200 mb-1">
                      New Permanent Password
                    </label>
                    <input
                      required
                      type="password"
                      value={mgrNewPassword}
                      onChange={e => setMgrNewPassword(e.target.value)}
                      placeholder="Min 8 chars, A-z, 0-9, symbol"
                      autoComplete="new-password"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#041026] border border-emerald-400/35 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-200 mb-1">
                      Confirm New Password
                    </label>
                    <input
                      required
                      type="password"
                      value={mgrConfirmPassword}
                      onChange={e => setMgrConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      autoComplete="new-password"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#041026] border border-emerald-400/35 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                  </div>
                  <button
                    type="submit"
                    data-role-login-btn="manager"
                    disabled={mgrBusy}
                    className="w-full h-9 rounded-xl bg-[#0f766e] hover:bg-[#115e59] border border-[#115e59] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                  >
                    {mgrBusy ? 'Saving...' : 'Update Password & Open Manager Dashboard'}
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reception Staff UID + Password Authentication & Mandatory First-Login Reset Modal */}
      <AnimatePresence>
        {showReceptionLogin && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => {
              if (!recBusy) {
                setShowReceptionLogin(false);
                setRecForceChangeStep(false);
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-md max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-[#071836] border-2 border-[#38bdf8]/70 shadow-[0_0_45px_rgba(14,165,233,0.35)] p-5 sm:p-6 space-y-4 text-white"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0284c7] to-[#1d4ed8] flex items-center justify-center flex-shrink-0">
                    <ConciergeBell className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h3 className="text-base font-black">
                      {recForceChangeStep ? 'Set New Reception Password' : 'Reception Staff Sign-In'}
                    </h3>
                    <p className="text-[11px] text-sky-200/85">
                      {recForceChangeStep
                        ? `First-login security requirement for ${recVerifiedName}`
                        : 'Enter the M2-REC UID and password issued by your Manager'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowReceptionLogin(false);
                    setRecForceChangeStep(false);
                  }}
                  aria-label="Close reception sign in"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {recError && (
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-100 text-xs">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-300" />
                  <span>{recError}</span>
                </div>
              )}

              {!recForceChangeStep ? (
                <form onSubmit={handleReceptionLoginSubmit} className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-sky-200 mb-1">
                      Reception Staff UID
                    </label>
                    <input
                      required
                      type="text"
                      value={recUid}
                      onChange={e => setRecUid(e.target.value.toUpperCase())}
                      placeholder="M2-REC-LAG-XXXXXX"
                      autoComplete="username"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#041026] border border-sky-400/35 text-xs font-mono text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-sky-200 mb-1">
                      Password
                    </label>
                    <input
                      required
                      type="password"
                      value={recPassword}
                      onChange={e => setRecPassword(e.target.value)}
                      placeholder={`Enter password (default: ${DEFAULT_ROLE_PASSWORD})`}
                      autoComplete="current-password"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#041026] border border-sky-400/35 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                    />
                  </div>

                  {receptionAccounts.length === 0 ? (
                    <p className="text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-400/30 rounded-xl p-2.5 leading-snug">
                      No Reception staff UIDs have been generated yet. Sign in to <strong>Manager → Reception Staff UIDs</strong> to issue unique front desk UIDs (default password: <strong>{DEFAULT_ROLE_PASSWORD}</strong>).
                    </p>
                  ) : (
                    <p className="text-[11px] text-sky-200/85 bg-sky-500/10 border border-sky-400/25 rounded-xl p-2.5 leading-snug">
                      Sign in with your generated <strong>M2-REC UID</strong> and password (default: <strong>{DEFAULT_ROLE_PASSWORD}</strong>).
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowReceptionLogin(false)}
                      className="h-9 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      data-role-login-btn="reception"
                      disabled={recBusy}
                      className="h-9 px-5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] border border-[#1e3a8a] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                      <span>{recBusy ? 'Verifying...' : 'Sign In'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleReceptionForceChangeSubmit} className="space-y-3">
                  <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-400/35 text-[11px] text-sky-100 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-sky-300 flex-shrink-0" />
                    <span>
                      Verified for branch <strong>{recVerifiedBranch}</strong>. Set a permanent password to continue.
                    </span>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-sky-200 mb-1">
                      New Permanent Password
                    </label>
                    <input
                      required
                      type="password"
                      value={recNewPassword}
                      onChange={e => setRecNewPassword(e.target.value)}
                      placeholder="Min 8 chars, A-z, 0-9, symbol"
                      autoComplete="new-password"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#041026] border border-sky-400/35 text-xs text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-sky-200 mb-1">
                      Confirm New Password
                    </label>
                    <input
                      required
                      type="password"
                      value={recConfirmPassword}
                      onChange={e => setRecConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      autoComplete="new-password"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#041026] border border-sky-400/35 text-xs text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                    />
                  </div>
                  <button
                    type="submit"
                    data-role-login-btn="reception"
                    disabled={recBusy}
                    className="w-full h-9 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] border border-[#1e3a8a] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                  >
                    {recBusy ? 'Saving...' : 'Update Password & Open Reception Desk'}
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Super Admin Private Password Verification Modal */}
      <AnimatePresence>
        {showAdminPasswordModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => {
              if (!adminPwdBusy) setShowAdminPasswordModal(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-[#1c1604] border-2 border-[#facc15]/80 shadow-[0_0_45px_rgba(250,204,21,0.3)] p-5 sm:p-6 space-y-4 text-white"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#facc15] text-[#1a1400] flex items-center justify-center flex-shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-black">Super Admin Sign-In</h3>
                    <p className="text-[11px] text-amber-200/85">
                      Enter your private Super Admin password
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAdminPasswordModal(false)}
                  aria-label="Close super admin sign in"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {adminPwdError && (
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-100 text-xs">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-300" />
                  <span>{adminPwdError}</span>
                </div>
              )}

              <form onSubmit={handleAdminPasswordSubmit} className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-200 mb-1">
                    Super Admin Password
                  </label>
                  <input
                    required
                    autoFocus
                    type="password"
                    value={adminPwdInput}
                    onChange={e => setAdminPwdInput(e.target.value)}
                    placeholder="Enter your private password"
                    autoComplete="current-password"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0e0b02] border border-[#facc15]/45 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#facc15]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAdminPasswordModal(false)}
                    className="h-9 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    data-role-login-btn="super_admin"
                    disabled={adminPwdBusy}
                    className="h-9 px-5 rounded-xl bg-[#facc15] hover:bg-[#eab308] border border-[#ca8a04] text-[#1a1400] text-xs font-extrabold cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
                  >
                    <span>{adminPwdBusy ? 'Verifying...' : 'Unlock Super Admin'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
