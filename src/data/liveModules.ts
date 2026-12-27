import { LiveModuleConfig } from '../types';

const BASE_TIMESTAMP = '2026-12-25 14:00';

/**
 * Authoritative factory registry of all live modules in M2 Hotels.
 * Super Admin can Update, Upgrade, Replace, Freeze, Unfreeze, Toggle Maintenance,
 * Toggle Nav Visibility, or Reset every module from the Modules Hub.
 */
export const INITIAL_LIVE_MODULES: LiveModuleConfig[] = [
  {
    id: 'modules',
    code: 'M2_CORE_MODULES_HUB',
    name: 'Modules Governance Hub',
    description: 'Central Super Admin control plane to inspect, update, upgrade, replace, freeze, and unfreeze live modules.',
    version: 'v1.0.0',
    category: 'platform',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['super_admin'],
    routeTab: 'modules',
    endpoint: 'AdminModulesHub',
    protected: true,
    releaseNotes: 'Initial live module governance control center.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'Super Admin'
  },
  {
    id: 'schedules',
    code: 'M2_HOTEL_SCHEDULES',
    name: 'Hotel Schedule & Time',
    description: 'Hotel activity schedules, operational time windows, and uploaded hotel items (Hotel & Guest portals).',
    version: 'v2.1.0',
    category: 'operations',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['user', 'reception', 'manager'],
    routeTab: 'schedules',
    endpoint: 'HotelSchedulesManager',
    releaseNotes: 'Isolated per-hotel schedule uploads and guest viewing.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'rooms_master',
    code: 'M2_ROOMS_MASTER_PRICE',
    name: 'Room Master & Pricing',
    description: 'Dynamic room pricing, room media management, and inventory master configuration for hotel staff.',
    version: 'v3.2.0',
    category: 'operations',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['reception', 'manager'],
    routeTab: 'rooms',
    endpoint: 'AdminRoomMaster',
    releaseNotes: 'Removed from Super Admin workspace; governed strictly via Modules.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'room_categories',
    code: 'M2_ROOM_CATEGORIES_IO',
    name: 'Room Category & Check-In/Out',
    description: 'Room category definitions, suite tiers, and check-in/check-out status workflows.',
    version: 'v2.6.0',
    category: 'operations',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['reception', 'manager'],
    routeTab: 'room_categories',
    endpoint: 'AdminRoomCategory',
    releaseNotes: 'Scoped to branch operations teams only.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'housekeeping',
    code: 'M2_HOUSEKEEPING_MAINT',
    name: 'Housekeeping & Maintenance',
    description: 'Room cleaning turnovers, attendant task assignments, and maintenance repair ticket board.',
    version: 'v2.4.1',
    category: 'operations',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['reception', 'manager'],
    routeTab: 'housekeeping',
    endpoint: 'HousekeepingBoard',
    releaseNotes: 'Live cleaning readiness and issue tracking per branch.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'services',
    code: 'M2_HOTEL_SERVICE_DESK',
    name: 'Hotel Service Desk',
    description: 'Dining, room service, spa, laundry, airport pickup, and concierge order fulfillment.',
    version: 'v3.0.4',
    category: 'guest',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['user', 'reception', 'manager'],
    routeTab: 'services',
    endpoint: 'ReceptionServicesSection',
    releaseNotes: 'Unified dining, spa, and guest request fulfillment desk.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'room_gallery',
    code: 'M2_ROOM_GALLERY_360',
    name: 'Global Room Gallery & 360°',
    description: 'Live multi-branch room gallery with availability indicators, panoramic views, and photo previews.',
    version: 'v4.1.0',
    category: 'guest',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['user', 'reception', 'manager', 'super_admin'],
    routeTab: 'room_gallery',
    endpoint: 'RoomGalleryView',
    releaseNotes: 'Hotel-scoped guest gallery selector with live status badges.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'reservations',
    code: 'M2_BOOKING_ENGINE',
    name: 'Bookings & Check-In/Out Matrix',
    description: 'Real-time reservations matrix, guest bookings, room transfers, and check-in/out lifecycle.',
    version: 'v3.5.2',
    category: 'operations',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['user', 'reception', 'manager'],
    routeTab: 'reservations',
    endpoint: 'ReservationsMatrix',
    releaseNotes: 'Atomic room lock synchronization across guest and front desk.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'payments',
    code: 'M2_PAYMENTS_POS',
    name: 'Payments, POS & Receipts',
    description: 'Guest billing, POS terminal settlements, bank transfer verification, and digital receipts.',
    version: 'v3.1.2',
    category: 'finance',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['user', 'reception', 'manager'],
    routeTab: 'payments',
    endpoint: 'PaymentsTerminal',
    releaseNotes: 'Multi-currency display with Nigerian Naira ledger settlement.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'staff_management',
    code: 'M2_STAFF_SUPERVISION',
    name: 'Staff Supervision & Attendance',
    description: 'Branch staff rosters, daily attendance check-in/out, and shift monitoring.',
    version: 'v2.2.0',
    category: 'staff',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['manager'],
    routeTab: 'staff_management',
    endpoint: 'ManagerStaffSection',
    releaseNotes: 'Strict branch isolation for hotel managers.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'staff_payments',
    code: 'M2_STAFF_PAYROLL_EXPORT',
    name: 'Staff Salary & Payroll Exports',
    description: 'Selective bank account table with customizable columns, PDF & Excel payroll exports for managers.',
    version: 'v2.9.0',
    category: 'finance',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['manager'],
    routeTab: 'staff_payments',
    endpoint: 'ManagerStaffPayroll',
    releaseNotes: 'Includes NIN/BVN/Bank/Next-of-Kin columns and bank export builder.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'reception_accounts',
    code: 'M2_RECEPTION_UID_ENGINE',
    name: 'Reception Staff UID Generator',
    description: 'PBKDF2-SHA256 reception UID credential creation, password reset, and revocation.',
    version: 'v1.5.0',
    category: 'staff',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['manager'],
    routeTab: 'reception_accounts',
    endpoint: 'ReceptionAccountsEngine',
    releaseNotes: 'Manager-issued reception logins locked to the hotel branch.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'guests',
    code: 'M2_GUEST_CRM',
    name: 'Guest Directory & CRM',
    description: 'Registered guest history, stay frequency, preferences, and VIP profiles.',
    version: 'v1.8.0',
    category: 'guest',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['manager'],
    routeTab: 'guests',
    endpoint: 'GuestsDirectory',
    releaseNotes: 'Branch-scoped guest records.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'reports',
    code: 'M2_ANALYTICS_REPORTS',
    name: 'Analytics & Performance Reports',
    description: 'Occupancy trends, revenue summaries, CSV/PDF reports, and branch KPI dashboards.',
    version: 'v2.5.0',
    category: 'finance',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['reception', 'manager', 'super_admin'],
    routeTab: 'reports',
    endpoint: 'ReportsView',
    releaseNotes: 'Cross-branch aggregation for Super Admin, scoped view for hotels.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'accounting',
    code: 'M2_GLOBAL_LEDGER',
    name: 'Global Account & Ledger Hub',
    description: 'Platform-wide financial ledger, hotel bank settlement details, and audit reconciliation.',
    version: 'v3.1.0',
    category: 'finance',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['super_admin'],
    routeTab: 'accounting',
    endpoint: 'AdminAccountLedger',
    releaseNotes: 'Centralized ledger reconciliation.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'subscriptions',
    code: 'M2_UAS_SUBSCRIPTION_ENGINE',
    name: 'Universal Annual Subscription (UAS)',
    description: 'Shared 12-month annual subscription engine with 15-day registration/grace periods and manual bank approval.',
    version: 'v1.0.0',
    category: 'platform',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['manager', 'super_admin'],
    routeTab: 'subscriptions',
    endpoint: 'UasEngine',
    releaseNotes: 'Server-verified approval flow and recovery portal.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'support_center',
    code: 'M2_OMNI_SUPPORT_CHAT',
    name: 'Support & Omni-Media Chat',
    description: 'Real-time support messaging with media, receipts, attachments, and branch dispatch.',
    version: 'v2.8.5',
    category: 'guest',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['user', 'reception', 'manager', 'super_admin'],
    routeTab: 'support_center',
    endpoint: 'AdminSupportCenter',
    releaseNotes: 'Multi-role encrypted support threads.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'hotels',
    code: 'M2_HOTELS_REGISTRY',
    name: 'Registered Hotels Registry',
    description: 'Master directory of all registered hotel branches, status toggles, and isolated workspace records.',
    version: 'v2.4.0',
    category: 'platform',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['super_admin'],
    routeTab: 'hotels',
    endpoint: 'AdminHotelsManagement',
    releaseNotes: 'Super Admin exclusive multi-hotel registry.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'managers',
    code: 'M2_MANAGER_UID_ENGINE',
    name: 'Manager UID Accounts Engine',
    description: 'Super Admin generator for hotel manager UIDs, hashed passwords, branch reassignment, and suspension.',
    version: 'v2.0.0',
    category: 'staff',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['super_admin'],
    routeTab: 'managers',
    endpoint: 'AdminManagerAccounts',
    releaseNotes: 'Enforces PBKDF2-SHA256 hashing and cloud sync.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'export_center',
    code: 'M2_EXPORT_BACKUP_CENTER',
    name: 'System Export & Backup Center',
    description: 'Archive snapshots, JSON/ZIP exports, and system backup bundle downloads.',
    version: 'v2.3.0',
    category: 'platform',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['super_admin'],
    routeTab: 'export_center',
    endpoint: 'AdminExportCenter',
    releaseNotes: 'One-click enterprise backups.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'flutter_leverage',
    code: 'M2_FLUTTER_API_BRIDGE',
    name: 'Flutter Mobile Bridge & API',
    description: 'Cross-platform mobile bridge specifications, webhooks, and API harness documentation.',
    version: 'v2.0.1',
    category: 'platform',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['super_admin'],
    routeTab: 'flutter_leverage',
    endpoint: 'AdminFlutterLeverage',
    releaseNotes: 'REST/Webhook contract registry.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'themes',
    code: 'M2_THEMES_SKINS_STUDIO',
    name: 'Themes & Skins Studio',
    description: 'Global theme skin selector (Obsidian Navy, Forest Ivory, Electric Purple) with locked role identity colors.',
    version: 'v1.9.0',
    category: 'platform',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['super_admin'],
    routeTab: 'themes',
    endpoint: 'AdminThemesModule',
    releaseNotes: 'Role headers, nav bars, and login buttons remain permanently locked.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  },
  {
    id: 'security_profile',
    code: 'M2_SECURITY_PROFILE',
    name: 'Security, Profile & 2FA',
    description: 'User profile upgrades, password changes, 2FA settings, and role permissions.',
    version: 'v2.1.3',
    category: 'platform',
    status: 'active',
    visibleInNav: true,
    targetPortals: ['user', 'reception', 'manager', 'super_admin'],
    routeTab: 'security_profile',
    endpoint: 'AdminSecurityProfile',
    releaseNotes: 'Staff KYC/Bank profile fields and credential protection.',
    upgradeCount: 0,
    replaceCount: 0,
    lastUpdated: BASE_TIMESTAMP,
    updatedBy: 'System'
  }
];

/**
 * Maps any navigation tab ID across all 4 portals to its live module ID.
 * Used to enforce Freeze / Maintenance / Visibility controls globally.
 */
export function resolveModuleIdForTab(tab: string): string | null {
  switch (tab) {
    case 'modules':
      return 'modules';
    case 'schedules':
      return 'schedules';
    case 'rooms':
      return 'rooms_master';
    case 'room_categories':
      return 'room_categories';
    case 'housekeeping':
      return 'housekeeping';
    case 'services':
    case 'room_service':
    case 'restaurant':
    case 'laundry':
    case 'spa_services':
    case 'spa':
    case 'airport_pickup':
    case 'tour_guide':
      return 'services';
    case 'room_gallery':
      return 'room_gallery';
    case 'reservations':
    case 'check_in':
    case 'check_out':
    case 'my_reservations':
    case 'book_room':
    case 'available_rooms':
      return 'reservations';
    case 'payments':
    case 'invoices':
      return 'payments';
    case 'staff_management':
      return 'staff_management';
    case 'staff_payments':
      return 'staff_payments';
    case 'reception_accounts':
      return 'reception_accounts';
    case 'guests':
      return 'guests';
    case 'reports':
      return 'reports';
    case 'accounting':
      return 'accounting';
    case 'subscriptions':
    case 'subscription':
      return 'subscriptions';
    case 'support_center':
    case 'support_chat':
    case 'communication':
      return 'support_center';
    case 'hotels':
      return 'hotels';
    case 'managers':
      return 'managers';
    case 'export_center':
      return 'export_center';
    case 'flutter_leverage':
      return 'flutter_leverage';
    case 'themes':
      return 'themes';
    case 'security_profile':
    case 'settings':
    case 'profile':
      return 'security_profile';
    default:
      return null;
  }
}

export function bumpSemver(version: string, bumpType: 'patch' | 'minor' | 'major'): string {
  const clean = version.trim().replace(/^v/i, '');
  const parts = clean.split('.').map(p => Number.parseInt(p, 10));
  const major = Number.isFinite(parts[0]) ? parts[0] : 1;
  const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
  const patch = Number.isFinite(parts[2]) ? parts[2] : 0;

  if (bumpType === 'major') return `v${major + 1}.0.0`;
  if (bumpType === 'minor') return `v${major}.${minor + 1}.0`;
  return `v${major}.${minor}.${patch + 1}`;
}

export function formatModuleTimestamp(date = new Date()): string {
  return date.toISOString().replace('T', ' ').substring(0, 16);
}
