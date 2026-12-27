import { ThemeProfile, MotionProfile, ThemeEngineConfig } from '../types';

/**
 * M2 HOTEL SERVICES — Authoritative 3-Skin Global Theme System
 * Strictly limited to 3 cohesive, high-contrast style skins that apply across
 * the entire application for all roles.
 *
 * NOTE: Role Header colors are permanently hardcoded independently of skins:
 * - Super Admin: Yellow (#facc15)
 * - Reception:   Blue   (#1d4ed8)
 * - User/Guest:  Green  (#15803d)
 * - Manager:     Teal   (#0f766e)
 */
export const THEME_PROFILES: ThemeProfile[] = [
  {
    id: 'skin_obsidian_navy',
    name: 'Midnight Navy & Cyan',
    category: 'technology',
    description: 'Signature deep navy glass skin with electric cyan accents, crisp white typography, and glowing borders.',
    tagline: 'Presidential Penthouse & Diplomatic Grandeur',
    primaryHex: '#0284c7',
    accentHex: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.42)',
    bgGradient: 'bg-[#061229]',
    cardBg: 'bg-[#0c2046]/92 backdrop-blur-xl border-[#1d4585]/80',
    accentBg: 'bg-[#0284c7]',
    accentText: 'text-[#38bdf8]',
    buttonGradient: 'bg-gradient-to-r from-[#0284c7] to-[#2563eb] hover:from-[#0369a1] hover:to-[#1d4ed8] text-white',
    orbColor1: 'bg-[#0ea5e9]/28',
    orbColor2: 'bg-[#2563eb]/28',
    tokens: {
      primary: '#0284c7',
      primaryHover: '#0369a1',
      accent: '#38bdf8',
      accentText: '#061229',
      bgLight: '#061229',
      bgDark: '#061229',
      cardLight: '#0c2046',
      cardDark: '#0c2046',
      borderLight: '#1d4585',
      borderDark: '#1d4585',
      glowColor: 'rgba(56, 189, 248, 0.42)',
      surface3d: '#10295a',
      textLight: '#f0f9ff',
      textDark: '#f0f9ff'
    },
    previewColors: ['#061229', '#0c2046', '#0284c7', '#38bdf8']
  },
  {
    id: 'skin_forest_ivory',
    name: 'Botanical Forest & Ivory',
    category: 'professional',
    description: 'Warm ivory daylight canvas with rich emerald forest accents and balanced deep-charcoal readability.',
    tagline: 'Natural Organic Sanctuary & Eco Hospitality',
    primaryHex: '#2c5530',
    accentHex: '#b7e3bd',
    glowColor: 'rgba(44, 85, 48, 0.35)',
    bgGradient: 'bg-[#142017]',
    cardBg: 'bg-[#1d2d21]/90 backdrop-blur-xl border-[#2d4232]/75',
    accentBg: 'bg-[#2c5530]',
    accentText: 'text-[#b7e3bd]',
    buttonGradient: 'bg-[#2c5530] hover:bg-[#224426] text-white',
    orbColor1: 'bg-[#2c5530]/35',
    orbColor2: 'bg-[#4d7c54]/25',
    tokens: {
      primary: '#2c5530',
      primaryHover: '#224426',
      accent: '#b7e3bd',
      accentText: '#142017',
      bgLight: '#f8f5f0',
      bgDark: '#142017',
      cardLight: '#ffffff',
      cardDark: '#1d2d21',
      borderLight: '#ddd6ca',
      borderDark: '#2f4534',
      glowColor: 'rgba(44, 85, 48, 0.35)',
      surface3d: '#233628',
      textLight: '#1f2920',
      textDark: '#edf7ef'
    },
    previewColors: ['#f8f5f0', '#2c5530', '#b7e3bd', '#142017']
  },
  {
    id: 'skin_electric_purple',
    name: 'Electric Violet & Purple',
    category: 'premium',
    description: 'Deep plum-violet glass surfaces with luminous neon magenta-purple borders, crisp white text, and glowing controls.',
    tagline: 'Luminous Violet Luxury & Unified Command',
    primaryHex: '#9333ea',
    accentHex: '#e879f9',
    glowColor: 'rgba(217, 70, 239, 0.45)',
    bgGradient: 'bg-[#0e0220]',
    cardBg: 'bg-[#220746]/92 backdrop-blur-xl border-[#c026d3]/80',
    accentBg: 'bg-[#9333ea]',
    accentText: 'text-[#f0abfc]',
    buttonGradient: 'bg-gradient-to-r from-[#7e22ce] to-[#d946ef] hover:from-[#6b21a8] hover:to-[#c026d3] text-white',
    orbColor1: 'bg-[#d946ef]/30',
    orbColor2: 'bg-[#7c3aed]/32',
    tokens: {
      primary: '#9333ea',
      primaryHover: '#7e22ce',
      accent: '#e879f9',
      accentText: '#0e0220',
      bgLight: '#0e0220',
      bgDark: '#0e0220',
      cardLight: '#220746',
      cardDark: '#220746',
      borderLight: '#9333ea',
      borderDark: '#a855f7',
      glowColor: 'rgba(217, 70, 239, 0.45)',
      surface3d: '#2f0a5e',
      textLight: '#fdf4ff',
      textDark: '#fdf4ff'
    },
    previewColors: ['#0e0220', '#220746', '#9333ea', '#e879f9']
  }
];

export const MOTION_PROFILES: MotionProfile[] = [
  {
    id: 'elegant-landing',
    name: 'Elegant Soft Landing',
    category: 'cinematic',
    description: 'Graceful easing with smooth 550ms vertical landing and natural inertia decay.',
    entranceDuration: 550,
    entranceEasing: [0.16, 1, 0.3, 1],
    landingYOffset: 24,
    initialScale: 0.97,
    hoverScale: 1.015,
    buttonPressScale: 0.98,
    perspectiveDepth: 1000,
    tiltMaxAngle: 6,
    glowSpread: 18,
    blurStrength: 16,
    features: ['Cinematic Ease-Out', 'Subtle Hover Lift', 'Gentle Glow Emission', 'GPU Optimized 60 FPS']
  },
  {
    id: 'premium-interactive',
    name: 'Premium Tactile Interactive',
    category: 'tactile',
    description: 'Crisp spring physics with distinct button press micro-feedback and responsive focus rings.',
    entranceDuration: 420,
    entranceEasing: [0.25, 0.8, 0.25, 1],
    landingYOffset: 18,
    initialScale: 0.96,
    hoverScale: 1.025,
    buttonPressScale: 0.95,
    perspectiveDepth: 1200,
    tiltMaxAngle: 10,
    glowSpread: 24,
    blurStrength: 20,
    features: ['Spring Resistance', 'Tactile Button Press', 'Dynamic Focus Ring', 'Interactive Hover']
  },
  {
    id: 'minimal-flow',
    name: 'Minimal Clean Velocity',
    category: 'minimal',
    description: 'Ultra-fast instantaneous response (200ms) with high-contrast accessibility.',
    entranceDuration: 220,
    entranceEasing: [0.4, 0, 0.2, 1],
    landingYOffset: 10,
    initialScale: 0.99,
    hoverScale: 1.008,
    buttonPressScale: 0.985,
    perspectiveDepth: 1600,
    tiltMaxAngle: 3,
    glowSpread: 8,
    blurStrength: 8,
    features: ['Instant Response', 'Battery Efficient', 'Reduced Motion Friendly', 'Crisp Anchors']
  }
];

export const DEFAULT_THEME_ENGINE_CONFIG: ThemeEngineConfig = {
  authThemeId: 'skin_obsidian_navy',
  authMotionId: 'elegant-landing',
  appThemeId: 'skin_obsidian_navy',
  appMotionId: 'premium-interactive',
  enableGpuAcceleration: true,
  reducedMotion: false,
  activeTarget: 'app',
  lastModified: new Date().toISOString()
};

/**
 * Safely maps any legacy skin ID saved in localStorage to one of the 3 official skins.
 */
export function resolveCanonicalSkinId(themeId?: string): string {
  if (!themeId) return DEFAULT_THEME_ENGINE_CONFIG.appThemeId;
  if (THEME_PROFILES.some(t => t.id === themeId)) return themeId;

  switch (themeId) {
    case 'cyber-cobalt':
    case 'blue':
    case 'aerospace-titanium':
      return 'skin_obsidian_navy';
    case 'purple':
    case 'spatial-glass':
    case 'skin_royal_slate':
    case 'obsidian-luxury':
    case 'orange':
      return 'skin_electric_purple';
    case 'green':
    case 'emerald-gold':
    case 'matrix-terminal':
      return 'skin_forest_ivory';
    default:
      return DEFAULT_THEME_ENGINE_CONFIG.appThemeId;
  }
}

export const getThemeProfile = (themeId: string): ThemeProfile => {
  const canonicalId = resolveCanonicalSkinId(themeId);
  const found = THEME_PROFILES.find(t => t.id === canonicalId);
  return found || THEME_PROFILES[0];
};

export const getMotionProfile = (motionId: string): MotionProfile => {
  const found = MOTION_PROFILES.find(m => m.id === motionId);
  return found || MOTION_PROFILES[0];
};
