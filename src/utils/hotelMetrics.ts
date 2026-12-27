import { Booking, HotelBranch, Order, Payment, Room, StaffMember } from '../types';
import { isSameHotel } from './hotelIsolation';

export interface HotelMetricsInput {
  branches?: HotelBranch[];
  rooms?: Room[];
  bookings?: Booking[];
  payments?: Payment[];
  orders?: Order[];
  staff?: StaffMember[];
  branchScope?: string; // 'All Branches' or specific hotel branch name
  todayIso?: string;
}

export interface HotelMetricsSummary {
  totalHotelsRegistered: number;
  totalRooms: number;
  occupiedRooms: number;
  unoccupiedRooms: number;
  availableRooms: number;
  reservedRooms: number;
  cleaningOrMaintenanceRooms: number;
  checkedInCount: number;
  checkedOutCount: number;
  paidRooms: number;
  unpaidRooms: number;
  totalBookedCount: number;
  pendingBookingsCount: number;
  confirmedBookingsCount: number;
  checkedInBookingsCount: number;
  checkedOutBookingsCount: number;
  cancelledBookingsCount: number;
  totalStaff: number;
  staffOnDutyCount: number;
  monthlyPayrollTotal: number;
  totalPaymentsCount: number;
  successfulPaymentsCount: number;
  pendingPaymentsCount: number;
  totalRevenue: number;
  todaysRevenue: number;
  monthlyRevenue: number;
  pendingPaymentsAmount: number;
  bookingRevenue: number;
  diningRevenue: number;
  serviceRevenue: number;
  activeOrdersCount: number;
  occupancyPct: number;
  revpar: number;
  scopedRooms: Room[];
  scopedBookings: Booking[];
  scopedPayments: Payment[];
  scopedOrders: Order[];
  scopedStaff: StaffMember[];
}

export function filterByHotelScope<T extends { branch?: string }>(
  items: T[] | undefined,
  branchScope?: string
): T[] {
  const list = items || [];
  if (!branchScope || branchScope === 'All Branches') return list;
  return list.filter((item) => isSameHotel(item.branch, branchScope));
}

/**
 * Single Source of Truth calculator used identically across Super Admin,
 * Manager, Reception, and Reports so every KPI matches the underlying records
 * with zero double-counting or stale static fallbacks.
 */
export function computeHotelMetrics(input: HotelMetricsInput): HotelMetricsSummary {
  const {
    branches = [],
    rooms = [],
    bookings = [],
    payments = [],
    orders = [],
    staff = [],
    branchScope = 'All Branches'
  } = input;

  const todayIso = input.todayIso || new Date().toISOString().slice(0, 10);
  const currentMonthPrefix = todayIso.slice(0, 7);

  const isGlobal = !branchScope || branchScope === 'All Branches';
  const totalHotelsRegistered = isGlobal
    ? branches.length
    : branches.filter((b) => isSameHotel(b.name, branchScope)).length;

  const scopedRooms = filterByHotelScope(rooms, branchScope);
  const scopedBookings = filterByHotelScope(bookings, branchScope);
  const scopedPayments = filterByHotelScope(payments, branchScope);
  const scopedOrders = filterByHotelScope(orders, branchScope);
  const scopedStaff = filterByHotelScope(staff, branchScope);

  // Mutually exclusive room counts (always sum strictly to totalRooms)
  const totalRooms = scopedRooms.length;
  const occupiedRooms = scopedRooms.filter(
    (r) => r.status === 'occupied' || r.checkInStatus === 'checked_in'
  ).length;
  const unoccupiedRooms = totalRooms - occupiedRooms;
  const reservedRooms = scopedRooms.filter(
    (r) => r.status !== 'occupied' && r.checkInStatus !== 'checked_in' && r.status === 'reserved'
  ).length;
  const availableRooms = scopedRooms.filter(
    (r) => r.status !== 'occupied' && r.checkInStatus !== 'checked_in' && r.status === 'available'
  ).length;
  const cleaningOrMaintenanceRooms = scopedRooms.filter(
    (r) =>
      r.status !== 'occupied' &&
      r.checkInStatus !== 'checked_in' &&
      (r.status === 'cleaning' || r.status === 'maintenance')
  ).length;

  // Room check-in / check-out status directly from Room records
  const checkedInCount = scopedRooms.filter((r) => r.checkInStatus === 'checked_in').length;
  const checkedOutCount = scopedRooms.filter((r) => r.checkInStatus === 'checked_out').length;

  // Payment flag directly from Room records (paidRooms + unpaidRooms === totalRooms)
  const paidRooms = scopedRooms.filter((r) => Boolean(r.isPaid)).length;
  const unpaidRooms = totalRooms - paidRooms;

  // Booking counts directly from Booking records
  const pendingBookingsCount = scopedBookings.filter((b) => b.status === 'pending').length;
  const confirmedBookingsCount = scopedBookings.filter((b) => b.status === 'confirmed').length;
  const checkedInBookingsCount = scopedBookings.filter((b) => b.status === 'checked_in').length;
  const checkedOutBookingsCount = scopedBookings.filter((b) => b.status === 'checked_out').length;
  const cancelledBookingsCount = scopedBookings.filter((b) => b.status === 'cancelled').length;
  const totalBookedCount = pendingBookingsCount + confirmedBookingsCount + checkedInBookingsCount;

  // Staff counts directly from Staff records
  const totalStaff = scopedStaff.length;
  const staffOnDutyCount = scopedStaff.filter((s) => s.status === 'on_duty').length;
  const monthlyPayrollTotal = scopedStaff.reduce(
    (sum, s) => sum + (Number(s.monthlySalary) || 0),
    0
  );

  // Payment & Revenue totals directly from Payment / Booking / Order records
  const totalPaymentsCount = scopedPayments.length;
  const successfulPayments = scopedPayments.filter((p) => p.status === 'successful');
  const pendingPaymentsList = scopedPayments.filter((p) => p.status === 'pending');

  const successfulPaymentsCount = successfulPayments.length;
  const pendingPaymentsCount = pendingPaymentsList.length;

  const totalRevenue = successfulPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const todaysRevenue = successfulPayments
    .filter((p) => (p.date || '').startsWith(todayIso))
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const monthlyRevenue = successfulPayments
    .filter((p) => (p.date || '').startsWith(currentMonthPrefix))
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const pendingPaymentsAmount = pendingPaymentsList.reduce(
    (sum, p) => sum + (Number(p.amount) || 0),
    0
  );

  const bookingRevenue = scopedBookings
    .filter((b) => b.paymentStatus === 'paid')
    .reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0);

  const nonCancelledOrders = scopedOrders.filter((o) => o.status !== 'cancelled');
  const diningRevenue = nonCancelledOrders
    .filter((o) => o.serviceType === 'Restaurant')
    .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
  const serviceRevenue = nonCancelledOrders
    .filter((o) => o.serviceType !== 'Restaurant')
    .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
  const activeOrdersCount = scopedOrders.filter(
    (o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'in_transit'
  ).length;

  const occupancyPct = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;
  const revpar = totalRooms > 0 ? Math.round(totalRevenue / totalRooms) : 0;

  return {
    totalHotelsRegistered,
    totalRooms,
    occupiedRooms,
    unoccupiedRooms,
    availableRooms,
    reservedRooms,
    cleaningOrMaintenanceRooms,
    checkedInCount,
    checkedOutCount,
    paidRooms,
    unpaidRooms,
    totalBookedCount,
    pendingBookingsCount,
    confirmedBookingsCount,
    checkedInBookingsCount,
    checkedOutBookingsCount,
    cancelledBookingsCount,
    totalStaff,
    staffOnDutyCount,
    monthlyPayrollTotal,
    totalPaymentsCount,
    successfulPaymentsCount,
    pendingPaymentsCount,
    totalRevenue,
    todaysRevenue,
    monthlyRevenue,
    pendingPaymentsAmount,
    bookingRevenue,
    diningRevenue,
    serviceRevenue,
    activeOrdersCount,
    occupancyPct,
    revpar,
    scopedRooms,
    scopedBookings,
    scopedPayments,
    scopedOrders,
    scopedStaff
  };
}

export function getBranchLiveCounts(
  branchName: string,
  sources: { rooms?: Room[]; staff?: StaffMember[]; bookings?: Booking[]; payments?: Payment[] }
) {
  const bRooms = filterByHotelScope(sources.rooms, branchName);
  const bStaff = filterByHotelScope(sources.staff, branchName);
  const bBookings = filterByHotelScope(sources.bookings, branchName);
  const bPayments = filterByHotelScope(sources.payments, branchName);
  return {
    totalRooms: bRooms.length,
    occupiedRooms: bRooms.filter(
      (r) => r.status === 'occupied' || r.checkInStatus === 'checked_in'
    ).length,
    availableRooms: bRooms.filter(
      (r) => r.status !== 'occupied' && r.checkInStatus !== 'checked_in' && r.status === 'available'
    ).length,
    checkedInRooms: bRooms.filter((r) => r.checkInStatus === 'checked_in').length,
    totalStaff: bStaff.length,
    totalBookings: bBookings.filter(
      (b) => b.status === 'pending' || b.status === 'confirmed' || b.status === 'checked_in'
    ).length,
    revenue: bPayments
      .filter((p) => p.status === 'successful')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
  };
}
