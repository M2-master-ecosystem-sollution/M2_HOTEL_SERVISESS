export type M2AppKey = 'm2_hotels' | 'm2_wallet' | 'm2_schools' | 'm2_ledgerbook';

export interface M2SplashFeature {
  label: string;
  sublabel: string;
  iconName: 'bed' | 'shield' | 'clock' | 'sparkles' | 'wallet' | 'graduation' | 'book' | 'users';
}

export interface M2AppSplashConfig {
  id: M2AppKey;
  brandPrefix: string;
  appName: string;
  shortBadge: string;
  headline: string;
  accentHeadline: string;
  tagline: string;
  ctaLabel: string;
  subtitleBadge?: string;
  heroImage?: string;
  iconName: 'hotel' | 'wallet' | 'school' | 'ledger';
  theme: {
    bgFrom: string;
    bgVia: string;
    bgTo: string;
    primaryHex: string;
    secondaryHex: string;
    accentHex: string;
    glowRgba: string;
    secondaryGlowRgba: string;
    badgeBgClass: string;
    badgeTextClass: string;
    buttonClass: string;
    accentTextClass: string;
    borderAccentClass: string;
    ringGlowClass: string;
  };
  stats: Array<{ value: string; label: string }>;
  features: M2SplashFeature[];
  footerNote: string;
}

/**
 * Single Universal Splash Screen Engine configuration registry
 * for every app in the M2 Ecosystem.
 *
 * Each app renders its own isolated branding, colors, icon, and copy,
 * then navigates exclusively into THAT app's standalone Login Screen.
 * Logins are never merged across apps.
 */
export const M2_APPS_SPLASH_CONFIG: Record<M2AppKey, M2AppSplashConfig> = {
  m2_hotels: {
    id: 'm2_hotels',
    brandPrefix: 'M2 ECOSYSTEM',
    appName: 'M2 Hotels',
    shortBadge: 'Hospitality Command Suite',
    headline: 'Refined Hospitality,',
    accentHeadline: 'Engineered Live.',
    tagline:
      'A unified hotel platform for live room galleries, guest bookings, staff attendance, and weekly rosters.',
    ctaLabel: 'Enter Portal',
    subtitleBadge: 'HOTEL MANAGEMENT PLATFORM',
    heroImage: '/assets/aistudio/file_00000000a23891f4b1101404e9354563_8f43f6bf.png',
    iconName: 'hotel',
    theme: {
      bgFrom: '#03120c',
      bgVia: '#042216',
      bgTo: '#021810',
      primaryHex: '#10b981',
      secondaryHex: '#047857',
      accentHex: '#34f5a8',
      glowRgba: 'rgba(52, 245, 168, 0.24)',
      secondaryGlowRgba: 'rgba(217, 179, 88, 0.2)',
      badgeBgClass: 'bg-emerald-500/15 border-emerald-400/40',
      badgeTextClass: 'text-emerald-300',
      buttonClass:
        'bg-[#031f14]/90 hover:bg-[#063322] text-white border-2 border-[#34f5a8] shadow-[0_0_24px_rgba(52,245,168,0.48),inset_0_0_14px_rgba(52,245,168,0.18)]',
      accentTextClass: 'bg-gradient-to-r from-[#45f9b0] via-[#2fe69d] to-[#17c982] bg-clip-text text-transparent',
      borderAccentClass: 'border-emerald-400/30',
      ringGlowClass: 'from-emerald-400/50 via-teal-500/30 to-amber-400/35'
    },
    stats: [
      { value: '20', label: 'Sample Rooms / Hotel' },
      { value: '4 Portals', label: 'Role-Isolated Access' },
      { value: 'Live Sync', label: 'Attendance & Roster' }
    ],
    features: [
      { label: 'Rooms Gallery', sublabel: 'Live prices, photos & 360°', iconName: 'bed' },
      { label: 'Staff Attendance', sublabel: 'Real check-in & check-out', iconName: 'clock' },
      { label: 'Weekly Roster', sublabel: 'Post duty shifts to desk', iconName: 'users' },
      { label: 'Secure Portals', sublabel: 'Isolated hotel operations', iconName: 'shield' }
    ],
    footerNote: 'M2 Hotels standalone portal • Independent login & isolated hotel data'
  },
  m2_wallet: {
    id: 'm2_wallet',
    brandPrefix: 'M2 ECOSYSTEM',
    appName: 'M2 Wallet',
    shortBadge: 'Digital Payments & Treasury',
    headline: 'Smart Payments,',
    accentHeadline: 'Built for Speed.',
    tagline: 'Instant transfers, reconciled receipts, multi-currency balances, and encrypted settlement vaults across the M2 network.',
    ctaLabel: 'Enter Portal',
    iconName: 'wallet',
    theme: {
      bgFrom: '#050b16',
      bgVia: '#0b1830',
      bgTo: '#060c19',
      primaryHex: '#3b82f6',
      secondaryHex: '#0ea5e9',
      accentHex: '#38bdf8',
      glowRgba: 'rgba(59, 130, 246, 0.25)',
      secondaryGlowRgba: 'rgba(56, 189, 248, 0.16)',
      badgeBgClass: 'bg-blue-500/15 border-blue-400/35',
      badgeTextClass: 'text-blue-300',
      buttonClass: 'bg-gradient-to-r from-[#2563eb] to-[#0ea5e9] hover:from-[#3b82f6] hover:to-[#38bdf8] text-white shadow-[0_14px_38px_rgba(37,99,235,0.38)]',
      accentTextClass: 'bg-gradient-to-r from-sky-300 via-blue-200 to-indigo-300 bg-clip-text text-transparent',
      borderAccentClass: 'border-blue-400/25',
      ringGlowClass: 'from-blue-400/50 via-sky-500/30 to-indigo-400/40'
    },
    stats: [
      { value: 'Instant', label: 'Settlement Rails' },
      { value: 'AES-256', label: 'Vault Encryption' },
      { value: '24/7', label: 'Live Reconciliation' }
    ],
    features: [
      { label: 'Digital Vault', sublabel: 'Multi-wallet balances', iconName: 'wallet' },
      { label: 'Zero Friction', sublabel: 'Instant bank transfers', iconName: 'sparkles' },
      { label: 'Audit Logs', sublabel: 'Verified payment slips', iconName: 'shield' },
      { label: 'Real-Time FX', sublabel: 'Smart currency rates', iconName: 'clock' }
    ],
    footerNote: 'M2 Wallet standalone portal • Separate authentication'
  },
  m2_schools: {
    id: 'm2_schools',
    brandPrefix: 'M2 ECOSYSTEM',
    appName: 'M2 Schools',
    shortBadge: 'Academic & Campus Suite',
    headline: 'Modern Learning,',
    accentHeadline: 'Connected Daily.',
    tagline: 'Attendance, digital gradebooks, timetable scheduling, parent updates, and fee tracking in one refined campus platform.',
    ctaLabel: 'Enter Portal',
    iconName: 'school',
    theme: {
      bgFrom: '#0b0817',
      bgVia: '#151030',
      bgTo: '#090714',
      primaryHex: '#8b5cf6',
      secondaryHex: '#6366f1',
      accentHex: '#c4b5fd',
      glowRgba: 'rgba(139, 92, 246, 0.25)',
      secondaryGlowRgba: 'rgba(99, 102, 241, 0.16)',
      badgeBgClass: 'bg-violet-500/15 border-violet-400/35',
      badgeTextClass: 'text-violet-300',
      buttonClass: 'bg-gradient-to-r from-[#7c3aed] to-[#4f46e5] hover:from-[#8b5cf6] hover:to-[#6366f1] text-white shadow-[0_14px_38px_rgba(124,58,237,0.38)]',
      accentTextClass: 'bg-gradient-to-r from-violet-300 via-purple-200 to-indigo-300 bg-clip-text text-transparent',
      borderAccentClass: 'border-violet-400/25',
      ringGlowClass: 'from-violet-400/50 via-indigo-500/30 to-fuchsia-400/40'
    },
    stats: [
      { value: 'Live', label: 'Class Attendance' },
      { value: 'Smart', label: 'Results & Reports' },
      { value: 'Unified', label: 'Fee Records' }
    ],
    features: [
      { label: 'Campus Hub', sublabel: 'Students & teachers', iconName: 'graduation' },
      { label: 'Timetables', sublabel: 'Automated schedules', iconName: 'clock' },
      { label: 'Gradebook', sublabel: 'Term reports & analytics', iconName: 'book' },
      { label: 'Secure Access', sublabel: 'Role-protected portals', iconName: 'shield' }
    ],
    footerNote: 'M2 Schools standalone portal • Separate authentication'
  },
  m2_ledgerbook: {
    id: 'm2_ledgerbook',
    brandPrefix: 'M2 ECOSYSTEM',
    appName: 'M2 LedgerBook',
    shortBadge: 'Smart Accounting & Inventory',
    headline: 'Every Naira Tracked,',
    accentHeadline: 'Zero Guesswork.',
    tagline: 'Daily sales books, debtor reminders, stock counts, profit reports, and printable receipts designed for fast-moving businesses.',
    ctaLabel: 'Enter Portal',
    iconName: 'ledger',
    theme: {
      bgFrom: '#140c05',
      bgVia: '#22150a',
      bgTo: '#110a04',
      primaryHex: '#f59e0b',
      secondaryHex: '#d97706',
      accentHex: '#fde68a',
      glowRgba: 'rgba(245, 158, 11, 0.24)',
      secondaryGlowRgba: 'rgba(217, 119, 6, 0.16)',
      badgeBgClass: 'bg-amber-500/15 border-amber-400/35',
      badgeTextClass: 'text-amber-300',
      buttonClass: 'bg-gradient-to-r from-[#d97706] to-[#b45309] hover:from-[#f59e0b] hover:to-[#d97706] text-white shadow-[0_14px_38px_rgba(217,119,6,0.38)]',
      accentTextClass: 'bg-gradient-to-r from-amber-200 via-yellow-200 to-orange-300 bg-clip-text text-transparent',
      borderAccentClass: 'border-amber-400/25',
      ringGlowClass: 'from-amber-400/50 via-yellow-500/30 to-orange-400/40'
    },
    stats: [
      { value: 'Real-Time', label: 'Profit & Loss' },
      { value: 'Clean', label: 'Stock Tracking' },
      { value: 'Instant', label: 'PDF Receipts' }
    ],
    features: [
      { label: 'Sales Ledger', sublabel: 'Cash, POS & transfers', iconName: 'book' },
      { label: 'Inventory', sublabel: 'Low-stock alerts', iconName: 'sparkles' },
      { label: 'Payroll Ready', sublabel: 'Staff expense logs', iconName: 'users' },
      { label: 'Protected Books', sublabel: 'Encrypted local sync', iconName: 'shield' }
    ],
    footerNote: 'M2 LedgerBook standalone portal • Separate authentication'
  }
};

export const ACTIVE_M2_APP_KEY: M2AppKey = 'm2_hotels';
