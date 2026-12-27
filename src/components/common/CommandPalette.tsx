import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  BedDouble,
  Users,
  CalendarCheck,
  Compass,
  X,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  setActiveTab: (tab: string) => void;
}

interface SearchItem {
  id: string;
  group: 'pages' | 'rooms' | 'bookings' | 'staff';
  title: string;
  subtitle: string;
  targetTab: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  setActiveTab,
}) => {
  const { currentRole, rooms, bookings, staff, formatCurrency, lockedHotelBranch } = useApp();
  const { t, language } = useLanguage();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const allItems = useMemo<SearchItem[]>(() => {
    const pages: SearchItem[] =
      currentRole === 'guest'
        ? [
            { id: 'p-home', group: 'pages', title: t('nav_guest_home'), subtitle: 'Dashboard', targetTab: 'home', icon: Compass },
            { id: 'p-gal', group: 'pages', title: t('nav_room_gallery'), subtitle: '360° Rooms', targetTab: 'room_gallery', icon: Compass },
            { id: 'p-sch', group: 'pages', title: 'Hotel Schedules & Items', subtitle: 'Activities & Uploads', targetTab: 'schedules', icon: Compass },
            { id: 'p-book', group: 'pages', title: t('nav_my_reservations'), subtitle: 'Bookings', targetTab: 'my_reservations', icon: Compass },
            { id: 'p-pay', group: 'pages', title: t('nav_guest_payments'), subtitle: 'Payments', targetTab: 'payments', icon: Compass },
            { id: 'p-srv', group: 'pages', title: t('nav_room_service'), subtitle: 'Dining', targetTab: 'room_service', icon: Compass },
            { id: 'p-chat', group: 'pages', title: t('nav_support_chat'), subtitle: 'Support', targetTab: 'support_chat', icon: Compass },
            { id: 'p-prof', group: 'pages', title: t('nav_profile'), subtitle: 'Account', targetTab: 'profile', icon: Compass },
          ]
        : currentRole === 'manager'
        ? [
            { id: 'p-dash', group: 'pages', title: 'Manager Dashboard', subtitle: 'Overview', targetTab: 'dashboard', icon: Compass },
            { id: 'p-stf', group: 'pages', title: 'Staff Supervision', subtitle: 'Reception & Duty', targetTab: 'staff_management', icon: Compass },
            { id: 'p-sal', group: 'pages', title: 'Staff Salary & Payroll', subtitle: 'PDF / Excel Bank Export', targetTab: 'staff_payments', icon: Compass },
            { id: 'p-rec-uid', group: 'pages', title: 'Reception Staff UIDs', subtitle: 'Generate M2-REC Logins', targetTab: 'reception_accounts', icon: Compass },
            { id: 'p-gal', group: 'pages', title: t('nav_room_gallery'), subtitle: 'Rooms', targetTab: 'room_gallery', icon: Compass },
            { id: 'p-sch', group: 'pages', title: 'Schedules & Uploads', subtitle: 'Hotel Activities & Items', targetTab: 'schedules', icon: Compass },
            { id: 'p-res', group: 'pages', title: 'Booking Management', subtitle: 'Check-In/Out', targetTab: 'reservations', icon: Compass },
            { id: 'p-gst', group: 'pages', title: 'Guest Management', subtitle: 'Branch Guests', targetTab: 'guests', icon: Compass },
            { id: 'p-hk', group: 'pages', title: t('nav_housekeeping'), subtitle: 'Cleaning & Repairs', targetTab: 'housekeeping', icon: Compass },
            { id: 'p-srv', group: 'pages', title: 'Dining, Spa & Services', subtitle: 'Operations', targetTab: 'services', icon: Compass },
            { id: 'p-pay', group: 'pages', title: 'Branch Payments', subtitle: 'Revenue', targetTab: 'payments', icon: Compass },
            { id: 'p-rep', group: 'pages', title: t('nav_reports'), subtitle: 'Branch Reports', targetTab: 'reports', icon: Compass },
            { id: 'p-sub', group: 'pages', title: 'Annual Subscription', subtitle: 'Plan, Bank Transfer & Receipt', targetTab: 'subscription', icon: Compass },
            { id: 'p-set', group: 'pages', title: 'Security & Permissions', subtitle: 'Password & RBAC', targetTab: 'settings', icon: Compass },
          ]
        : currentRole === 'reception'
        ? [
            { id: 'p-dash', group: 'pages', title: t('nav_reception_dashboard'), subtitle: 'Terminal', targetTab: 'dashboard', icon: Compass },
            { id: 'p-gal', group: 'pages', title: t('nav_room_gallery'), subtitle: 'Gallery', targetTab: 'room_gallery', icon: Compass },
            { id: 'p-sch', group: 'pages', title: 'Schedules & Uploads', subtitle: 'Hotel Activities & Items', targetTab: 'schedules', icon: Compass },
            { id: 'p-res', group: 'pages', title: t('nav_reservations'), subtitle: 'Check-In/Out', targetTab: 'reservations', icon: Compass },
            { id: 'p-hk', group: 'pages', title: t('nav_housekeeping'), subtitle: 'Cleaning & Repairs', targetTab: 'housekeeping', icon: Compass },
            { id: 'p-pay', group: 'pages', title: t('nav_reception_payments'), subtitle: 'POS & Receipts', targetTab: 'payments', icon: Compass },
            { id: 'p-srv', group: 'pages', title: t('nav_services'), subtitle: 'Hotel Services', targetTab: 'services', icon: Compass },
            { id: 'p-chat', group: 'pages', title: t('nav_reception_support'), subtitle: 'Live Chat', targetTab: 'support_center', icon: Compass },
            { id: 'p-set', group: 'pages', title: t('nav_staff_settings'), subtitle: 'Security', targetTab: 'settings', icon: Compass },
          ]
        : [
            { id: 'p-dash', group: 'pages', title: t('nav_admin_dashboard'), subtitle: 'Overview', targetTab: 'dashboard', icon: Compass },
            { id: 'p-mods', group: 'pages', title: 'Modules', subtitle: 'Update, Upgrade, Replace & Freeze Live Modules', targetTab: 'modules', icon: Compass },
            { id: 'p-mgr', group: 'pages', title: t('nav_managers'), subtitle: 'Create & Manage Managers', targetTab: 'managers', icon: Compass },
            { id: 'p-hot', group: 'pages', title: t('nav_hotels'), subtitle: 'Branches & Staff', targetTab: 'hotels', icon: Compass },
            { id: 'p-gal', group: 'pages', title: t('nav_admin_gallery'), subtitle: 'Live Gallery', targetTab: 'room_gallery', icon: Compass },
            { id: 'p-acc', group: 'pages', title: t('nav_accounting'), subtitle: 'Ledger', targetTab: 'accounting', icon: Compass },
            { id: 'p-subs', group: 'pages', title: 'Subscriptions (UAS)', subtitle: 'Universal Annual Engine', targetTab: 'subscriptions', icon: Compass },
            { id: 'p-exp', group: 'pages', title: t('nav_export_center'), subtitle: 'Exports', targetTab: 'export_center', icon: Compass },
            { id: 'p-chat', group: 'pages', title: t('nav_admin_support'), subtitle: 'Support Center', targetTab: 'support_center', icon: Compass },
            { id: 'p-sec', group: 'pages', title: t('nav_security_profile'), subtitle: '2FA & Profile', targetTab: 'security_profile', icon: Compass },
            { id: 'p-flt', group: 'pages', title: t('nav_flutter_leverage'), subtitle: 'Mobile API', targetTab: 'flutter_leverage', icon: Compass },
            { id: 'p-thm', group: 'pages', title: t('nav_themes'), subtitle: 'Themes Studio', targetTab: 'themes', icon: Compass },
          ];

    const scopedRoomsList =
      currentRole === 'admin'
        ? rooms || []
        : lockedHotelBranch
        ? (rooms || []).filter(r => r.branch === lockedHotelBranch)
        : [];

    const roomItems: SearchItem[] = scopedRoomsList.slice(0, 40).map(r => ({
      id: `r-${r.id}`,
      group: 'rooms',
      title: `Room ${r.number} — ${r.type}`,
      subtitle: `${r.branch} · ${formatCurrency(r.pricePerNight)} · ${r.status}`,
      targetTab: 'room_gallery',
      icon: BedDouble,
    }));

    const scopedBookingsList =
      currentRole === 'admin'
        ? bookings || []
        : lockedHotelBranch
        ? (bookings || []).filter(b => b.branch === lockedHotelBranch)
        : [];

    const bookingItems: SearchItem[] =
      currentRole === 'guest'
        ? []
        : scopedBookingsList.slice(0, 30).map(b => ({
            id: `b-${b.id}`,
            group: 'bookings',
            title: `${b.guestName} (Room ${b.roomNumber})`,
            subtitle: `${b.branch} · ${b.status} · ${b.paymentStatus}`,
            targetTab: currentRole === 'admin' ? 'dashboard' : 'reservations',
            icon: CalendarCheck,
          }));

    const staffItems: SearchItem[] =
      currentRole === 'admin'
        ? (staff || []).slice(0, 30).map(s => ({
            id: `s-${s.id}`,
            group: 'staff',
            title: `${s.name} — ${s.category}`,
            subtitle: `${s.branch} · ${s.phone}`,
            targetTab: 'hotels',
            icon: Users,
          }))
        : [];

    return [...pages, ...roomItems, ...bookingItems, ...staffItems];
  }, [currentRole, rooms, bookings, staff, t, formatCurrency, lockedHotelBranch]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 12);
    return allItems
      .filter(
        item =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [allItems, query]);

  const handleSelect = (item: SearchItem) => {
    setActiveTab(item.targetTab);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => (prev + 1) % Math.max(filtered.length, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => (prev - 1 + Math.max(filtered.length, 1)) % Math.max(filtered.length, 1));
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      handleSelect(filtered[activeIndex]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/55 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-3xl bg-white dark:bg-[#1e261f] border border-[#e2ddd4] dark:border-[#354337] shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#ede8e0] dark:border-[#2b362d]">
          <Search className="w-4 h-4 text-[#2c5530] dark:text-[#b7e3bd] flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={
              language === 'ha'
                ? 'Nemi shafi, ɗaki, baƙo, ko ma’aikaci...'
                : 'Jump to page, room, guest, or staff...'
            }
            className="flex-1 bg-transparent text-sm text-[#2c332d] dark:text-[#f8f5f0] placeholder:text-[#8a8a8a] focus:outline-none"
          />
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#ede8e0] dark:hover:bg-[#2b362d] text-[#6b726c] cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 custom-scrollbar">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#6b726c] dark:text-[#a4ada5]">
              {language === 'ha' ? 'Babu abin da ya dace da nemanka.' : 'No matching results found.'}
            </p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#2c5530] text-white'
                      : 'text-[#2c332d] dark:text-[#ede8e0] hover:bg-[#f8f5f0] dark:hover:bg-[#273229]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 ${
                      isSelected ? 'text-white' : 'text-[#5a6a5d] dark:text-[#a8d5af]'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold truncate">{item.title}</p>
                    <p
                      className={`text-[11px] truncate ${
                        isSelected ? 'text-white/80' : 'text-[#6b726c] dark:text-[#a4ada5]'
                      }`}
                    >
                      {item.subtitle}
                    </p>
                  </div>
                  <ArrowRight
                    className={`w-3.5 h-3.5 flex-shrink-0 ${
                      isSelected ? 'opacity-100' : 'opacity-30'
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-[#ede8e0] dark:border-[#2b362d] bg-[#f8f5f0]/70 dark:bg-[#181f19]/70 flex items-center justify-between text-[10px] text-[#6b726c] dark:text-[#a4ada5]">
          <span>↑↓ Navigate · Enter Select · Esc Close</span>
          <span className="font-mono font-bold">Ctrl / ⌘ + K</span>
        </div>
      </div>
    </div>
  );
};
