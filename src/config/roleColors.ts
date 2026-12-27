import { PortalType } from '../types';

export interface LockedRolePalette {
  bg: string;
  border: string;
  text: string;
  hoverBg: string;
  activeItemBg: string;
  activeItemText: string;
  badgeBg: string;
  badgeText: string;
  mutedText: string;
  divider: string;
}

/**
 * Permanent, immutable role color palettes matching each role's Header color.
 * These are strictly locked via [data-role-*] CSS rules in src/index.css so
 * switching themes or skins NEVER alters a role's header, login button, or nav bars.
 */
export const LOCKED_ROLE_PALETTES: Record<PortalType, LockedRolePalette> = {
  super_admin: {
    bg: '#facc15',
    border: '#ca8a04',
    text: '#1a1400',
    hoverBg: 'rgba(26, 20, 0, 0.12)',
    activeItemBg: '#1a1400',
    activeItemText: '#facc15',
    badgeBg: '#1a1400',
    badgeText: '#facc15',
    mutedText: 'rgba(26, 20, 0, 0.72)',
    divider: 'rgba(26, 20, 0, 0.22)',
  },
  reception: {
    bg: '#1d4ed8',
    border: '#1e3a8a',
    text: '#ffffff',
    hoverBg: 'rgba(255, 255, 255, 0.16)',
    activeItemBg: '#ffffff',
    activeItemText: '#1d4ed8',
    badgeBg: '#ffffff',
    badgeText: '#1d4ed8',
    mutedText: 'rgba(255, 255, 255, 0.8)',
    divider: 'rgba(255, 255, 255, 0.22)',
  },
  user: {
    bg: '#15803d',
    border: '#166534',
    text: '#ffffff',
    hoverBg: 'rgba(255, 255, 255, 0.16)',
    activeItemBg: '#ffffff',
    activeItemText: '#15803d',
    badgeBg: '#ffffff',
    badgeText: '#15803d',
    mutedText: 'rgba(255, 255, 255, 0.82)',
    divider: 'rgba(255, 255, 255, 0.22)',
  },
  manager: {
    bg: '#0f766e',
    border: '#115e59',
    text: '#ffffff',
    hoverBg: 'rgba(255, 255, 255, 0.16)',
    activeItemBg: '#ffffff',
    activeItemText: '#0f766e',
    badgeBg: '#ffffff',
    badgeText: '#0f766e',
    mutedText: 'rgba(255, 255, 255, 0.82)',
    divider: 'rgba(255, 255, 255, 0.22)',
  },
};

export const ROLE_NAV_CLASSES: Record<
  PortalType,
  {
    surface: string;
    divider: string;
    brandBox: string;
    title: string;
    subtitle: string;
    itemIdle: string;
    itemActive: string;
    itemDanger: string;
    badge: string;
    footerBg: string;
    avatarBorder: string;
    tooltip: string;
    mobileItemActive: string;
    mobileItemIdle: string;
    loginButton: string;
  }
> = {
  super_admin: {
    surface: 'bg-[#facc15] border-[#ca8a04] text-[#1a1400]',
    divider: 'border-black/20',
    brandBox: 'bg-[#1a1400] text-[#facc15] border border-black/30 hover:bg-black/85',
    title: 'text-[#1a1400]',
    subtitle: 'text-[#1a1400]/75',
    itemIdle: 'text-[#1a1400] hover:bg-black/10',
    itemActive: 'bg-[#1a1400] text-[#facc15] font-bold',
    itemDanger: 'text-[#7f1d1d] hover:bg-[#991b1b] hover:text-white',
    badge: 'bg-[#1a1400] text-[#facc15]',
    footerBg: 'bg-black/8 border-black/20',
    avatarBorder: 'border-[#1a1400]/50',
    tooltip: 'bg-[#1a1400] text-[#facc15]',
    mobileItemActive: 'bg-[#1a1400] text-[#facc15] font-bold',
    mobileItemIdle: 'text-[#1a1400]/80 hover:bg-black/10',
    loginButton: 'bg-[#facc15] hover:bg-[#eab308] border border-[#ca8a04] text-[#1a1400]',
  },
  reception: {
    surface: 'bg-[#1d4ed8] border-[#1e3a8a] text-white',
    divider: 'border-white/20',
    brandBox: 'bg-white/20 text-white border border-white/30 hover:bg-white/30',
    title: 'text-white',
    subtitle: 'text-white/80',
    itemIdle: 'text-white hover:bg-white/15',
    itemActive: 'bg-white text-[#1d4ed8] font-bold',
    itemDanger: 'text-red-100 hover:bg-[#dc2626] hover:text-white',
    badge: 'bg-white text-[#1d4ed8]',
    footerBg: 'bg-black/15 border-white/20',
    avatarBorder: 'border-white/60',
    tooltip: 'bg-[#1e3a8a] text-white',
    mobileItemActive: 'bg-white text-[#1d4ed8] font-bold',
    mobileItemIdle: 'text-white/85 hover:bg-white/15',
    loginButton: 'bg-[#1d4ed8] hover:bg-[#1e40af] border border-[#1e3a8a] text-white',
  },
  user: {
    surface: 'bg-[#15803d] border-[#166534] text-white',
    divider: 'border-white/20',
    brandBox: 'bg-white/20 text-white border border-white/30 hover:bg-white/30',
    title: 'text-white',
    subtitle: 'text-white/80',
    itemIdle: 'text-white hover:bg-white/15',
    itemActive: 'bg-white text-[#15803d] font-bold',
    itemDanger: 'text-red-100 hover:bg-[#dc2626] hover:text-white',
    badge: 'bg-white text-[#15803d]',
    footerBg: 'bg-black/15 border-white/20',
    avatarBorder: 'border-white/60',
    tooltip: 'bg-[#166534] text-white',
    mobileItemActive: 'bg-white text-[#15803d] font-bold',
    mobileItemIdle: 'text-white/85 hover:bg-white/15',
    loginButton: 'bg-[#15803d] hover:bg-[#166534] border border-[#166534] text-white',
  },
  manager: {
    surface: 'bg-[#0f766e] border-[#115e59] text-white',
    divider: 'border-white/20',
    brandBox: 'bg-white/20 text-white border border-white/30 hover:bg-white/30',
    title: 'text-white',
    subtitle: 'text-white/80',
    itemIdle: 'text-white hover:bg-white/15',
    itemActive: 'bg-white text-[#0f766e] font-bold',
    itemDanger: 'text-red-100 hover:bg-[#dc2626] hover:text-white',
    badge: 'bg-white text-[#0f766e]',
    footerBg: 'bg-black/15 border-white/20',
    avatarBorder: 'border-white/60',
    tooltip: 'bg-[#115e59] text-white',
    mobileItemActive: 'bg-white text-[#0f766e] font-bold',
    mobileItemIdle: 'text-white/85 hover:bg-white/15',
    loginButton: 'bg-[#0f766e] hover:bg-[#115e59] border border-[#115e59] text-white',
  },
};
