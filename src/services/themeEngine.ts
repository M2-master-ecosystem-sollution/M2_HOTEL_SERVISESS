import { ThemeEngineConfig, ThemeHistorySnapshot } from '../types';
import {
  THEME_PROFILES,
  MOTION_PROFILES,
  DEFAULT_THEME_ENGINE_CONFIG,
  getThemeProfile,
  getMotionProfile,
  resolveCanonicalSkinId
} from '../data/themeMotionProfiles';

const STORAGE_KEY = 'm2_theme_engine_config';
const HISTORY_KEY = 'm2_theme_engine_history';

/**
 * Validates and normalizes a theme configuration to strictly use one of the 3 official skins
 * applied uniformly across the entire app (auth + all role dashboards).
 */
export function validateThemeConfig(config: Partial<ThemeEngineConfig>): ThemeEngineConfig {
  const chosenSkin = resolveCanonicalSkinId(config.appThemeId || config.authThemeId);

  const safeAuthMotion = MOTION_PROFILES.some(m => m.id === config.authMotionId)
    ? config.authMotionId!
    : DEFAULT_THEME_ENGINE_CONFIG.authMotionId;

  const safeAppMotion = MOTION_PROFILES.some(m => m.id === config.appMotionId)
    ? config.appMotionId!
    : DEFAULT_THEME_ENGINE_CONFIG.appMotionId;

  return {
    authThemeId: chosenSkin,
    authMotionId: safeAuthMotion,
    appThemeId: chosenSkin,
    appMotionId: safeAppMotion,
    enableGpuAcceleration: config.enableGpuAcceleration ?? true,
    reducedMotion: config.reducedMotion ?? false,
    activeTarget: 'app',
    lastModified: config.lastModified || new Date().toISOString()
  };
}

/**
 * Loads stored theme config from localStorage
 */
export function loadThemeEngineConfig(): ThemeEngineConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_ENGINE_CONFIG;
    const parsed = JSON.parse(raw);
    return validateThemeConfig(parsed);
  } catch (err) {
    console.warn('Failed to parse theme engine config, falling back to defaults:', err);
    return DEFAULT_THEME_ENGINE_CONFIG;
  }
}

/**
 * Persists theme config and registers snapshot in history
 */
export function saveThemeEngineConfig(config: ThemeEngineConfig, snapshotLabel?: string): void {
  try {
    const validated = validateThemeConfig(config);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(validated));
    localStorage.setItem('m2_loginTheme', validated.appThemeId);

    const history = loadThemeHistory();
    const newSnapshot: ThemeHistorySnapshot = {
      id: `snap-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      label: snapshotLabel || `Applied ${getThemeProfile(validated.appThemeId).name} (All Roles)`,
      config: validated
    };

    const updatedHistory = [newSnapshot, ...history.slice(0, 14)];
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updatedHistory));
  } catch (err) {
    console.error('Failed to save theme engine config:', err);
  }
}

/**
 * Loads snapshot history
 */
export function loadThemeHistory(): ThemeHistorySnapshot[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Applies the selected global skin tokens to document.documentElement so the skin
 * cascades cleanly across the entire app and every role.
 * Role header colors remain permanently locked via [data-role-header].
 */
export function applyThemeTokensToDOM(config: ThemeEngineConfig, isAuthPage: boolean = false): void {
  try {
    const canonicalSkinId = resolveCanonicalSkinId(config.appThemeId || config.authThemeId);
    const theme = getThemeProfile(canonicalSkinId);
    const motion = getMotionProfile(isAuthPage ? config.authMotionId : config.appMotionId);
    const root = document.documentElement;
    const isDark = root.classList.contains('dark');
    const forceDarkSkin = theme.id === 'skin_obsidian_navy' || theme.id === 'skin_electric_purple';
    const effectiveDark = forceDarkSkin || isDark;

    // Primary & Accent Tokens
    root.style.setProperty('--m2-theme-primary', theme.tokens.primary);
    root.style.setProperty('--m2-theme-primary-hover', theme.tokens.primaryHover);
    root.style.setProperty('--m2-theme-accent', theme.tokens.accent);
    root.style.setProperty('--m2-theme-accent-text', theme.tokens.accentText);
    root.style.setProperty('--m2-theme-glow', theme.tokens.glowColor);
    root.style.setProperty('--m2-theme-surface-3d', theme.tokens.surface3d);

    // Global Surface / Text / Border Tokens (apply across entire app for every role)
    const canvas = effectiveDark ? theme.tokens.bgDark : theme.tokens.bgLight;
    const surface = effectiveDark ? theme.tokens.cardDark : theme.tokens.cardLight;
    const border = effectiveDark ? theme.tokens.borderDark : theme.tokens.borderLight;
    const text = effectiveDark ? theme.tokens.textDark : theme.tokens.textLight;

    root.style.setProperty('--m2-canvas', canvas);
    root.style.setProperty('--m2-surface', surface);
    root.style.setProperty('--m2-surface-alt', effectiveDark ? theme.tokens.surface3d : '#ede8e0');
    root.style.setProperty('--m2-border', border);
    root.style.setProperty('--m2-text', text);
    root.style.setProperty(
      '--m2-text-muted',
      effectiveDark
        ? theme.id === 'skin_electric_purple'
          ? '#e9d5ff'
          : theme.id === 'skin_obsidian_navy'
          ? '#93c5fd'
          : '#a8b8aa'
        : '#5a625c'
    );
    root.style.setProperty('--m2-icon-color', effectiveDark ? theme.tokens.accent : theme.tokens.primary);
    root.style.setProperty('--m2-btn-text', '#ffffff');

    // Motion Tokens
    const duration = config.reducedMotion ? '0ms' : `${motion.entranceDuration}ms`;
    root.style.setProperty('--m2-motion-duration', duration);
    root.style.setProperty('--m2-motion-perspective', `${motion.perspectiveDepth}px`);
    root.style.setProperty('--m2-motion-hover-scale', String(motion.hoverScale));
    root.style.setProperty('--m2-motion-press-scale', String(motion.buttonPressScale));
    root.style.setProperty('--m2-motion-glow-spread', `${motion.glowSpread}px`);
    root.style.setProperty('--m2-motion-blur', `${motion.blurStrength}px`);

    if (config.enableGpuAcceleration) {
      root.setAttribute('data-gpu-accel', 'true');
    } else {
      root.removeAttribute('data-gpu-accel');
    }

    if (config.reducedMotion) {
      root.setAttribute('data-reduced-motion', 'true');
    } else {
      root.removeAttribute('data-reduced-motion');
    }

    root.setAttribute('data-theme-profile', theme.id);
    root.setAttribute('data-theme-effective', effectiveDark ? 'dark' : 'light');
    root.setAttribute('data-motion-profile', motion.id);
  } catch (err) {
    console.error('Failed to apply theme tokens to DOM:', err);
  }
}

export { THEME_PROFILES };
