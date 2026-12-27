import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type AppLanguage = 'en' | 'ha';

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey) => string;
}

const translations = {
  en: {
    // Roles
    role_admin: 'Super Admin',
    role_manager: 'Manager',
    role_reception: 'Reception',
    role_guest: 'User',
    role_admin_terminal: 'Super Admin Terminal',
    role_manager_terminal: 'Manager Oversight',
    role_reception_desk: 'Reception Desk',
    role_guest_experience: 'Guest Experience',

    // Header & PWA
    install_app: 'Install App',
    install_ios: 'Install App',
    ios_install_title: 'Install M2 Hotels on iPhone / iPad',
    ios_install_step1: 'Tap the Share button in Safari.',
    ios_install_step2: 'Scroll down and tap Add to Home Screen.',
    close: 'Close',
    offline_banner: 'Offline Mode — Showing cached data.',
    live_sync: 'Live Sync',
    offline: 'Offline',
    exit: 'Exit',
    switch_language: 'Switch Language',

    // Sidebar — Guest
    nav_guest_home: 'Guest Dashboard',
    nav_room_gallery: 'Global Room Gallery & 360°',
    nav_my_reservations: 'My Bookings & Receipts',
    nav_guest_payments: 'Payment Center (₦ NGN)',
    nav_room_service: 'Room Services & Dining',
    nav_support_chat: '24/7 Support & Chat',
    nav_profile: 'Profile & Preferences',
    nav_exit_portal: 'Exit Portal',

    // Sidebar — Reception
    nav_reception_dashboard: 'Reception Dashboard',
    nav_reservations: 'Reserved Matrix (Real Live)',
    nav_reception_payments: 'Payment Terminal & Receipts',
    nav_services: 'Hotel Services Desk',
    nav_housekeeping: 'Housekeeping & Maintenance',
    nav_reports: 'Performance & Reports',
    nav_reception_support: 'Omni Support & Chat',
    nav_staff_settings: 'Staff Profile & Security',
    nav_exit_reception: 'Exit Reception',

    // Sidebar — Admin
    nav_admin_dashboard: 'AI Multi-Branch Dashboard',
    nav_modules: 'Modules',
    nav_managers: 'Manager Accounts (Engine)',
    nav_admin_gallery: 'Room Gallery (Live Indicators)',
    nav_hotels: 'Hotel Management (Staff & Branches)',
    nav_rooms: 'Rooms Master (Pricing & Photos)',
    nav_room_categories: 'Room Categories & Check-In/Out',
    nav_accounting: 'Account & Ledger Hub',
    nav_export_center: 'Export Center (Modules)',
    nav_admin_support: 'Omni Support & Chat Center',
    nav_security_profile: 'Admin Profile & 2FA Security',
    nav_flutter_leverage: 'Flutter Mobile Bridge & Cloud API',
    nav_themes: 'Themes (3 Style Skins)',
    nav_exit_terminal: 'Exit Terminal',

    // Housekeeping & Maintenance Board
    hk_title: 'Housekeeping & Maintenance Board',
    hk_subtitle: 'Live room turnover, staff assignments, and repair ticket tracking.',
    hk_export_csv: 'Export CSV',
    hk_new_ticket: 'Report Issue',
    hk_total_rooms: 'Total Rooms',
    hk_ready: 'Ready',
    hk_cleaning: 'Cleaning',
    hk_maintenance: 'Maintenance',
    hk_occupied: 'Occupied',
    hk_open_tickets: 'Open Tickets',
    hk_filter_all: 'All Statuses',
    hk_search_placeholder: 'Search room number, type, or staff...',
    hk_tab_rooms: 'Room Turnover',
    hk_tab_tickets: 'Maintenance Tickets',
    hk_assign_staff: 'Assign staff...',
    hk_unassigned: 'Unassigned',
    hk_mark_ready: 'Mark Ready',
    hk_mark_cleaning: 'Cleaning',
    hk_mark_maintenance: 'Maintenance',
    hk_ticket_room: 'Room',
    hk_ticket_issue: 'Issue Description',
    hk_ticket_priority: 'Priority',
    hk_ticket_assignee: 'Assigned To',
    hk_ticket_submit: 'Save Ticket',
    hk_ticket_resolve: 'Mark Resolved',
    hk_ticket_resolved: 'Resolved',
    hk_ticket_reopen: 'Reopen',
    hk_no_rooms: 'No rooms match this filter.',
    hk_no_tickets: 'No maintenance tickets yet. All rooms look great!',
    hk_saved_note: 'Assignments and tickets save automatically on this device.',
    hk_priority_low: 'Low',
    hk_priority_medium: 'Medium',
    hk_priority_high: 'High',
    hk_priority_urgent: 'Urgent',
  },
  ha: {
    // Roles
    role_admin: 'Babban Admin',
    role_manager: 'Manaja',
    role_reception: 'Reception',
    role_guest: 'Baƙo',
    role_admin_terminal: 'Sashen Babban Admin',
    role_manager_terminal: 'Sashen Manaja',
    role_reception_desk: 'Teburin Reception',
    role_guest_experience: 'Sashen Baƙi',

    // Header & PWA
    install_app: 'Saka App',
    install_ios: 'Saka App',
    ios_install_title: 'Saka M2 Hotels a iPhone / iPad',
    ios_install_step1: 'Danna maɓallin Share a cikin Safari.',
    ios_install_step2: 'Gangara ƙasa ka danna Add to Home Screen.',
    close: 'Rufe',
    offline_banner: 'Babu Network — Ana amfani da bayanan da aka adana.',
    live_sync: 'Haɗe Yanzu',
    offline: 'Babu Network',
    exit: 'Fita',
    switch_language: 'Canza Harshe',

    // Sidebar — Guest
    nav_guest_home: 'Shafin Baƙo',
    nav_room_gallery: 'Hotunan Ɗakuna & 360°',
    nav_my_reservations: 'Bookings Ɗina & Rasitoci',
    nav_guest_payments: 'Cibiyar Biyan Kuɗi (₦ NGN)',
    nav_room_service: 'Ayyukan Ɗaki & Abinci',
    nav_support_chat: 'Taimako & Chat 24/7',
    nav_profile: 'Bayanan Ni & Zaɓi',
    nav_exit_portal: 'Fita Daga Shafi',

    // Sidebar — Reception
    nav_reception_dashboard: 'Shafin Reception',
    nav_reservations: 'Jerin Reservations (Live)',
    nav_reception_payments: 'Karɓar Kuɗi & Rasitoci',
    nav_services: 'Teburin Ayyukan Otel',
    nav_housekeeping: 'Tsafta & Gyaran Ɗakuna',
    nav_reports: 'Rahotanni & Nazari',
    nav_reception_support: 'Sadarwa & Taimako',
    nav_staff_settings: 'Bayanin Ma’aikaci & Tsaro',
    nav_exit_reception: 'Fita Daga Reception',

    // Sidebar — Admin
    nav_admin_dashboard: 'Babban Dashboard na Rassa',
    nav_modules: 'Modules',
    nav_managers: 'Asusun Manajoji (Engine)',
    nav_admin_gallery: 'Hotunan Ɗakuna (Live)',
    nav_hotels: 'Gudanar da Otel (Ma’aikata & Rassa)',
    nav_rooms: 'Tsarin Ɗakuna (Farashi & Hotuna)',
    nav_room_categories: 'Nau’o’in Ɗakuna & Check-In/Out',
    nav_accounting: 'Lissafi & Asusun Kuɗi',
    nav_export_center: 'Cibiyar Fitar da Bayanai',
    nav_admin_support: 'Cibiyar Chat & Taimako',
    nav_security_profile: 'Admin & Tsaron 2FA',
    nav_flutter_leverage: 'Haɗin Flutter App & Cloud API',
    nav_themes: 'Themes (Skins Guda 3)',
    nav_exit_terminal: 'Fita Daga Tsari',

    // Housekeeping & Maintenance Board
    hk_title: 'Tsafta & Gyaran Ɗakuna',
    hk_subtitle: 'Duba halin tsaftar kowane ɗaki, raba aiki ga ma’aikata, da bin diddigin gyare-gyare.',
    hk_export_csv: 'Fitar da CSV',
    hk_new_ticket: 'Kai Ƙorafin Gyara',
    hk_total_rooms: 'Jimillar Ɗakuna',
    hk_ready: 'A Shirye',
    hk_cleaning: 'Ana Tsaftacewa',
    hk_maintenance: 'Ana Gyara',
    hk_occupied: 'Akwai Baƙo',
    hk_open_tickets: 'Gyare-gyare masu Jira',
    hk_filter_all: 'Duka',
    hk_search_placeholder: 'Nemi lambar ɗaki, nau’i, ko ma’aikaci...',
    hk_tab_rooms: 'Halin Ɗakuna',
    hk_tab_tickets: 'Tikiti na Gyara',
    hk_assign_staff: 'Sanya ma’aikaci...',
    hk_unassigned: 'Ba a sanya ba',
    hk_mark_ready: 'A Shirye',
    hk_mark_cleaning: 'Tsaftacewa',
    hk_mark_maintenance: 'Gyara',
    hk_ticket_room: 'Ɗaki',
    hk_ticket_issue: 'Bayanin Matsalar',
    hk_ticket_priority: 'Gaggawa',
    hk_ticket_assignee: 'Wanda zai yi',
    hk_ticket_submit: 'Ajiye Tikiti',
    hk_ticket_resolve: 'An Gyara',
    hk_ticket_resolved: 'An Kammala',
    hk_ticket_reopen: 'Sake Buɗewa',
    hk_no_rooms: 'Babu ɗakin da ya dace da wannan nema.',
    hk_no_tickets: 'Babu matsalar gyara a halin yanzu. Komai yana lafiya!',
    hk_saved_note: 'Ayyuka da tikitin gyara suna adana kansu a wannan na’ura.',
    hk_priority_low: 'Ƙarama',
    hk_priority_medium: 'Matsakaici',
    hk_priority_high: 'Babba',
    hk_priority_urgent: 'Gaggawa Sosai',
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

const STORAGE_KEY = 'm2_hotels_language';

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    if (typeof window === 'undefined') return 'en';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'ha' ? 'ha' : 'en';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, language);
      document.documentElement.lang = language;
    }
  }, [language]);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState(prev => (prev === 'en' ? 'ha' : 'en'));
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => translations[language][key] ?? translations.en[key] ?? key,
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
