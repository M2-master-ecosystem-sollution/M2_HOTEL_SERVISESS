import { FooterNavItemId, PortalType } from '../types';

export interface FooterNavConfigItem {
  id: FooterNavItemId;
  label: string;
  ariaLabel: string;
  description: string;
  isPublicPreview: boolean;
  requiresAuthForModule: boolean;
  allowedPortals: PortalType[];
  routesByPortal: Partial<Record<PortalType, { tab: string; serviceFilter?: string }>>;
}

/**
 * Authoritative configuration for the M2 Hotel Services Footer Navigation Bar.
 * Uses only existing application module tabs — zero duplicate or nonexistent routes.
 */
export const FOOTER_NAV_ITEMS: FooterNavConfigItem[] = [
  {
    id: 'rooms',
    label: 'Rooms',
    ariaLabel: 'Navigate to Rooms module',
    description: 'Browse suites, rates, and live room availability.',
    isPublicPreview: true,
    requiresAuthForModule: false,
    allowedPortals: ['user', 'reception', 'manager', 'super_admin'],
    routesByPortal: {
      user: { tab: 'room_gallery' },
      reception: { tab: 'room_gallery' },
      manager: { tab: 'room_gallery' },
      super_admin: { tab: 'room_gallery' }
    }
  },
  {
    id: 'dining',
    label: 'Dining',
    ariaLabel: 'Navigate to Restaurant and Dining module',
    description: 'In-room dining menus, fine cuisine, and kitchen dispatch.',
    isPublicPreview: true,
    requiresAuthForModule: false,
    allowedPortals: ['user', 'reception', 'manager'],
    routesByPortal: {
      user: { tab: 'room_service', serviceFilter: 'Dining' },
      reception: { tab: 'services', serviceFilter: 'Restaurant' },
      manager: { tab: 'services', serviceFilter: 'Restaurant' }
    }
  },
  {
    id: 'spa',
    label: 'Spa',
    ariaLabel: 'Navigate to Spa and Wellness module',
    description: 'Wellness therapies, massages, and private relaxation experiences.',
    isPublicPreview: true,
    requiresAuthForModule: false,
    allowedPortals: ['user', 'reception', 'manager'],
    routesByPortal: {
      user: { tab: 'spa_services', serviceFilter: 'Spa' },
      reception: { tab: 'services', serviceFilter: 'Spa' },
      manager: { tab: 'services', serviceFilter: 'Spa' }
    }
  },
  {
    id: 'services',
    label: 'Services',
    ariaLabel: 'Navigate to Hotel Services module',
    description: 'Housekeeping, laundry, airport transfers, and concierge desk.',
    isPublicPreview: true,
    requiresAuthForModule: false,
    allowedPortals: ['user', 'reception', 'manager'],
    routesByPortal: {
      user: { tab: 'room_service', serviceFilter: 'All' },
      reception: { tab: 'services', serviceFilter: 'all' },
      manager: { tab: 'services', serviceFilter: 'all' }
    }
  },
  {
    id: 'payments',
    label: 'Payments',
    ariaLabel: 'Navigate to Payments module (Protected)',
    description: 'Private billing, receipts, invoices, and financial ledgers.',
    isPublicPreview: false,
    requiresAuthForModule: true,
    allowedPortals: ['user', 'reception', 'manager', 'super_admin'],
    routesByPortal: {
      user: { tab: 'payments' },
      reception: { tab: 'payments' },
      manager: { tab: 'payments' },
      super_admin: { tab: 'accounting' }
    }
  },
  {
    id: 'reports',
    label: 'Reports',
    ariaLabel: 'Navigate to Reports module (Staff & Admin only)',
    description: 'Restricted occupancy analytics, revenue reports, and oversight.',
    isPublicPreview: false,
    requiresAuthForModule: true,
    allowedPortals: ['reception', 'manager', 'super_admin'],
    routesByPortal: {
      reception: { tab: 'reports' },
      manager: { tab: 'reports' },
      super_admin: { tab: 'reports' }
    }
  }
];

export interface ValidTabRegistry {
  user: string[];
  reception: string[];
  manager: string[];
  super_admin: string[];
}

export const REGISTERED_PORTAL_TABS: ValidTabRegistry = {
  user: [
    'home',
    'room_gallery',
    'schedules',
    'book_room',
    'available_rooms',
    'my_reservations',
    'room_service',
    'restaurant',
    'laundry',
    'spa_services',
    'spa',
    'airport_pickup',
    'tour_guide',
    'payments',
    'invoices',
    'support_chat',
    'profile',
    'settings'
  ],
  reception: [
    'dashboard',
    'room_gallery',
    'schedules',
    'reservations',
    'check_in',
    'check_out',
    'housekeeping',
    'payments',
    'services',
    'support_center',
    'communication',
    'notifications',
    'attendance_roster',
    'settings',
    'reports'
  ],
  manager: [
    'dashboard',
    'staff_management',
    'staff_payments',
    'reception_accounts',
    'room_gallery',
    'schedules',
    'reservations',
    'check_in',
    'check_out',
    'guests',
    'housekeeping',
    'payments',
    'services',
    'support_center',
    'communication',
    'notifications',
    'attendance_roster',
    'settings',
    'reports',
    'subscription'
  ],
  super_admin: [
    'dashboard',
    'modules',
    'managers',
    'room_gallery',
    'hotels',
    'accounting',
    'export_center',
    'support_center',
    'security_profile',
    'flutter_leverage',
    'themes',
    'reports',
    'subscriptions'
  ]
};

export function getFooterNavItem(id: FooterNavItemId): FooterNavConfigItem | undefined {
  return FOOTER_NAV_ITEMS.find(item => item.id === id);
}

export interface FooterRouteResolution {
  allowed: boolean;
  tab?: string;
  serviceFilter?: string;
  reason?: 'forbidden' | 'not_found';
}

export function resolveFooterRoute(
  itemId: FooterNavItemId,
  portal: PortalType
): FooterRouteResolution {
  const item = getFooterNavItem(itemId);
  if (!item) return { allowed: false, reason: 'not_found' };
  if (!item.allowedPortals.includes(portal)) {
    return { allowed: false, reason: 'forbidden' };
  }
  const route = item.routesByPortal[portal];
  if (!route) return { allowed: false, reason: 'not_found' };
  if (!REGISTERED_PORTAL_TABS[portal].includes(route.tab)) {
    return { allowed: false, reason: 'not_found' };
  }
  return { allowed: true, tab: route.tab, serviceFilter: route.serviceFilter };
}

export function getActiveFooterItemId(
  activeTab: string,
  portal: PortalType,
  lastSelectedFooterId?: FooterNavItemId | null
): FooterNavItemId | null {
  if (activeTab === 'room_gallery' || activeTab === 'rooms' || activeTab === 'book_room' || activeTab === 'available_rooms') {
    return 'rooms';
  }
  if (activeTab === 'reports') {
    return 'reports';
  }
  if (activeTab === 'payments' || activeTab === 'invoices' || activeTab === 'accounting') {
    return 'payments';
  }
  if (activeTab === 'spa_services' || activeTab === 'spa' || activeTab === 'airport_pickup' || activeTab === 'tour_guide') {
    return 'spa';
  }
  if (activeTab === 'restaurant') {
    return 'dining';
  }
  if (activeTab === 'room_service' || activeTab === 'services') {
    if (lastSelectedFooterId === 'dining' || lastSelectedFooterId === 'spa' || lastSelectedFooterId === 'services') {
      return lastSelectedFooterId;
    }
    return portal === 'user' ? 'dining' : 'services';
  }
  return null;
}

export function isValidTabForPortal(tab: string, portal: PortalType): boolean {
  return REGISTERED_PORTAL_TABS[portal].includes(tab);
}
