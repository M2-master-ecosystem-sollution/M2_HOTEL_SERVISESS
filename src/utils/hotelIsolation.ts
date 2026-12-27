import {
  HotelBranch,
  Room,
  RoomServiceItem,
  HotelActivitySchedule,
  Booking,
  Order,
  Payment,
  StaffMember,
  PortalType,
  HotelGalleryImage
} from '../types';

export const HOTEL_DB_PREFIX = 'm2_hotel_db_';

/**
 * Produces a deterministic, Firestore-safe tenant identifier for any registered hotel.
 * Always matches ^[a-zA-Z0-9_-]+$ and stays <= 64 characters.
 */
export function getHotelId(branchNameOrId?: string, branches: HotelBranch[] = []): string {
  const raw = (branchNameOrId || '').trim();
  if (!raw || raw === 'All Branches') return 'default_hotel';

  const matched = branches.find(
    b => b.id === raw || b.name.toLowerCase() === raw.toLowerCase()
  );
  const source = matched ? matched.id : raw;
  const cleaned = source
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);

  return cleaned || 'default_hotel';
}

export function isSameHotel(itemBranch?: string, targetBranch?: string): boolean {
  if (!targetBranch || targetBranch === 'All Branches') return false;
  if (!itemBranch) return false;
  return itemBranch.trim().toLowerCase() === targetBranch.trim().toLowerCase();
}

export function getHotelPartitionKey(hotelId: string, collectionName: string): string {
  const safeHotel = getHotelId(hotelId);
  const safeCol = collectionName.replace(/[^a-zA-Z0-9_]/g, '_');
  return `${HOTEL_DB_PREFIX}${safeHotel}_${safeCol}`;
}

export interface HotelDatabasePartition {
  hotelId: string;
  branchName: string;
  rooms: Room[];
  services: RoomServiceItem[];
  schedules: HotelActivitySchedule[];
  bookings: Booking[];
  orders: Order[];
  payments: Payment[];
  staff: StaffMember[];
  gallery: HotelGalleryImage[];
  updatedAt: string;
}

/**
 * Saves an isolated snapshot for a single registered hotel into its own localStorage
 * database partition so each hotel's records, rooms, items, and schedules stay separated.
 */
export function persistHotelPartition(
  branch: HotelBranch,
  data: {
    rooms: Room[];
    services: RoomServiceItem[];
    schedules: HotelActivitySchedule[];
    bookings: Booking[];
    orders: Order[];
    payments: Payment[];
    staff: StaffMember[];
    gallery?: HotelGalleryImage[];
  }
): HotelDatabasePartition {
  const hotelId = getHotelId(branch.name, [branch]);
  const partition: HotelDatabasePartition = {
    hotelId,
    branchName: branch.name,
    rooms: data.rooms.filter(r => isSameHotel(r.branch, branch.name)),
    services: data.services.filter(s => isSameHotel(s.branch, branch.name)),
    schedules: data.schedules.filter(sc => isSameHotel(sc.branch, branch.name)),
    bookings: data.bookings.filter(b => isSameHotel(b.branch, branch.name)),
    orders: data.orders.filter(o => isSameHotel(o.branch, branch.name)),
    payments: data.payments.filter(p => isSameHotel(p.branch, branch.name)),
    staff: data.staff.filter(st => isSameHotel(st.branch, branch.name)),
    gallery: (data.gallery || []).filter(g => isSameHotel(g.branch, branch.name)),
    updatedAt: new Date().toISOString()
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        getHotelPartitionKey(hotelId, 'rooms'),
        JSON.stringify(partition.rooms)
      );
      window.localStorage.setItem(
        getHotelPartitionKey(hotelId, 'services'),
        JSON.stringify(partition.services)
      );
      window.localStorage.setItem(
        getHotelPartitionKey(hotelId, 'schedules'),
        JSON.stringify(partition.schedules)
      );
      window.localStorage.setItem(
        getHotelPartitionKey(hotelId, 'gallery'),
        JSON.stringify(partition.gallery)
      );
      window.localStorage.setItem(
        getHotelPartitionKey(hotelId, 'records'),
        JSON.stringify({
          hotelId,
          branchName: branch.name,
          bookings: partition.bookings,
          orders: partition.orders,
          payments: partition.payments,
          staffCount: partition.staff.length,
          galleryCount: partition.gallery.length,
          updatedAt: partition.updatedAt
        })
      );
    } catch {
      // Ignore quota errors on large base64 room uploads; app state still remains isolated.
    }
  }

  return partition;
}

/**
 * Deletes the isolated localStorage database partition keys for a removed hotel.
 */
export function removeHotelPartition(branch: HotelBranch): void {
  if (typeof window === 'undefined') return;
  const hotelId = getHotelId(branch.name, [branch]);
  const cols = ['rooms', 'services', 'schedules', 'gallery', 'records'];
  cols.forEach(col => {
    try {
      window.localStorage.removeItem(getHotelPartitionKey(hotelId, col));
    } catch {
      // ignore storage errors
    }
  });
}

/**
 * Resolves the strict active hotel scope for any role.
 * - Manager & Reception: ALWAYS locked to their single assigned hotel.
 * - Guest (User): returns chosen active registered hotel, or '' if none chosen yet.
 * - Super Admin: may view 'All Branches' or filter to a specific hotel.
 */
export function resolveScopedHotelBranch(params: {
  activePortal: PortalType;
  selectedBranch: string;
  authenticatedManagerBranch?: string | null;
  authenticatedReceptionBranch?: string | null;
  currentUserBranch?: string | null;
  branches: HotelBranch[];
}): string {
  const {
    activePortal,
    selectedBranch,
    authenticatedManagerBranch,
    authenticatedReceptionBranch,
    currentUserBranch,
    branches
  } = params;

  const activeBranches = branches.filter(b => b.status === 'active');
  const firstBranch = activeBranches[0]?.name || branches[0]?.name || '';

  if (activePortal === 'manager') {
    if (authenticatedManagerBranch) return authenticatedManagerBranch;
    if (selectedBranch && selectedBranch !== 'All Branches') return selectedBranch;
    if (currentUserBranch && currentUserBranch !== 'All Branches') return currentUserBranch;
    return firstBranch;
  }

  if (activePortal === 'reception') {
    if (authenticatedReceptionBranch) return authenticatedReceptionBranch;
    if (selectedBranch && selectedBranch !== 'All Branches') return selectedBranch;
    if (currentUserBranch && currentUserBranch !== 'All Branches') return currentUserBranch;
    return firstBranch;
  }

  if (activePortal === 'user') {
    if (selectedBranch && activeBranches.some(b => b.name === selectedBranch)) {
      return selectedBranch;
    }
    return '';
  }

  // Super Admin can inspect All Branches or a specific hotel
  return selectedBranch || 'All Branches';
}
