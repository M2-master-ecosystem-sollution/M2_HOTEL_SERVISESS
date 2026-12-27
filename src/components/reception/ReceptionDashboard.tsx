import React, { useState, lazy, Suspense } from 'react';
import { 
  PlusCircle, BedDouble, Utensils, Shirt, CreditCard, 
  FileText, Search, QrCode, ArrowRightLeft, 
  CheckCircle2, Plus, Sparkles, Radio, Bell, 
  Settings, Users, CheckSquare, LogOut, Download, 
  BarChart3, RefreshCw, X, LogIn, Clock, AlertCircle,
  Coins, MessageSquare, ShieldCheck, Eye, Receipt, CalendarCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LoadingFallback } from '../common/LoadingFallback';
import { isSameHotel } from '../../utils/hotelIsolation';
import { computeHotelMetrics } from '../../utils/hotelMetrics';
import { Payment } from '../../types';

const RoomGalleryView = lazy(() =>
  import('../gallery/RoomGalleryView').then((m) => ({ default: m.RoomGalleryView }))
);
const ReportsView = lazy(() =>
  import('../reports/ReportsView').then((m) => ({ default: m.ReportsView }))
);
const ReceptionServicesSection = lazy(() =>
  import('./ReceptionServicesSection').then((m) => ({ default: m.ReceptionServicesSection }))
);
const ReceptionCommunicationSection = lazy(() =>
  import('./ReceptionCommunicationSection').then((m) => ({
    default: m.ReceptionCommunicationSection,
  }))
);
const ReceptionPaymentsAndReceipts = lazy(() =>
  import('./ReceptionPaymentsAndReceipts').then((m) => ({
    default: m.ReceptionPaymentsAndReceipts,
  }))
);
const ReceptionSettingsSection = lazy(() =>
  import('./ReceptionSettingsSection').then((m) => ({ default: m.ReceptionSettingsSection }))
);
const ReceptionNotificationsSection = lazy(() =>
  import('./ReceptionNotificationsSection').then((m) => ({
    default: m.ReceptionNotificationsSection,
  }))
);
const ReceptionReservationsSection = lazy(() =>
  import('./ReceptionReservationsSection').then((m) => ({
    default: m.ReceptionReservationsSection,
  }))
);
const TransactionReceiptModal = lazy(() =>
  import('../common/TransactionReceiptModal').then((m) => ({ default: m.TransactionReceiptModal }))
);
const HousekeepingBoard = lazy(() =>
  import('../common/HousekeepingBoard').then((m) => ({ default: m.HousekeepingBoard }))
);
const HotelSchedulesManager = lazy(() =>
  import('../common/HotelSchedulesManager').then((m) => ({ default: m.HotelSchedulesManager }))
);
const StaffAttendanceAndRosterPanel = lazy(() =>
  import('../common/StaffAttendanceAndRosterPanel').then((m) => ({
    default: m.StaffAttendanceAndRosterPanel
  }))
);

interface ReceptionDashboardProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const ReceptionDashboard: React.FC<ReceptionDashboardProps> = ({ activeTab, setActiveTab }) => {
  const { 
    rooms, bookings, transactions, payments, staff, orders, messages, selectedBranch, lockedHotelBranch,
    formatCurrency, triggerExport, liveCheckInRoom, liveCheckOutRoom, unreadMessageCount,
    setShowQRScanner, currency, staffRosters, staffAttendance
  } = useApp();

  const [guestSearchTerm, setGuestSearchTerm] = useState('');
  const [selectedRoomStatusFilter, setSelectedRoomStatusFilter] = useState<string>('All');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('All');
  const [activeReceiptModal, setActiveReceiptModal] = useState<Payment | null>(null);

  const strictBranch = lockedHotelBranch || (selectedBranch !== 'All Branches' ? selectedBranch : '');

  // Strict hotel-scoped filtering with defensive array guards (no cross-hotel visibility)
  const safeRooms = rooms || [];
  const safeBookings = bookings || [];
  const safeTransactions = transactions || payments || [];
  const safePayments = payments || [];
  const safeStaff = staff || [];
  const safeOrders = orders || [];

  const branchRooms = strictBranch ? safeRooms.filter(r => isSameHotel(r.branch, strictBranch)) : [];
  const branchBookings = strictBranch ? safeBookings.filter(b => isSameHotel(b.branch, strictBranch)) : [];
  const branchTransactions = strictBranch ? safeTransactions.filter(t => isSameHotel(t.branch, strictBranch)) : [];
  const branchPayments = strictBranch ? safePayments.filter(p => isSameHotel(p.branch, strictBranch)) : [];
  const branchStaff = strictBranch ? safeStaff.filter(s => isSameHotel(s.branch, strictBranch)) : [];
  const branchOrders = strictBranch ? safeOrders.filter(o => isSameHotel(o.branch, strictBranch)) : [];

  // Live status statistics from single source of truth (mutually exclusive — never double-counted)
  const metrics = strictBranch
    ? computeHotelMetrics({
        rooms,
        bookings,
        payments: safeTransactions,
        orders,
        staff,
        branchScope: strictBranch
      })
    : computeHotelMetrics({ rooms: [], bookings: [], payments: [], orders: [], staff: [], branchScope: strictBranch });

  const totalRoomsCount = metrics.totalRooms;
  const occupiedCount = metrics.occupiedRooms;
  const unoccupiedCount = metrics.unoccupiedRooms;
  const availableCount = metrics.availableRooms;
  const reservedCount = metrics.reservedRooms;
  const checkedInCount = metrics.checkedInCount;
  const checkedOutCount = metrics.checkedOutCount;
  const roomsPaidCount = metrics.paidRooms;
  const roomsUnpaidCount = metrics.unpaidRooms;
  const totalBookedCount = metrics.totalBookedCount;
  const totalRevenue = metrics.totalRevenue;
  const activeOrdersCount = metrics.activeOrdersCount;
  const weekdayMap = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
  const todayDayToken = weekdayMap[new Date().getDay()];
  const todayIsoDate = new Date().toISOString().slice(0, 10);
  const onDutyRosterTodayCount = strictBranch
    ? (staffRosters || []).filter(r => isSameHotel(r.branch, strictBranch) && r.status === 'published' && r.workingDays.includes(todayDayToken)).length
    : 0;
  const staffCheckedInTodayCount = strictBranch
    ? (staffAttendance || []).filter(a => isSameHotel(a.branch, strictBranch) && a.date === todayIsoDate && !a.checkOutTime).length
    : 0;

  // Filter floor rooms
  const filteredRooms = branchRooms.filter(r => {
    const matchesStatus = 
      selectedRoomStatusFilter === 'All' || 
      (selectedRoomStatusFilter === 'checked_in' && r.checkInStatus === 'checked_in') ||
      (selectedRoomStatusFilter === 'available' && r.status === 'available') ||
      (selectedRoomStatusFilter === 'occupied' && (r.status === 'occupied' || r.checkInStatus === 'checked_in')) ||
      (selectedRoomStatusFilter === 'reserved' && r.status === 'reserved');

    const matchesCategory = selectedCategoryFilter === 'All' || r.category === selectedCategoryFilter;

    const matchesSearch = 
      r.number.toLowerCase().includes(guestSearchTerm.toLowerCase()) ||
      r.type.toLowerCase().includes(guestSearchTerm.toLowerCase()) ||
      (r.currentGuestName && r.currentGuestName.toLowerCase().includes(guestSearchTerm.toLowerCase())) ||
      r.category.toLowerCase().includes(guestSearchTerm.toLowerCase());

    return matchesStatus && matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <Suspense fallback={<LoadingFallback label="Loading module..." />}>
        {/* 1. GLOBAL ROOM GALLERY TAB (Shares identical rules with Super Admin) */}
        {activeTab === 'room_gallery' && <RoomGalleryView />}

        {/* 1b. HOTEL SCHEDULES & UPLOADED ITEMS */}
        {activeTab === 'schedules' && <HotelSchedulesManager mode="staff" />}

        {/* 1c. STAFF ATTENDANCE CHECK-IN/OUT & PUBLISHED WEEKLY ROSTER */}
        {activeTab === 'attendance_roster' && (
          <StaffAttendanceAndRosterPanel mode="staff_reception" initialSection="attendance" />
        )}

        {/* 2. RESERVATIONS & RESERVED MATRIX TAB (Real Data Sources) */}
        {activeTab === 'reservations' && <ReceptionReservationsSection initialFilter="all" />}
        {activeTab === 'check_in' && <ReceptionReservationsSection initialFilter="reserved_only" />}
        {activeTab === 'check_out' && <ReceptionReservationsSection initialFilter="checked_in" />}

        {/* 2b. HOUSEKEEPING & MAINTENANCE TAB */}
        {activeTab === 'housekeeping' && <HousekeepingBoard />}

        {/* 3. PAYMENTS & AUDITED RECEIPTS TAB */}
        {activeTab === 'payments' && <ReceptionPaymentsAndReceipts />}

        {/* 4. HOTEL SERVICES DESK TAB */}
        {activeTab === 'services' && <ReceptionServicesSection />}

        {/* 5. SUPPORT & COMMUNICATION TAB */}
        {(activeTab === 'support_center' || activeTab === 'communication') && <ReceptionCommunicationSection />}

        {/* 6. NOTIFICATIONS HUB TAB */}
        {activeTab === 'notifications' && <ReceptionNotificationsSection />}

        {/* 7. STAFF SETTINGS & SECURITY TAB */}
        {activeTab === 'settings' && <ReceptionSettingsSection />}

        {/* 8. REPORTS TAB */}
        {activeTab === 'reports' && <ReportsView />}
      </Suspense>

      {/* 9. RECEPTION MAIN DASHBOARD - COMPLETE TERMINAL SUMMARY */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Top Operational Header Banner */}
          <div className="p-6 sm:p-8 rounded-3xl bg-[#1b231d] text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-[#2d3a30]">
            <div className="relative z-10 space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2c5530]/80 border border-[#3e7544] text-[#b7e3bd] text-xs font-bold uppercase tracking-wider">
                <Radio className="w-3.5 h-3.5 text-[#b7e3bd] animate-pulse" />
                <span>Reception Operations Command • {strictBranch || selectedBranch}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f8f5f0]">
                Front Desk Live Terminal Summary
              </h1>
              <p className="text-xs sm:text-sm text-[#a19b8f] leading-relaxed">
                Comprehensive real-time overview of room statuses, live guest check-ins, Nigerian Naira payments, service dispatches, and PMS synchronization.
              </p>
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-2">
              <button
                onClick={() => setShowQRScanner(true)}
                className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-[#ede8e0] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-[#b7e3bd]" />
                <span>Scan Mobile Pass</span>
              </button>

              <button
                onClick={() => triggerExport('Front Desk Register', 'CSV', branchRooms)}
                className="px-4 py-2.5 rounded-2xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-xs shadow-md flex items-center gap-2 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export Desk Register</span>
              </button>
            </div>
          </div>

          {/* COMPREHENSIVE TERMINAL SUMMARY METRICS GRID */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#8a8a8a]">
                Terminal Operational Performance & Metrics
              </h3>
              <span className="text-[11px] text-[#2c5530] dark:text-[#b7e3bd] font-bold flex items-center gap-1 flex-shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" /> Live PMS Active Stream
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
              {/* 1. Total Rooms */}
              <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-[#8a8a8a] uppercase">Total Suites</span>
                <div className="text-2xl font-black text-[#2c332d] dark:text-[#f8f5f0]">{totalRoomsCount}</div>
                <span className="text-[10px] text-[#8a8a8a] block">In Global Gallery</span>
              </div>

              {/* 2. Live Checked-In */}
              <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-red-500/30 shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase">Live Checked-In</span>
                <div className="text-2xl font-black text-red-600 dark:text-red-400">{checkedInCount}</div>
                <span className="text-[10px] text-red-600/80 dark:text-red-400/80 font-semibold block">In-House Guests</span>
              </div>

              {/* 3. Total Check-Outs */}
              <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-[#8a8a8a] uppercase">Check-Outs</span>
                <div className="text-2xl font-black text-[#2c332d] dark:text-[#f8f5f0]">{checkedOutCount}</div>
                <span className="text-[10px] text-[#8a8a8a] block">Departed Today</span>
              </div>

              {/* 4. Available Suites */}
              <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#2c5530]/40 shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-[#2c5530] dark:text-[#b7e3bd] uppercase">Available</span>
                <div className="text-2xl font-black text-[#2c5530] dark:text-[#b7e3bd]">{availableCount}</div>
                <span className="text-[10px] text-[#2c5530] dark:text-[#b7e3bd] font-semibold block">Ready to Allocate</span>
              </div>

              {/* 5. Reserved Suites */}
              <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#c97c5d]/40 shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-[#c97c5d] uppercase">Reserved</span>
                <div className="text-2xl font-black text-[#c97c5d]">{reservedCount}</div>
                <span className="text-[10px] text-[#8a8a8a] block">Awaiting Arrival</span>
              </div>

              {/* 6. Total Rooms Paid */}
              <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#2c5530]/40 shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-[#2c5530] dark:text-[#b7e3bd] uppercase">Settled Paid</span>
                <div className="text-2xl font-black text-[#2c5530] dark:text-[#b7e3bd]">{roomsPaidCount}</div>
                <span className="text-[10px] text-[#2c5530] dark:text-[#b7e3bd] font-semibold block">100% Reconciled</span>
              </div>

              {/* 7. Total Not Paid */}
              <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-amber-500/30 shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase">Pending Settle</span>
                <div className="text-2xl font-black text-amber-600 dark:text-amber-400">{roomsUnpaidCount}</div>
                <span className="text-[10px] text-[#8a8a8a] block">Open Invoices</span>
              </div>

              {/* 8. Total Booked */}
              <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-[#8a8a8a] uppercase">Total Booked</span>
                <div className="text-2xl font-black text-[#2c332d] dark:text-[#f8f5f0]">{totalBookedCount}</div>
                <span className="text-[10px] text-[#8a8a8a] block">Active PMS Bookings</span>
              </div>

              {/* 9. Occupied vs Unoccupied */}
              <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-1 min-w-0 overflow-hidden">
                <span className="text-[10px] font-bold text-[#8a8a8a] uppercase block truncate">Occupied</span>
                <div className="text-2xl font-black text-[#2c332d] dark:text-[#f8f5f0] flex flex-wrap items-baseline gap-x-1">
                  <span>{occupiedCount}</span>
                  <span className="text-xs text-[#8a8a8a] font-normal whitespace-nowrap">/ {unoccupiedCount} unocc.</span>
                </div>
                <span className="text-[10px] text-[#8a8a8a] block truncate">Occupancy Rate: {totalRoomsCount ? Math.round((occupiedCount / totalRoomsCount) * 100) : 0}%</span>
              </div>

              {/* 10. Front Desk Staff on Duty */}
              <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-1 min-w-0 overflow-hidden">
                <span className="text-[10px] font-bold text-[#8a8a8a] uppercase block truncate">Staff on Shift</span>
                <div className="text-2xl font-black text-[#2c332d] dark:text-[#f8f5f0]">{branchStaff.length}</div>
                <span className="text-[10px] text-[#8a8a8a] block truncate">Front Desk / Services</span>
              </div>

              {/* 11. Shift Revenue in Naira */}
              <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#2c5530]/40 shadow-sm space-y-1 min-w-0 overflow-hidden">
                <span className="text-[10px] font-bold text-[#2c5530] dark:text-[#b7e3bd] uppercase block truncate">Desk Revenue</span>
                <div className="text-base sm:text-lg font-black text-[#2c5530] dark:text-[#b7e3bd] truncate">{formatCurrency(totalRevenue)}</div>
                <span className="text-[10px] text-[#8a8a8a] block truncate">Settled Today ({currency})</span>
              </div>

              {/* 12. Active Room Services */}
              <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-1 min-w-0 overflow-hidden">
                <span className="text-[10px] font-bold text-[#8a8a8a] uppercase block truncate">Service Requests</span>
                <div className="text-2xl font-black text-[#c97c5d]">{activeOrdersCount}</div>
                <span className="text-[10px] text-[#8a8a8a] block truncate">Dining & Cleaning</span>
              </div>
            </div>
          </div>

          {/* QUICK TERMINAL DISPATCH TABS & SHORTCUTS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <button
              onClick={() => setActiveTab('reservations')}
              className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm hover:border-[#2c5530] text-left transition cursor-pointer flex items-center justify-between gap-2 group min-w-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 sm:p-3 rounded-2xl bg-[#2c5530] text-white group-hover:scale-105 transition flex-shrink-0">
                  <CalendarCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0] truncate">Reserved Matrix</h4>
                  <p className="text-[11px] text-[#8a8a8a] truncate">{reservedCount} Upcoming • {checkedInCount} In-House</p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#2c5530] dark:text-[#b7e3bd] flex-shrink-0 whitespace-nowrap">Open →</span>
            </button>

            <button
              onClick={() => setActiveTab('room_gallery')}
              className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm hover:border-[#2c5530] text-left transition cursor-pointer flex items-center justify-between gap-2 group min-w-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 sm:p-3 rounded-2xl bg-[#2c5530] text-white group-hover:scale-105 transition flex-shrink-0">
                  <BedDouble className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0] truncate">Global Room Gallery</h4>
                  <p className="text-[11px] text-[#8a8a8a] truncate">{totalRoomsCount} Suites • 360° Tours</p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#2c5530] dark:text-[#b7e3bd] flex-shrink-0 whitespace-nowrap">Open →</span>
            </button>

            <button
              onClick={() => setActiveTab('payments')}
              className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm hover:border-[#2c5530] text-left transition cursor-pointer flex items-center justify-between gap-2 group min-w-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 sm:p-3 rounded-2xl bg-[#2c5530] text-white group-hover:scale-105 transition flex-shrink-0">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0] truncate">Payments & Receipts</h4>
                  <p className="text-[11px] text-[#8a8a8a] truncate">{branchPayments.length} Reconciled Slips</p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#2c5530] dark:text-[#b7e3bd] flex-shrink-0 whitespace-nowrap">Open →</span>
            </button>

            <button
              onClick={() => setActiveTab('services')}
              className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm hover:border-[#2c5530] text-left transition cursor-pointer flex items-center justify-between gap-2 group min-w-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 sm:p-3 rounded-2xl bg-[#2c5530] text-white group-hover:scale-105 transition flex-shrink-0">
                  <Utensils className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0] truncate">Services & Dining</h4>
                  <p className="text-[11px] text-[#8a8a8a] truncate">{activeOrdersCount} Pending Orders</p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#2c5530] dark:text-[#b7e3bd] flex-shrink-0 whitespace-nowrap">Open →</span>
            </button>
            <button
              onClick={() => setActiveTab('attendance_roster')}
              className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm hover:border-[#2c5530] text-left transition cursor-pointer flex items-center justify-between gap-2 group min-w-0 sm:col-span-2 lg:col-span-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 sm:p-3 rounded-2xl bg-[#0f766e] text-white group-hover:scale-105 transition flex-shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0] truncate">
                    Staff Attendance & Weekly Duty Roster
                  </h4>
                  <p className="text-[11px] text-[#8a8a8a] truncate">
                    {staffCheckedInTodayCount} Staff Checked In Now • {onDutyRosterTodayCount} On Duty Today ({todayDayToken}) — Posted by Manager
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#0f766e] dark:text-[#5eead4] flex-shrink-0 whitespace-nowrap">
                Check In / View Roster →
              </span>
            </button>
          </div>

          {/* LIVE FLOOR ALLOCATION & DIRECT CHECK-IN DISPATCH MATRIX */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
              <div>
                <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
                  Live Floor Inventory & Direct Check-In Dispatch
                </h3>
                <p className="text-xs text-[#8a8a8a]">Execute live room check-ins and check-outs with instant Super Admin sync</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Search suite # or guest..."
                  value={guestSearchTerm}
                  onChange={e => setGuestSearchTerm(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] text-xs focus:outline-none"
                />

                <select
                  value={selectedRoomStatusFilter}
                  onChange={e => setSelectedRoomStatusFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] text-xs font-medium focus:outline-none"
                >
                  <option value="All">All Statuses</option>
                  <option value="available">Available ({availableCount})</option>
                  <option value="checked_in">Live In-House ({checkedInCount})</option>
                  <option value="occupied">Occupied ({occupiedCount})</option>
                  <option value="reserved">Reserved ({reservedCount})</option>
                </select>

                <select
                  value={selectedCategoryFilter}
                  onChange={e => setSelectedCategoryFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] text-xs font-medium focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  <option value="Deluxe">Deluxe</option>
                  <option value="Executive">Executive</option>
                  <option value="Presidential">Presidential</option>
                  <option value="Royal">Royal</option>
                </select>
              </div>
            </div>

            {/* Room Allocation Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRooms.map(room => {
                const isCheckedIn = room.checkInStatus === 'checked_in';
                const isAvailable = room.status === 'available' && !isCheckedIn;
                const isReserved = room.status === 'reserved';

                return (
                  <div 
                    key={room.id}
                    className="p-4 rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] border border-[#ede8e0] dark:border-[#334235] flex flex-col justify-between space-y-3 hover:border-[#2c5530]/50 transition"
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-black text-sm text-[#2c332d] dark:text-[#f8f5f0]">
                            Room #{room.number}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#ede8e0] dark:bg-[#181f19] font-bold text-[#5a6a5d] dark:text-[#cad8ce]">
                            {room.category}
                          </span>
                        </div>
                        <h4 className="font-extrabold text-xs text-[#2c332d] dark:text-[#ede8e0] mt-0.5 truncate">{room.type}</h4>
                        <span className="text-[10px] text-[#8a8a8a] truncate block">{room.branch ? room.branch.split('(')[0] : 'Lagos Island'}</span>
                      </div>

                      {/* Live Badge */}
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase flex items-center gap-1 flex-shrink-0 whitespace-nowrap ${
                        isCheckedIn 
                          ? 'bg-red-600/20 text-red-600 dark:text-red-400 border border-red-500/40 animate-pulse'
                          : isAvailable
                          ? 'bg-[#2c5530]/20 text-[#2c5530] dark:text-[#b7e3bd] border border-[#2c5530]/30'
                          : 'bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/30'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                          isCheckedIn ? 'bg-red-600 animate-ping' : isAvailable ? 'bg-[#2c5530]' : 'bg-amber-500'
                        }`} />
                        {isCheckedIn ? 'Checked-In' : isAvailable ? 'Available' : 'Reserved'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-white dark:bg-[#181f19] text-[11px] space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-[#8a8a8a]">Rate / Night:</span>
                        <span className="font-bold text-[#2c5530] dark:text-[#b7e3bd]">{formatCurrency(room.pricePerNight)}</span>
                      </div>
                      {room.currentGuestName && (
                        <div className="flex justify-between">
                          <span className="text-[#8a8a8a]">Guest:</span>
                          <span className="font-bold text-[#2c332d] dark:text-[#ede8e0] truncate">{room.currentGuestName}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-[10px]">
                        <span className="text-[#8a8a8a]">Folio Status:</span>
                        <span className={`font-bold ${room.isPaid ? 'text-[#2c5530] dark:text-[#b7e3bd]' : 'text-amber-600'}`}>
                          {room.isPaid ? '✓ Paid & Settled' : '⏳ Open Balance'}
                        </span>
                      </div>
                    </div>

                    {/* Operational Action Buttons */}
                    <div className="flex items-center gap-2 pt-1">
                      {!isCheckedIn ? (
                        <button
                          onClick={() => liveCheckInRoom(room.id, 'Front Desk Walk-In/PMS')}
                          className="flex-1 py-2 px-3 rounded-xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer shadow-xs transition"
                        >
                          <LogIn className="w-3.5 h-3.5" /> Live Check-In
                        </button>
                      ) : (
                        <button
                          onClick={() => liveCheckOutRoom(room.id)}
                          className="flex-1 py-2 px-3 rounded-xl bg-[#c97c5d] hover:bg-[#b56b4d] text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer shadow-xs transition"
                        >
                          <LogOut className="w-3.5 h-3.5" /> Live Check-Out
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* REAL SOURCE DATA RECENT TRANSACTIONS STREAM */}
          <div className="p-4 sm:p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
                  Recent Front Desk Settlement Ledger (Real Source Data)
                </h3>
                <p className="text-xs text-[#8a8a8a]">Live transactions and payment vouchers</p>
              </div>

              <button
                onClick={() => setActiveTab('payments')}
                className="text-xs font-bold text-[#2c5530] dark:text-[#b7e3bd] hover:underline cursor-pointer flex-shrink-0 whitespace-nowrap"
              >
                View Complete Ledger →
              </button>
            </div>

            <div className="space-y-2">
              {branchPayments.slice(0, 5).map(pay => (
                <div 
                  key={pay.id}
                  className="p-3.5 rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] border border-[#ede8e0] dark:border-[#334235] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                    <div className="p-2 rounded-xl bg-[#2c5530]/10 text-[#2c5530] dark:text-[#b7e3bd] flex-shrink-0">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-extrabold text-[#2c332d] dark:text-[#f8f5f0] truncate">{pay.guestName}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#2c5530]/15 text-[#2c5530] dark:text-[#b7e3bd] font-bold flex-shrink-0">
                          {pay.method}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#8a8a8a] break-words">{pay.description} • Room #{pay.roomNumber || '101'} • {pay.date}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 flex-shrink-0">
                    <span className="font-black text-sm text-[#2c5530] dark:text-[#b7e3bd] whitespace-nowrap">
                      {formatCurrency(pay.amount)}
                    </span>
                    <button
                      onClick={() => setActiveReceiptModal(pay)}
                      className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#181f19] border border-[#ede8e0] dark:border-[#354337] text-[11px] font-bold text-[#2c332d] dark:text-[#ede8e0] flex items-center gap-1 cursor-pointer flex-shrink-0 whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#2c5530] flex-shrink-0" /> Slip
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Transaction Receipt Modal */}
      <Suspense fallback={null}>
        {activeReceiptModal && (
          <TransactionReceiptModal
            payment={activeReceiptModal}
            onClose={() => setActiveReceiptModal(null)}
          />
        )}
      </Suspense>
    </div>
  );
};
