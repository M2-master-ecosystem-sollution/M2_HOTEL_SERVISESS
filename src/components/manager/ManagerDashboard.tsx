import React, { useMemo, useState, lazy, Suspense } from 'react';
import {
  BedDouble,
  CheckCircle2,
  Users,
  LogIn,
  LogOut,
  Clock,
  Wallet,
  TrendingUp,
  Utensils,
  Sparkles,
  CalendarCheck,
  BarChart3,
  ShieldCheck,
  Lock,
  Building2,
  UserCheck,
  Activity,
  Award,
  Check,
  X,
  Download,
  KeyRound,
  Flower2,
  ConciergeBell,
  Plus,
  Trash2,
  CreditCard,
  AlertCircle,
  CheckSquare,
  Pencil,
  MapPin
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { StaffCategory, StaffMember } from '../../types';
import { LoadingFallback } from '../common/LoadingFallback';
import { MANAGER_PERMISSION_SUMMARY, validatePasswordStrength } from '../../services/managerAuthService';
import { useUas } from '../../context/UasContext';
import { computeHotelMetrics, filterByHotelScope } from '../../utils/hotelMetrics';
import { LanguagePreferenceCard } from '../common/LanguagePreferenceCard';
import { HotelRenameAndDetailsCard } from '../common/HotelRenameAndDetailsCard';

const RoomGalleryView = lazy(() =>
  import('../gallery/RoomGalleryView').then((m) => ({ default: m.RoomGalleryView }))
);
const StaffAttendanceAndRosterPanel = lazy(() =>
  import('../common/StaffAttendanceAndRosterPanel').then((m) => ({
    default: m.StaffAttendanceAndRosterPanel
  }))
);
const ReceptionReservationsSection = lazy(() =>
  import('../reception/ReceptionReservationsSection').then((m) => ({
    default: m.ReceptionReservationsSection,
  }))
);
const ReceptionPaymentsAndReceipts = lazy(() =>
  import('../reception/ReceptionPaymentsAndReceipts').then((m) => ({
    default: m.ReceptionPaymentsAndReceipts,
  }))
);
const ReceptionServicesSection = lazy(() =>
  import('../reception/ReceptionServicesSection').then((m) => ({
    default: m.ReceptionServicesSection,
  }))
);
const ReceptionCommunicationSection = lazy(() =>
  import('../reception/ReceptionCommunicationSection').then((m) => ({
    default: m.ReceptionCommunicationSection,
  }))
);
const HousekeepingBoard = lazy(() =>
  import('../common/HousekeepingBoard').then((m) => ({ default: m.HousekeepingBoard }))
);
const ReportsView = lazy(() =>
  import('../reports/ReportsView').then((m) => ({ default: m.ReportsView }))
);
const ManagerReceptionAccounts = lazy(() =>
  import('./ManagerReceptionAccounts').then((m) => ({ default: m.ManagerReceptionAccounts }))
);
const ManagerStaffPayments = lazy(() =>
  import('./ManagerStaffPayments').then((m) => ({ default: m.ManagerStaffPayments }))
);
const HotelSchedulesManager = lazy(() =>
  import('../common/HotelSchedulesManager').then((m) => ({ default: m.HotelSchedulesManager }))
);
const OrgSubscriptionView = lazy(() =>
  import('../subscription/OrgSubscriptionView').then((m) => ({ default: m.OrgSubscriptionView }))
);
const SubscriptionRecoveryPortal = lazy(() =>
  import('../subscription/SubscriptionRecoveryPortal').then((m) => ({
    default: m.SubscriptionRecoveryPortal,
  }))
);

interface ManagerDashboardProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

type StaffSubTab = 'staff_list' | 'reception' | 'activity' | 'attendance' | 'performance' | 'duty';
type ReportSubTab = 'daily' | 'revenue' | 'occupancy' | 'booking' | 'staff' | 'analytics';

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({ activeTab, setActiveTab }) => {
  const {
    authenticatedManager,
    branches,
    selectedBranch,
    rooms,
    bookings,
    payments,
    orders,
    staff,
    staffAttendance,
    auditLogs,
    recordStaffAttendance,
    addStaffMember,
    updateStaffMember,
    deleteStaffMember,
    payStaffMember,
    changeManagerPassword,
    setPendingServiceFilter,
    formatCurrency,
    triggerExport
  } = useApp();
  const { showToast } = useToast();
  const { summary: uasSummary } = useUas();

  // Strict Single-Hotel Isolation: Manager ONLY sees their own assigned hotel
  const scopedBranch =
    authenticatedManager?.branch ||
    (selectedBranch !== 'All Branches' ? selectedBranch : branches[0]?.name || 'M2 Grand Victoria (Lagos Island)');
  const isBranchLocked = true;

  const [staffSubTab, setStaffSubTab] = useState<StaffSubTab>('staff_list');
  const [selectedStaffCategory, setSelectedStaffCategory] = useState<string>('All');
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [editStaffForm, setEditStaffForm] = useState({
    name: '',
    role: '',
    category: 'Receptionist' as StaffCategory,
    email: '',
    phone: '',
    whatsapp: '',
    address: '',
    nextOfKinName: '',
    nextOfKinPhone: '',
    bankName: 'Zenith Bank',
    accountNumber: '',
    accountName: '',
    bvn: '',
    nin: '',
    monthlySalary: 350000,
    status: 'on_duty' as StaffMember['status']
  });
  const [staffForm, setStaffForm] = useState({
    name: '',
    role: '',
    category: 'Receptionist' as StaffCategory,
    email: '',
    phone: '',
    address: '',
    accountNumber: '',
    bankName: 'Zenith Bank',
    accountName: '',
    bvn: '',
    nin: '',
    monthlySalary: 350000,
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80'
  });
  const [reportSubTab, setReportSubTab] = useState<ReportSubTab>('daily');
  const [guestSearch, setGuestSearch] = useState('');

  const availableCategories: StaffCategory[] = [
    'Receptionist',
    'Cleaners',
    'Kitchen Workers',
    'Gate Manager/Security',
    'Admin',
    'Drivers',
    'Laundry Workers'
  ];

  // Manager password change state
  const [pwdForm, setPwdForm] = useState({ current: '', next: '', confirm: '' });
  const [pwdBusy, setPwdBusy] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);
  const currentMonthPrefix = todayIso.slice(0, 7);

  // Scoped datasets strictly honoring branch isolation via isSameHotel
  const branchRooms = useMemo(
    () => filterByHotelScope(rooms, scopedBranch),
    [rooms, scopedBranch]
  );

  const branchBookings = useMemo(
    () => filterByHotelScope(bookings, scopedBranch),
    [bookings, scopedBranch]
  );

  const branchPayments = useMemo(
    () => filterByHotelScope(payments, scopedBranch),
    [payments, scopedBranch]
  );

  const branchOrders = useMemo(
    () => filterByHotelScope(orders, scopedBranch),
    [orders, scopedBranch]
  );

  const branchStaff = useMemo(
    () => filterByHotelScope(staff, scopedBranch),
    [staff, scopedBranch]
  );

  const branchLogs = useMemo(
    () => filterByHotelScope(auditLogs, scopedBranch).slice(0, 30),
    [auditLogs, scopedBranch]
  );

  const branchAttendance = useMemo(
    () => filterByHotelScope(staffAttendance, scopedBranch),
    [staffAttendance, scopedBranch]
  );

  const receptionStaff = useMemo(
    () => branchStaff.filter(s => s.category === 'Receptionist' || s.role.toLowerCase().includes('reception')),
    [branchStaff]
  );

  const filteredBranchStaff = useMemo(
    () =>
      selectedStaffCategory === 'All'
        ? branchStaff
        : branchStaff.filter(s => s.category === selectedStaffCategory),
    [branchStaff, selectedStaffCategory]
  );

  const handleAddStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffForm.name.trim() || !staffForm.accountNumber.trim()) {
      showToast('Please provide staff name and NUBAN account number.', 'error');
      return;
    }
    addStaffMember({
      ...staffForm,
      name: staffForm.name.trim(),
      role: staffForm.role.trim() || staffForm.category,
      accountName: staffForm.accountName.trim() || staffForm.name.trim(),
      branch: scopedBranch,
      status: 'on_duty',
      rating: 5.0,
      payrollStatus: 'pending'
    });
    showToast(`Added ${staffForm.name.trim()} to ${scopedBranch} staff list.`, 'success');
    setShowAddStaffModal(false);
    setStaffForm({
      name: '',
      role: '',
      category: 'Receptionist',
      email: '',
      phone: '',
      address: '',
      accountNumber: '',
      bankName: 'Zenith Bank',
      accountName: '',
      bvn: '',
      nin: '',
      monthlySalary: 350000,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80'
    });
  };

  const openEditStaffModal = (member: StaffMember) => {
    setEditingStaff(member);
    setEditStaffForm({
      name: member.name || '',
      role: member.role || member.category || '',
      category: member.category,
      email: member.email || '',
      phone: member.phone || '',
      whatsapp: member.whatsapp || '',
      address: member.address || '',
      nextOfKinName: member.nextOfKinName || '',
      nextOfKinPhone: member.nextOfKinPhone || '',
      bankName: member.bankName || 'Zenith Bank',
      accountNumber: member.accountNumber || '',
      accountName: member.accountName || member.name || '',
      bvn: member.bvn || '',
      nin: member.nin || '',
      monthlySalary: member.monthlySalary || 0,
      status: member.status || 'on_duty'
    });
  };

  const handleSaveEditStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    if (!editStaffForm.name.trim()) {
      showToast('Staff name is required.', 'error');
      return;
    }
    updateStaffMember(editingStaff.id, {
      name: editStaffForm.name.trim(),
      role: editStaffForm.role.trim() || editStaffForm.category,
      category: editStaffForm.category,
      email: editStaffForm.email.trim(),
      phone: editStaffForm.phone.trim(),
      whatsapp: editStaffForm.whatsapp.trim(),
      address: editStaffForm.address.trim(),
      nextOfKinName: editStaffForm.nextOfKinName.trim(),
      nextOfKinPhone: editStaffForm.nextOfKinPhone.trim(),
      bankName: editStaffForm.bankName.trim(),
      accountNumber: editStaffForm.accountNumber.trim(),
      accountName: editStaffForm.accountName.trim() || editStaffForm.name.trim(),
      bvn: editStaffForm.bvn.trim(),
      nin: editStaffForm.nin.trim(),
      monthlySalary: Number(editStaffForm.monthlySalary) || 0,
      status: editStaffForm.status
    });
    showToast(`Updated profile, address & bank details for ${editStaffForm.name.trim()}.`, 'success');
    setEditingStaff(null);
  };

  // ---- HOTEL & FINANCIAL OVERVIEW (Single Source of Truth — zero fallbacks or double-counting) ----
  const hotelMetrics = useMemo(
    () =>
      computeHotelMetrics({
        rooms,
        bookings,
        payments,
        orders,
        staff,
        branchScope: scopedBranch,
        todayIso
      }),
    [rooms, bookings, payments, orders, staff, scopedBranch, todayIso]
  );

  const totalRooms = hotelMetrics.totalRooms;
  const availableRooms = hotelMetrics.availableRooms;
  const occupiedRooms = hotelMetrics.occupiedRooms;
  const notOccupiedRooms = hotelMetrics.unoccupiedRooms;
  const reservedRooms = hotelMetrics.reservedRooms;
  const paidRooms = hotelMetrics.paidRooms;
  const unpaidRooms = hotelMetrics.unpaidRooms;
  const totalBookedCount = hotelMetrics.totalBookedCount;
  const currentGuests = hotelMetrics.checkedInCount;
  const todaysCheckIns = hotelMetrics.checkedInBookingsCount;
  const todaysCheckOuts = hotelMetrics.checkedOutBookingsCount;
  const pendingBookings = hotelMetrics.pendingBookingsCount;

  const todaysRevenue = hotelMetrics.todaysRevenue;
  const monthlyRevenue = hotelMetrics.monthlyRevenue;
  const pendingPayments = hotelMetrics.pendingPaymentsAmount;
  const bookingRevenue = hotelMetrics.bookingRevenue;
  const diningRevenue = hotelMetrics.diningRevenue;
  const serviceRevenue = hotelMetrics.serviceRevenue;

  const occupancyPct = hotelMetrics.occupancyPct;

  // Unique guest directory built from branch bookings
  const branchGuests = useMemo(() => {
    const q = guestSearch.trim().toLowerCase();
    return branchBookings
      .filter(
        b =>
          !q ||
          b.guestName.toLowerCase().includes(q) ||
          b.roomNumber.toLowerCase().includes(q) ||
          b.guestPhone.toLowerCase().includes(q) ||
          b.guestEmail.toLowerCase().includes(q)
      )
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [branchBookings, guestSearch]);

  const handleOpenServiceCategory = (filter: 'Restaurant' | 'Spa' | 'all') => {
    setPendingServiceFilter(filter);
    setActiveTab('services');
  };

  const handleManagerPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authenticatedManager) {
      showToast('Sign in with a Manager UID account to change its password.', 'info');
      return;
    }
    if (pwdForm.next !== pwdForm.confirm) {
      showToast('New password and confirmation do not match.', 'error');
      return;
    }
    const strength = validatePasswordStrength(pwdForm.next);
    if (!strength.valid) {
      showToast(strength.errors[0], 'error');
      return;
    }
    setPwdBusy(true);
    try {
      const res = await changeManagerPassword(authenticatedManager.uid, pwdForm.current, pwdForm.next, false);
      if (res.ok) {
        showToast('Password updated securely with PBKDF2-SHA256.', 'success');
        setPwdForm({ current: '', next: '', confirm: '' });
      } else {
        showToast(res.error || 'Password update failed.', 'error');
      }
    } finally {
      setPwdBusy(false);
    }
  };

  // Enforce UAS restriction for ONLY the organization administrator (Manager) before ANY tab renders.
  // Reception, Guest/User, and all hotel data remain untouched and accessible.
  if (uasSummary?.restriction?.restricted) {
    return (
      <Suspense fallback={<LoadingFallback label="Loading subscription portal..." />}>
        <SubscriptionRecoveryPortal />
      </Suspense>
    );
  }

  if (activeTab === 'subscription') {
    return (
      <Suspense fallback={<LoadingFallback label="Loading subscription..." />}>
        <OrgSubscriptionView />
      </Suspense>
    );
  }

  // Delegate reused operational modules cleanly
  if (activeTab === 'room_gallery') {
    return (
      <Suspense fallback={<LoadingFallback label="Loading gallery..." />}>
        <RoomGalleryView />
      </Suspense>
    );
  }
  if (activeTab === 'attendance_roster') {
    return (
      <Suspense fallback={<LoadingFallback label="Loading attendance & roster..." />}>
        <StaffAttendanceAndRosterPanel mode="manager" initialSection="roster" />
      </Suspense>
    );
  }
  if (activeTab === 'schedules') {
    return (
      <Suspense fallback={<LoadingFallback label="Loading schedules..." />}>
        <HotelSchedulesManager mode="staff" />
      </Suspense>
    );
  }
  if (activeTab === 'reservations' || activeTab === 'check_in' || activeTab === 'check_out') {
    return (
      <Suspense fallback={<LoadingFallback label="Loading reservations..." />}>
        <ReceptionReservationsSection />
      </Suspense>
    );
  }
  if (activeTab === 'housekeeping') {
    return (
      <Suspense fallback={<LoadingFallback label="Loading housekeeping..." />}>
        <HousekeepingBoard />
      </Suspense>
    );
  }
  if (activeTab === 'payments') {
    return (
      <Suspense fallback={<LoadingFallback label="Loading payments..." />}>
        <ReceptionPaymentsAndReceipts />
      </Suspense>
    );
  }
  if (activeTab === 'services') {
    return (
      <Suspense fallback={<LoadingFallback label="Loading services..." />}>
        <ReceptionServicesSection />
      </Suspense>
    );
  }

  if (activeTab === 'reception_accounts') {
    return (
      <Suspense fallback={<LoadingFallback label="Loading reception accounts..." />}>
        <ManagerReceptionAccounts />
      </Suspense>
    );
  }
  if (activeTab === 'staff_payments') {
    return (
      <Suspense fallback={<LoadingFallback label="Loading payroll..." />}>
        <ManagerStaffPayments />
      </Suspense>
    );
  }
  if (activeTab === 'support_center' || activeTab === 'communication') {
    return (
      <Suspense fallback={<LoadingFallback label="Loading messages..." />}>
        <ReceptionCommunicationSection />
      </Suspense>
    );
  }

  const uasAccess = uasSummary?.access;
  const showUasBanner =
    uasAccess &&
    (uasAccess.isRegistrationPeriod || uasAccess.isGracePeriod || uasAccess.isExpiringSoon);

  return (
    <div className="space-y-6">
      {showUasBanner && (
        <div
          className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
            uasAccess.isGracePeriod
              ? 'bg-red-500/10 border-red-500/40 text-red-100'
              : 'bg-amber-500/10 border-amber-500/40 text-amber-100'
          }`}
        >
          <div className="space-y-0.5 text-xs">
            <p className="font-extrabold uppercase tracking-wider">
              {uasAccess.isGracePeriod
                ? `Grace Period — ${uasAccess.graceDaysRemaining} day(s) remaining`
                : uasAccess.isRegistrationPeriod
                  ? `Registration Period — ${uasAccess.registrationDaysRemaining} day(s) remaining`
                  : `Annual Subscription expiring in ${uasAccess.daysRemaining} day(s)`}
            </p>
            <p className="opacity-85">
              {uasAccess.isGracePeriod
                ? 'Your annual subscription has expired. Renew via manual bank transfer before grace ends to avoid admin restriction.'
                : 'Submit your manual bank transfer payment for Super Admin activation before the period ends.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('subscription')}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0b0f14] text-xs font-black whitespace-nowrap"
          >
            Open Subscription
          </button>
        </div>
      )}
      {/* ================================================================= */}
      {/* 1. MANAGER EXECUTIVE HOME SCREEN                                  */}
      {/* ================================================================= */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Executive Banner */}
          <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#061835] via-[#0c2d57] to-[#0f766e]/85 border border-[#22d3ee]/45 text-white shadow-[0_12px_40px_rgba(15,118,110,0.28)]">
            <div className="pointer-events-none absolute -top-20 -right-12 w-72 h-72 rounded-full bg-[#22d3ee]/18 blur-3xl" />
            <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#22d3ee]/20 border border-[#22d3ee]/50 text-[#a5f3fc] text-[10px] font-extrabold uppercase tracking-wider">
                    <TrendingUp className="w-3.5 h-3.5" />
                    Manager Operations Command
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/25 text-white text-[10px] font-bold">
                    {isBranchLocked ? <Lock className="w-3 h-3 text-amber-300" /> : <Building2 className="w-3 h-3 text-[#67e8f9]" />}
                    <span>{scopedBranch}</span>
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Welcome back, {authenticatedManager?.fullName || 'Branch Manager'}
                </h1>
                <p className="text-xs sm:text-sm text-[#cffafe] leading-relaxed">
                  Real-time operational oversight for rooms, guests, Reception staff, housekeeping, dining, spa, services, and branch revenue reports.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="px-4 py-2.5 rounded-2xl bg-black/25 border border-white/20 text-center min-w-[100px]">
                  <span className="text-[10px] uppercase tracking-wider text-cyan-200 font-bold block">Occupancy</span>
                  <span className="text-xl font-black text-white">{occupancyPct}%</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('reception_accounts')}
                  className="px-4 py-2.5 rounded-2xl bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#041026] font-black text-xs flex items-center gap-1.5 shadow-lg cursor-pointer transition whitespace-nowrap"
                >
                  <KeyRound className="w-4 h-4 flex-shrink-0" />
                  <span>Generate Reception UID</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('staff_payments')}
                  className="px-4 py-2.5 rounded-2xl bg-[#facc15] hover:bg-[#eab308] text-[#1a1400] font-black text-xs flex items-center gap-1.5 shadow-lg cursor-pointer transition whitespace-nowrap"
                >
                  <Wallet className="w-4 h-4 flex-shrink-0" />
                  <span>Staff Salary Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reports')}
                  className="px-4 py-2.5 rounded-2xl bg-[#22d3ee] hover:bg-[#06b6d4] text-[#041026] font-black text-xs flex items-center gap-1.5 shadow-lg cursor-pointer transition whitespace-nowrap"
                >
                  <BarChart3 className="w-4 h-4 flex-shrink-0" />
                  <span>Open Reports</span>
                </button>
              </div>
            </div>
          </div>

          {/* AI Operational Analysis Banner (moved from Super Admin Dashboard) */}
          <div className="p-4 sm:p-5 rounded-3xl bg-[#f0f6f1] dark:bg-[#1e2c21] border border-[#0f766e]/40 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
              <div className="p-2.5 rounded-2xl bg-[#0f766e] text-white flex-shrink-0">
                <Sparkles className="w-5 h-5 text-[#99f6e4]" />
              </div>
              <div className="text-xs min-w-0">
                <span className="font-extrabold text-[#0f766e] dark:text-[#99f6e4] block">AI Operational Analysis</span>
                <p className="text-[#2c332d] dark:text-[#ede8e0] mt-0.5 break-words">
                  Occupancy is at <span className="font-bold">{occupancyPct}%</span> with {availableRooms} unit(s) ready for instant guest check-in and {branchStaff.length} staff assigned to <strong>{scopedBranch}</strong>.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="text-xs font-extrabold text-[#0f766e] dark:text-[#99f6e4] whitespace-nowrap">
                Gross: {formatCurrency(monthlyRevenue)}
              </span>
              <button
                type="button"
                onClick={() => triggerExport(`${scopedBranch} Operational Summary`, 'CSV', branchRooms)}
                className="px-3 py-1.5 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" /> Export Report
              </button>
            </div>
          </div>

          {/* HOTEL OVERVIEW & ROOM STATUS (12 Metrics incl. all moved from Super Admin) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-cyan-200/80">
                Source of Truth Operational Metrics
              </h2>
              <span className="text-[11px] font-bold text-teal-600 dark:text-cyan-300 flex items-center gap-1.5 truncate max-w-full">
                <span className="w-2 h-2 rounded-full bg-teal-500 animate-ping" />
                {scopedBranch}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
              {[
                { label: 'Total Rooms', value: totalRooms, icon: BedDouble, accent: 'text-sky-600 dark:text-sky-400' },
                { label: 'Available Rooms', value: availableRooms, icon: CheckCircle2, accent: 'text-emerald-600 dark:text-emerald-400' },
                { label: 'Occupied Rooms', value: occupiedRooms, icon: Building2, accent: 'text-rose-600 dark:text-rose-400' },
                { label: 'Not Occupied', value: notOccupiedRooms, icon: CheckCircle2, accent: 'text-teal-600 dark:text-teal-400' },
                { label: 'Total Reserved', value: reservedRooms, icon: CheckSquare, accent: 'text-orange-600 dark:text-orange-400' },
                { label: 'Total Booked', value: totalBookedCount, icon: CalendarCheck, accent: 'text-indigo-600 dark:text-indigo-400' },
                { label: 'Rooms Paid', value: paidRooms, icon: CreditCard, accent: 'text-emerald-600 dark:text-emerald-400' },
                { label: 'Total Not Paid', value: unpaidRooms, icon: AlertCircle, accent: 'text-amber-600 dark:text-amber-400' },
                { label: 'Current Guests', value: currentGuests, icon: Users, accent: 'text-teal-600 dark:text-teal-400' },
                { label: "Today's Check-ins", value: todaysCheckIns, icon: LogIn, accent: 'text-indigo-600 dark:text-indigo-400' },
                { label: "Today's Check-outs", value: todaysCheckOuts, icon: LogOut, accent: 'text-amber-600 dark:text-amber-400' },
                { label: 'Pending Bookings', value: pendingBookings, icon: Clock, accent: 'text-orange-600 dark:text-orange-400' }
              ].map(card => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    className="p-3.5 sm:p-4 rounded-2xl bg-white/95 dark:bg-[#0b1f3b]/85 border border-slate-200 dark:border-cyan-500/25 shadow-sm backdrop-blur-md space-y-1.5 min-w-0 overflow-hidden"
                  >
                    <div className="flex items-start justify-between gap-1.5 min-w-0">
                      <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-300 leading-tight break-words min-w-0">
                        {card.label}
                      </span>
                      <Icon className={`w-4 h-4 flex-shrink-0 ${card.accent}`} />
                    </div>
                    <div className="text-2xl font-black text-slate-900 dark:text-white">{card.value}</div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* BRANCH REAL-TIME STATUS TABLE (moved from Super Admin Dashboard) */}
          <section className="p-4 sm:p-6 rounded-3xl bg-white/95 dark:bg-[#0b1f3b]/85 border border-slate-200 dark:border-cyan-500/25 shadow-md space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">Real-Time Property Status</h3>
                <p className="text-xs text-slate-500 dark:text-slate-300">Room occupancy, staff count, and live collections for your assigned hotel</p>
              </div>
              <button
                type="button"
                onClick={() => triggerExport('Hotel Real-Time Status', 'CSV', branchRooms)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 cursor-pointer flex-shrink-0 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 flex-shrink-0" /> Export CSV
              </button>
            </div>
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left text-xs min-w-[600px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300 font-bold uppercase text-[10px]">
                    <th className="py-3 px-3">Assigned Hotel</th>
                    <th className="py-3 px-3">Rooms (Occ / Total)</th>
                    <th className="py-3 px-3">Occupancy</th>
                    <th className="py-3 px-3">Daily Revenue (₦)</th>
                    <th className="py-3 px-3">Staff On-Duty</th>
                    <th className="py-3 px-3">PMS Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="hover:bg-slate-50 dark:hover:bg-white/5 transition">
                    <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">{scopedBranch}</td>
                    <td className="py-3 px-3 font-semibold text-slate-700 dark:text-slate-200">{occupiedRooms} / {totalRooms} Rooms</td>
                    <td className="py-3 px-3 font-bold text-[#0f766e] dark:text-teal-300">{occupancyPct}%</td>
                    <td className="py-3 px-3 font-extrabold text-emerald-600 dark:text-emerald-400">{formatCurrency(todaysRevenue)}</td>
                    <td className="py-3 px-3 font-bold text-amber-600 dark:text-amber-400">{branchStaff.length} Staff</td>
                    <td className="py-3 px-3">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-[10px] inline-flex items-center gap-1.5 w-max">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Live Connected
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* FINANCIAL OVERVIEW (6 Metrics) */}
          <section className="space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-cyan-200/80">
              Financial Overview
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {[
                { label: "Today's Revenue", value: formatCurrency(todaysRevenue), sub: 'Settled today in branch', icon: Wallet, border: 'border-emerald-500/40' },
                { label: 'Monthly Revenue', value: formatCurrency(monthlyRevenue), sub: 'Successful branch collections', icon: TrendingUp, border: 'border-cyan-500/40' },
                { label: 'Pending Payments', value: formatCurrency(pendingPayments), sub: 'Awaiting settlement', icon: Clock, border: 'border-amber-500/40' },
                { label: 'Booking Revenue', value: formatCurrency(bookingRevenue), sub: 'Paid reservations total', icon: CalendarCheck, border: 'border-sky-500/40' },
                { label: 'Dining Revenue', value: formatCurrency(diningRevenue), sub: 'Restaurant orders total', icon: Utensils, border: 'border-purple-500/40' },
                { label: 'Service Revenue', value: formatCurrency(serviceRevenue), sub: 'Spa, laundry & concierge', icon: Sparkles, border: 'border-teal-500/40' }
              ].map(card => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    className={`p-4 sm:p-5 rounded-2xl bg-white/95 dark:bg-[#0b1f3b]/85 border ${card.border} shadow-md backdrop-blur-md flex items-center justify-between gap-3 min-w-0 overflow-hidden`}
                  >
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-cyan-100/75 block truncate">
                        {card.label}
                      </span>
                      <div className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5 truncate">
                        {card.value}
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-300 block truncate">{card.sub}</span>
                    </div>
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-teal-600/15 dark:bg-cyan-400/15 text-teal-700 dark:text-cyan-300 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* HOTEL OPERATIONS SHORTCUTS */}
          <section className="space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-cyan-200/80">
              Hotel Operations & Supervision
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Staff Supervision', desc: `${receptionStaff.length} Reception • ${branchStaff.length} Total`, icon: UserCheck, onClick: () => setActiveTab('staff_management') },
                { label: 'Reception UID Generator', desc: 'Issue M2-REC logins', icon: KeyRound, onClick: () => setActiveTab('reception_accounts') },
                { label: 'Room Management', desc: `${totalRooms} branch rooms`, icon: BedDouble, onClick: () => setActiveTab('room_gallery') },
                { label: 'Schedules & Uploads', desc: 'Activities & hotel items', icon: Clock, onClick: () => setActiveTab('schedules') },
                { label: 'Booking Management', desc: `${branchBookings.length} records`, icon: CalendarCheck, onClick: () => setActiveTab('reservations') },
                { label: 'Guest Management', desc: `${branchGuests.length} guests`, icon: Users, onClick: () => setActiveTab('guests') },
                { label: 'Housekeeping', desc: 'Turnover & repair tickets', icon: Sparkles, onClick: () => setActiveTab('housekeeping') },
                { label: 'Dining Management', desc: 'Restaurant & room dining', icon: Utensils, onClick: () => handleOpenServiceCategory('Restaurant') },
                { label: 'Spa Management', desc: 'Wellness bookings', icon: Flower2, onClick: () => handleOpenServiceCategory('Spa') },
                { label: 'Hotel Services', desc: 'Laundry, pickup & tours', icon: ConciergeBell, onClick: () => handleOpenServiceCategory('all') }
              ].map(tile => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.label}
                    type="button"
                    onClick={tile.onClick}
                    className="group p-4 rounded-2xl bg-white/95 dark:bg-[#0b1f3b]/85 border border-slate-200 dark:border-cyan-500/25 hover:border-teal-500 dark:hover:border-cyan-400 text-left shadow-sm transition cursor-pointer space-y-2"
                  >
                    <div className="w-9 h-9 rounded-xl bg-teal-600/15 dark:bg-cyan-500/15 text-teal-700 dark:text-cyan-300 flex items-center justify-center group-hover:scale-105 transition">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">{tile.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-300">{tile.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* LIVE DUTY & ACTIVITY SPLIT */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-5 rounded-3xl bg-white/95 dark:bg-[#0b1f3b]/85 border border-slate-200 dark:border-cyan-500/25 shadow-md space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-teal-500" />
                  <span>Reception Staff Duty Status</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('staff_management')}
                  className="text-[11px] font-bold text-teal-600 dark:text-cyan-300 hover:underline cursor-pointer"
                >
                  Manage All
                </button>
              </div>
              <div className="space-y-2">
                {receptionStaff.slice(0, 5).map(member => (
                  <div key={member.id} className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img src={member.avatar} alt={member.name} className="w-8 h-8 rounded-lg object-cover flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{member.name}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-300 truncate">{member.role}</p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        member.status === 'on_duty'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : member.status === 'on_leave'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {member.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
                {receptionStaff.length === 0 && (
                  <p className="text-xs text-slate-500 py-4 text-center">No reception staff assigned to this branch yet.</p>
                )}
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-white/95 dark:bg-[#0b1f3b]/85 border border-slate-200 dark:border-cyan-500/25 shadow-md space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-500" />
                  <span>Recent Branch Activity</span>
                </h3>
                <span className="text-[10px] font-bold text-slate-400">Live log</span>
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                {branchLogs.slice(0, 6).map(log => (
                  <div key={log.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 text-xs">
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span className="font-mono text-[10px] font-bold text-teal-600 dark:text-cyan-300 truncate">{log.action}</span>
                      <span className="text-[10px] text-slate-400 flex-shrink-0 whitespace-nowrap">{log.timestamp}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 break-words">{log.details}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. STAFF LIST, ADD STAFF & SUPERVISION (Manager Exclusive)        */}
      {/* ================================================================= */}
      {activeTab === 'staff_management' && (
        <div className="space-y-5">
          <div className="p-5 rounded-3xl bg-gradient-to-r from-[#061835] to-[#0f766e] text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black flex items-center gap-2">
                <Users className="w-6 h-6 text-[#67e8f9]" />
                <span>Staff List & Supervision</span>
              </h2>
              <p className="text-xs text-[#cffafe] mt-0.5">
                Add hotel staff, manage Nigerian bank details, monitor duty, and process payroll strictly for <strong>{scopedBranch}</strong>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddStaffModal(true)}
                className="px-4 py-2 rounded-xl bg-[#facc15] hover:bg-[#eab308] text-[#1a1400] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4" /> Add Hotel Staff
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('staff_payments')}
                className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Wallet className="w-4 h-4" /> Payroll
              </button>
              <button
                type="button"
                onClick={() => triggerExport('Branch Staff List', 'CSV', branchStaff)}
                className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Export CSV
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'staff_list' as StaffSubTab, label: `Staff List (${branchStaff.length})`, icon: Users },
              { id: 'reception' as StaffSubTab, label: 'Reception Staff', icon: UserCheck },
              { id: 'duty' as StaffSubTab, label: 'Staff Duty Monitoring', icon: Clock },
              { id: 'attendance' as StaffSubTab, label: 'Staff Attendance', icon: CheckCircle2 },
              { id: 'performance' as StaffSubTab, label: 'Staff Performance', icon: Award },
              { id: 'activity' as StaffSubTab, label: 'Staff Activity', icon: Activity }
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStaffSubTab(tab.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                    staffSubTab === tab.id
                      ? 'bg-[#0f766e] text-white shadow-md'
                      : 'bg-white dark:bg-[#0b1f3b] border border-slate-200 dark:border-cyan-500/25 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {staffSubTab === 'staff_list' && (
            <div className="space-y-4">
              {/* Category Filter Bar */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedStaffCategory('All')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    selectedStaffCategory === 'All'
                      ? 'bg-[#0f766e] text-white'
                      : 'bg-white dark:bg-[#0b1f3b] text-slate-600 dark:text-slate-200 border border-slate-200 dark:border-cyan-500/25'
                  }`}
                >
                  All Roles ({branchStaff.length})
                </button>
                {availableCategories.map(cat => {
                  const cCount = branchStaff.filter(s => s.category === cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedStaffCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                        selectedStaffCategory === cat
                          ? 'bg-[#0f766e] text-white'
                          : 'bg-white dark:bg-[#0b1f3b] text-slate-600 dark:text-slate-200 border border-slate-200 dark:border-cyan-500/25'
                      }`}
                    >
                      {cat} ({cCount})
                    </button>
                  );
                })}
              </div>

              {filteredBranchStaff.length === 0 ? (
                <div className="p-10 rounded-3xl bg-white dark:bg-[#0b1f3b]/90 border border-dashed border-slate-300 dark:border-cyan-500/30 text-center space-y-3">
                  <Users className="w-10 h-10 mx-auto text-teal-500 opacity-70" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    No staff records yet for {scopedBranch}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddStaffModal(true)}
                    className="px-4 py-2 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Add First Hotel Staff
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredBranchStaff.map(member => (
                    <div key={member.id} className="p-5 rounded-3xl bg-white dark:bg-[#0b1f3b]/90 border border-slate-200 dark:border-cyan-500/25 shadow-sm space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img src={member.avatar} alt={member.name} className="w-12 h-12 rounded-2xl object-cover border border-teal-500/40 flex-shrink-0" />
                          <div className="min-w-0">
                            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white truncate">{member.name}</h4>
                            <span className="text-xs font-bold text-[#0f766e] dark:text-teal-300 block truncate">{member.category}</span>
                            <span className="text-[10px] text-slate-400 truncate block">{member.branch}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditStaffModal(member)}
                            className="p-1.5 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-[#0f766e] dark:text-teal-300 cursor-pointer"
                            title="Update Staff Address & Bank Details"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteStaffMember(member.id);
                              showToast(`Removed ${member.name} from staff list.`, 'info');
                            }}
                            className="p-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 cursor-pointer"
                            title="Delete Staff Member"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 space-y-1 text-xs">
                        <p className="text-slate-500 dark:text-slate-300"><span className="font-semibold text-slate-800 dark:text-white">Phone:</span> {member.phone || '—'}</p>
                        <p className="text-slate-500 dark:text-slate-300 truncate"><span className="font-semibold text-slate-800 dark:text-white">Email:</span> {member.email || '—'}</p>
                        <p className="text-slate-500 dark:text-slate-300 flex items-start gap-1">
                          <MapPin className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 flex-shrink-0 mt-0.5" />
                          <span className="break-words">
                            <span className="font-semibold text-slate-800 dark:text-white">Address:</span>{' '}
                            {member.address ? member.address : <span className="text-amber-600 dark:text-amber-400 italic">Not set — click Update</span>}
                          </span>
                        </p>
                        <p className="text-slate-500 dark:text-slate-300"><span className="font-semibold text-slate-800 dark:text-white">Bank:</span> {member.bankName || <span className="text-amber-600 italic">Missing</span>}</p>
                        <p className="text-slate-500 dark:text-slate-300"><span className="font-semibold text-slate-800 dark:text-white">Account:</span> <span className="font-mono font-bold text-slate-900 dark:text-white">{member.accountNumber || '—'}</span>{member.accountName ? ` (${member.accountName})` : ''}</p>
                        <p className="text-slate-500 dark:text-slate-300"><span className="font-semibold text-slate-800 dark:text-white">BVN:</span> <span className="font-mono">{member.bvn || '—'}</span> • <span className="font-semibold text-slate-800 dark:text-white">NIN:</span> <span className="font-mono">{member.nin || '—'}</span></p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Monthly Salary</span>
                          <span className="font-extrabold text-sm text-[#0f766e] dark:text-teal-300">{formatCurrency(member.monthlySalary)}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditStaffModal(member)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-teal-500/15 text-slate-700 dark:text-slate-200 font-bold text-[11px] cursor-pointer inline-flex items-center gap-1"
                          >
                            <Pencil className="w-3 h-3" /> Update
                          </button>
                          {member.payrollStatus !== 'paid' ? (
                            <button
                              type="button"
                              onClick={() => payStaffMember(member.id)}
                              className="px-3 py-1.5 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white font-bold text-xs cursor-pointer shadow-xs"
                            >
                              Pay Salary
                            </button>
                          ) : (
                            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Paid
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {(staffSubTab === 'reception' || staffSubTab === 'duty') && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {(staffSubTab === 'reception' ? receptionStaff : branchStaff).map(member => (
                <div key={member.id} className="p-4 rounded-2xl bg-white dark:bg-[#0b1f3b]/90 border border-slate-200 dark:border-cyan-500/25 shadow-sm space-y-3">
                  <div className="flex items-center gap-3">
                    <img src={member.avatar} alt={member.name} className="w-11 h-11 rounded-xl object-cover border border-teal-500/40" />
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{member.name}</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-300 truncate">{member.role} • {member.category}</p>
                      <p className="text-[10px] text-slate-400 truncate">{member.phone}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        member.status === 'on_duty'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : member.status === 'on_leave'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {member.status.replace('_', ' ')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => recordStaffAttendance(member.id, 'present', false)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer"
                      >
                        Check In
                      </button>
                      <button
                        type="button"
                        onClick={() => recordStaffAttendance(member.id, 'present', true)}
                        className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 hover:opacity-90 text-[10px] font-bold cursor-pointer"
                      >
                        Check Out
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {staffSubTab === 'attendance' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-2xl bg-teal-500/10 border border-teal-500/25">
                <p className="text-xs font-bold text-[#0f766e] dark:text-teal-200">
                  Manage live check-in/out logs, worked hours, punctuality, and weekly staff rosters posted to Reception.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('attendance_roster')}
                  className="px-3.5 py-2 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
                >
                  Open Full Attendance & Roster →
                </button>
              </div>
              <div className="p-5 rounded-3xl bg-white dark:bg-[#0b1f3b]/90 border border-slate-200 dark:border-cyan-500/25 shadow-md space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[640px]">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-white/10 text-[10px] font-extrabold uppercase text-slate-500">
                      <th className="py-2.5 px-3">Staff</th>
                      <th className="py-2.5 px-3">Department</th>
                      <th className="py-2.5 px-3">Date / Check-In</th>
                      <th className="py-2.5 px-3">Check-Out</th>
                      <th className="py-2.5 px-3 text-right">Mark Attendance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {branchStaff.map(member => {
                      const rec = branchAttendance.find(a => a.staffId === member.id && a.date === todayIso);
                      return (
                        <tr key={member.id}>
                          <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">{member.name}</td>
                          <td className="py-3 px-3 text-slate-500 dark:text-slate-300">{member.category}</td>
                          <td className="py-3 px-3 font-mono text-[11px]">{rec ? `${rec.date} ${rec.checkInTime}` : 'Not recorded'}</td>
                          <td className="py-3 px-3 font-mono text-[11px]">{rec?.checkOutTime || '—'}</td>
                          <td className="py-3 px-3">
                            <div className="flex items-center justify-end gap-1.5">
                              {(['present', 'late', 'on_leave', 'absent'] as const).map(st => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => recordStaffAttendance(member.id, st, false)}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase cursor-pointer ${
                                    rec?.status === st
                                      ? 'bg-teal-600 text-white'
                                      : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                                  }`}
                                >
                                  {st.replace('_', ' ')}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            </div>
          )}

          {staffSubTab === 'performance' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {branchStaff.map(member => (
                <div key={member.id} className="p-4 rounded-2xl bg-white dark:bg-[#0b1f3b]/90 border border-slate-200 dark:border-cyan-500/25 shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <h4 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{member.name}</h4>
                      <span className="text-[11px] text-slate-500 dark:text-slate-300">{member.category}</span>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-amber-400/20 text-amber-700 dark:text-amber-300 text-xs font-black">
                      ★ {member.rating.toFixed(1)}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-400"
                      style={{ width: `${Math.min(100, Math.round((member.rating / 5) * 100))}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-300 flex items-center justify-between">
                    <span>Duty: <strong className="uppercase">{member.status.replace('_', ' ')}</strong></span>
                    <span>Score: <strong>{Math.round((member.rating / 5) * 100)}%</strong></span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {staffSubTab === 'activity' && (
            <div className="p-5 rounded-3xl bg-white dark:bg-[#0b1f3b]/90 border border-slate-200 dark:border-cyan-500/25 shadow-md space-y-2.5">
              {branchLogs.map(log => (
                <div key={log.id} className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <span className="font-mono text-[10px] font-extrabold text-teal-600 dark:text-cyan-300 mr-2">{log.action}</span>
                    <span className="text-slate-700 dark:text-slate-200">{log.details}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap">{log.user} • {log.timestamp}</span>
                </div>
              ))}
            </div>
          )}

          {/* MODAL: ADD HOTEL STAFF (MANAGER EXCLUSIVE, SCOPED TO ASSIGNED HOTEL) */}
          {showAddStaffModal && (
            <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#0b1f3b] border border-slate-200 dark:border-cyan-500/30 shadow-2xl p-6 space-y-4 max-h-[90dvh] overflow-y-auto custom-scrollbar">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Add Hotel Staff Employee</h3>
                    <p className="text-[11px] text-[#0f766e] dark:text-teal-300 font-semibold">{scopedBranch}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddStaffModal(false)}
                    className="p-1.5 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleAddStaffSubmit} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={staffForm.name}
                      onChange={e => setStaffForm({ ...staffForm, name: e.target.value })}
                      placeholder="e.g. Amina Yusuf"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Staff Category</label>
                      <select
                        value={staffForm.category}
                        onChange={e => setStaffForm({ ...staffForm, category: e.target.value as StaffCategory })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      >
                        {availableCategories.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Assigned Hotel (Locked)</label>
                      <input
                        type="text"
                        readOnly
                        value={scopedBranch}
                        className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Phone Number</label>
                      <input
                        type="text"
                        required
                        value={staffForm.phone}
                        onChange={e => setStaffForm({ ...staffForm, phone: e.target.value })}
                        placeholder="+234 802 333 4455"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Email</label>
                      <input
                        type="email"
                        required
                        value={staffForm.email}
                        onChange={e => setStaffForm({ ...staffForm, email: e.target.value })}
                        placeholder="staff@m2hotels.com"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Home Address</label>
                    <input
                      type="text"
                      value={staffForm.address}
                      onChange={e => setStaffForm({ ...staffForm, address: e.target.value })}
                      placeholder="Street, Area, LGA & State"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Account Name (Optional)</label>
                    <input
                      type="text"
                      value={staffForm.accountName}
                      onChange={e => setStaffForm({ ...staffForm, accountName: e.target.value })}
                      placeholder="Matches bank account name"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Nigerian Bank Name</label>
                      <select
                        value={staffForm.bankName}
                        onChange={e => setStaffForm({ ...staffForm, bankName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      >
                        <option value="Zenith Bank">Zenith Bank</option>
                        <option value="GTBank">GTBank (Guaranty Trust)</option>
                        <option value="First Bank of Nigeria">First Bank</option>
                        <option value="Access Bank">Access Bank</option>
                        <option value="UBA">United Bank for Africa (UBA)</option>
                        <option value="Stanbic IBTC">Stanbic IBTC</option>
                        <option value="Fidelity Bank">Fidelity Bank</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Account Number (NUBAN)</label>
                      <input
                        type="text"
                        required
                        maxLength={10}
                        value={staffForm.accountNumber}
                        onChange={e => setStaffForm({ ...staffForm, accountNumber: e.target.value })}
                        placeholder="0123456789"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">BVN (11 digits)</label>
                      <input
                        type="text"
                        maxLength={11}
                        value={staffForm.bvn}
                        onChange={e => setStaffForm({ ...staffForm, bvn: e.target.value })}
                        placeholder="22345678901"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">NIN (11 digits)</label>
                      <input
                        type="text"
                        maxLength={11}
                        value={staffForm.nin}
                        onChange={e => setStaffForm({ ...staffForm, nin: e.target.value })}
                        placeholder="98765432101"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Monthly Salary (₦ NGN)</label>
                    <input
                      type="number"
                      required
                      value={staffForm.monthlySalary}
                      onChange={e => setStaffForm({ ...staffForm, monthlySalary: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-2xl bg-[#0f766e] hover:bg-[#115e59] text-white font-bold text-xs cursor-pointer shadow-md mt-2"
                  >
                    Save Staff Record to {scopedBranch}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* MODAL: UPDATE STAFF ADDRESS, BANK DETAILS & PAYROLL PROFILE (MANAGER) */}
          {editingStaff && (
            <div
              className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={e => {
                if (e.target === e.currentTarget) setEditingStaff(null);
              }}
            >
              <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-[#0b1f3b] border border-slate-200 dark:border-cyan-500/30 shadow-2xl p-6 space-y-4 max-h-[90dvh] overflow-y-auto custom-scrollbar">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                      <Pencil className="w-4 h-4 text-[#0f766e] dark:text-teal-300" />
                      <span>Update Staff Details &amp; Payroll Profile</span>
                    </h3>
                    <p className="text-[11px] text-[#0f766e] dark:text-teal-300 font-semibold">
                      {editingStaff.name} • {scopedBranch}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingStaff(null)}
                    className="p-1.5 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveEditStaff} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={editStaffForm.name}
                        onChange={e => setEditStaffForm(p => ({ ...p, name: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Role / Category</label>
                      <select
                        value={editStaffForm.category}
                        onChange={e => setEditStaffForm(p => ({ ...p, category: e.target.value as StaffCategory }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      >
                        {availableCategories.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Phone</label>
                      <input
                        type="text"
                        value={editStaffForm.phone}
                        onChange={e => setEditStaffForm(p => ({ ...p, phone: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">WhatsApp</label>
                      <input
                        type="text"
                        value={editStaffForm.whatsapp}
                        onChange={e => setEditStaffForm(p => ({ ...p, whatsapp: e.target.value }))}
                        placeholder="+234..."
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Duty Status</label>
                      <select
                        value={editStaffForm.status}
                        onChange={e => setEditStaffForm(p => ({ ...p, status: e.target.value as StaffMember['status'] }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      >
                        <option value="on_duty">On Duty</option>
                        <option value="off_duty">Off Duty</option>
                        <option value="on_leave">On Leave</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Email</label>
                    <input
                      type="email"
                      value={editStaffForm.email}
                      onChange={e => setEditStaffForm(p => ({ ...p, email: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#0f766e]" /> Home Address (for Complete Payroll Record)
                    </label>
                    <textarea
                      rows={2}
                      value={editStaffForm.address}
                      onChange={e => setEditStaffForm(p => ({ ...p, address: e.target.value }))}
                      placeholder="Full residential address, LGA, City & State"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>

                  <div className="p-3.5 rounded-2xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-3">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0f766e] dark:text-teal-300 flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5" /> Bank &amp; Payroll Details
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Bank Name</label>
                        <input
                          type="text"
                          list="ng-bank-options"
                          value={editStaffForm.bankName}
                          onChange={e => setEditStaffForm(p => ({ ...p, bankName: e.target.value }))}
                          placeholder="e.g. Zenith Bank"
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                        />
                        <datalist id="ng-bank-options">
                          <option value="Zenith Bank" />
                          <option value="GTBank" />
                          <option value="First Bank of Nigeria" />
                          <option value="Access Bank" />
                          <option value="UBA" />
                          <option value="Stanbic IBTC" />
                          <option value="Fidelity Bank" />
                          <option value="FCMB" />
                          <option value="OPay" />
                          <option value="PalmPay" />
                          <option value="Kuda Bank" />
                        </datalist>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Account Number (NUBAN)</label>
                        <input
                          type="text"
                          maxLength={10}
                          value={editStaffForm.accountNumber}
                          onChange={e => setEditStaffForm(p => ({ ...p, accountNumber: e.target.value }))}
                          placeholder="0123456789"
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Account Name</label>
                        <input
                          type="text"
                          value={editStaffForm.accountName}
                          onChange={e => setEditStaffForm(p => ({ ...p, accountName: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Monthly Salary (₦ NGN)</label>
                        <input
                          type="number"
                          min={0}
                          value={editStaffForm.monthlySalary}
                          onChange={e => setEditStaffForm(p => ({ ...p, monthlySalary: Number(e.target.value) }))}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">BVN (11 digits)</label>
                        <input
                          type="text"
                          maxLength={11}
                          value={editStaffForm.bvn}
                          onChange={e => setEditStaffForm(p => ({ ...p, bvn: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">NIN (11 digits)</label>
                        <input
                          type="text"
                          maxLength={11}
                          value={editStaffForm.nin}
                          onChange={e => setEditStaffForm(p => ({ ...p, nin: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Next of Kin Name</label>
                      <input
                        type="text"
                        value={editStaffForm.nextOfKinName}
                        onChange={e => setEditStaffForm(p => ({ ...p, nextOfKinName: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Next of Kin Phone</label>
                      <input
                        type="text"
                        value={editStaffForm.nextOfKinPhone}
                        onChange={e => setEditStaffForm(p => ({ ...p, nextOfKinPhone: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-2xl bg-[#0f766e] hover:bg-[#115e59] text-white font-extrabold text-xs cursor-pointer shadow-md"
                    >
                      Save Staff Address &amp; Bank Details
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingStaff(null)}
                      className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 3. GUEST MANAGEMENT (Branch-scoped live guest directory)          */}
      {/* ================================================================= */}
      {activeTab === 'guests' && (
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#0b1f3b]/90 border border-slate-200 dark:border-cyan-500/25 shadow-lg space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-teal-500" />
                <span>Guest Management ({scopedBranch})</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-300">Active, upcoming, and departed guest records in your assigned branch.</p>
            </div>
            <input
              type="text"
              value={guestSearch}
              onChange={e => setGuestSearch(e.target.value)}
              placeholder="Search guest, room, phone..."
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs w-full sm:w-64"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[10px] font-extrabold uppercase text-slate-500">
                  <th className="py-3 px-3">Guest</th>
                  <th className="py-3 px-3">Room</th>
                  <th className="py-3 px-3">Stay Dates</th>
                  <th className="py-3 px-3">Amount</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {branchGuests.map(b => (
                  <tr key={b.id}>
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900 dark:text-white">{b.guestName}</div>
                      <div className="text-[10px] text-slate-500">{b.guestPhone}</div>
                    </td>
                    <td className="py-3 px-3 font-semibold">Room {b.roomNumber} ({b.roomType})</td>
                    <td className="py-3 px-3 text-[11px]">{b.checkIn} → {b.checkOut}</td>
                    <td className="py-3 px-3 font-extrabold">{formatCurrency(b.totalAmount)}</td>
                    <td className="py-3 px-3"><span className="px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-700 dark:text-cyan-300 text-[10px] font-bold uppercase">{b.status.replace('_', ' ')}</span></td>
                    <td className="py-3 px-3"><span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold uppercase">{b.paymentStatus.replace('_', ' ')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 4. REPORTS (5 Dedicated Branch Reports + Visual Analytics)        */}
      {/* ================================================================= */}
      {activeTab === 'reports' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'daily' as ReportSubTab, label: 'Daily Hotel Report' },
              { id: 'revenue' as ReportSubTab, label: 'Revenue Report' },
              { id: 'occupancy' as ReportSubTab, label: 'Occupancy Report' },
              { id: 'booking' as ReportSubTab, label: 'Booking Report' },
              { id: 'staff' as ReportSubTab, label: 'Staff Performance Report' },
              { id: 'analytics' as ReportSubTab, label: 'Visual Analytics Charts' }
            ].map(r => (
              <button
                key={r.id}
                type="button"
                onClick={() => setReportSubTab(r.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                  reportSubTab === r.id
                    ? 'bg-[#0f766e] text-white shadow-md'
                    : 'bg-white dark:bg-[#0b1f3b] border border-slate-200 dark:border-cyan-500/25 text-slate-700 dark:text-slate-200'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {reportSubTab === 'analytics' ? (
            <Suspense fallback={<LoadingFallback label="Loading reports..." />}>
              <ReportsView />
            </Suspense>
          ) : (
            <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#0b1f3b]/90 border border-slate-200 dark:border-cyan-500/25 shadow-lg space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white capitalize">
                    {reportSubTab} Report — {scopedBranch}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-300">Live figures derived strictly from authorized branch records.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    triggerExport(
                      `${reportSubTab}-report-${scopedBranch}`,
                      'CSV',
                      reportSubTab === 'revenue'
                        ? branchPayments
                        : reportSubTab === 'booking'
                        ? branchBookings
                        : reportSubTab === 'staff'
                        ? branchStaff
                        : branchRooms
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Export CSV
                </button>
              </div>

              {reportSubTab === 'daily' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-white/5 min-w-0 overflow-hidden"><span className="text-slate-500 block truncate">Total Rooms</span><strong className="text-lg sm:text-xl block truncate">{totalRooms}</strong></div>
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-white/5 min-w-0 overflow-hidden"><span className="text-slate-500 block truncate">Occupancy</span><strong className="text-lg sm:text-xl block truncate">{occupancyPct}%</strong></div>
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-white/5 min-w-0 overflow-hidden"><span className="text-slate-500 block truncate">Check-ins / Outs</span><strong className="text-lg sm:text-xl block truncate">{todaysCheckIns} / {todaysCheckOuts}</strong></div>
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-white/5 min-w-0 overflow-hidden"><span className="text-slate-500 block truncate">Today&rsquo;s Revenue</span><strong className="text-base sm:text-xl block truncate">{formatCurrency(todaysRevenue)}</strong></div>
                </div>
              )}

              {reportSubTab === 'revenue' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-white/5 min-w-0 overflow-hidden"><span className="text-slate-500 block truncate">Monthly Revenue</span><strong className="text-base sm:text-lg block truncate">{formatCurrency(monthlyRevenue)}</strong></div>
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-white/5 min-w-0 overflow-hidden"><span className="text-slate-500 block truncate">Booking Revenue</span><strong className="text-base sm:text-lg block truncate">{formatCurrency(bookingRevenue)}</strong></div>
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-white/5 min-w-0 overflow-hidden"><span className="text-slate-500 block truncate">Pending Payments</span><strong className="text-base sm:text-lg block truncate">{formatCurrency(pendingPayments)}</strong></div>
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-white/5 min-w-0 overflow-hidden"><span className="text-slate-500 block truncate">Dining Revenue</span><strong className="text-base sm:text-lg block truncate">{formatCurrency(diningRevenue)}</strong></div>
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-white/5 min-w-0 overflow-hidden"><span className="text-slate-500 block truncate">Service Revenue</span><strong className="text-base sm:text-lg block truncate">{formatCurrency(serviceRevenue)}</strong></div>
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-white/5 min-w-0 overflow-hidden"><span className="text-slate-500 block truncate">Transactions</span><strong className="text-base sm:text-lg block truncate">{branchPayments.length}</strong></div>
                </div>
              )}

              {reportSubTab === 'occupancy' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5"><span className="text-slate-500 block">Available</span><strong className="text-xl text-emerald-500">{availableRooms}</strong></div>
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5"><span className="text-slate-500 block">Occupied</span><strong className="text-xl text-rose-500">{occupiedRooms}</strong></div>
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5"><span className="text-slate-500 block">Reserved</span><strong className="text-xl text-amber-500">{branchRooms.filter(r => r.status === 'reserved').length}</strong></div>
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5"><span className="text-slate-500 block">Cleaning/Maint</span><strong className="text-xl text-sky-500">{branchRooms.filter(r => r.status === 'cleaning' || r.status === 'maintenance').length}</strong></div>
                </div>
              )}

              {reportSubTab === 'booking' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5"><span className="text-slate-500 block">Confirmed / Pending</span><strong className="text-xl">{pendingBookings}</strong></div>
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5"><span className="text-slate-500 block">Checked In</span><strong className="text-xl">{currentGuests}</strong></div>
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5"><span className="text-slate-500 block">Checked Out</span><strong className="text-xl">{branchBookings.filter(b => b.status === 'checked_out').length}</strong></div>
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5"><span className="text-slate-500 block">Cancelled</span><strong className="text-xl">{branchBookings.filter(b => b.status === 'cancelled').length}</strong></div>
                </div>
              )}

              {reportSubTab === 'staff' && (
                <div className="space-y-2 text-xs">
                  {branchStaff.map(s => (
                    <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/5">
                      <div>
                        <strong className="text-slate-900 dark:text-white">{s.name}</strong>
                        <span className="text-slate-500 ml-2">({s.category})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="uppercase text-[10px] font-bold">{s.status.replace('_', ' ')}</span>
                        <span className="font-black text-amber-500">★ {s.rating.toFixed(1)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 5. MANAGER PROFILE, PASSWORD CHANGE & RBAC BOUNDARIES             */}
      {/* ================================================================= */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="p-6 rounded-3xl bg-white dark:bg-[#0b1f3b]/90 border border-slate-200 dark:border-cyan-500/25 shadow-lg space-y-4">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-teal-500" />
              <span>Manager Security & Password</span>
            </h3>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 text-xs space-y-1">
              <div><strong>UID:</strong> <span className="font-mono">{authenticatedManager?.uid || 'Super Admin Preview'}</span></div>
              <div><strong>Role:</strong> MANAGER (Assigned Branch Only)</div>
              <div><strong>Assigned Branch:</strong> {scopedBranch}</div>
            </div>

            {authenticatedManager ? (
              <form onSubmit={handleManagerPasswordSubmit} className="space-y-3">
                <input
                  required
                  type="password"
                  placeholder="Current password"
                  value={pwdForm.current}
                  onChange={e => setPwdForm(p => ({ ...p, current: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <input
                  required
                  type="password"
                  placeholder="New strong password (8+ chars, A-z, 0-9, symbol)"
                  value={pwdForm.next}
                  onChange={e => setPwdForm(p => ({ ...p, next: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <input
                  required
                  type="password"
                  placeholder="Confirm new password"
                  value={pwdForm.confirm}
                  onChange={e => setPwdForm(p => ({ ...p, confirm: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <button
                  type="submit"
                  disabled={pwdBusy}
                  className="w-full py-2.5 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {pwdBusy ? 'Updating...' : 'Update Manager Password'}
                </button>
              </form>
            ) : (
              <p className="text-xs text-slate-500">
                You are previewing the Manager Portal as Super Admin. Password changes apply when signed in directly with a Manager UID.
              </p>
            )}
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-[#0b1f3b]/90 border border-slate-200 dark:border-cyan-500/25 shadow-lg space-y-3">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-teal-500" />
              <span>Manager Role Permissions Matrix</span>
            </h3>
            <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1 custom-scrollbar">
              {MANAGER_PERMISSION_SUMMARY.map(item => (
                <div
                  key={item.permission}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 text-xs min-w-0"
                >
                  <span className="text-slate-700 dark:text-slate-200 min-w-0 break-words">{item.label}</span>
                  {item.allowed ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold flex-shrink-0 whitespace-nowrap">
                      <Check className="w-3 h-3 flex-shrink-0" /> Allowed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[10px] font-extrabold flex-shrink-0 whitespace-nowrap">
                      <X className="w-3 h-3 flex-shrink-0" /> Restricted
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-2">
            <HotelRenameAndDetailsCard />
          </div>
          <div className="lg:col-span-2">
            <LanguagePreferenceCard />
          </div>
        </div>
      )}
    </div>
  );
};
