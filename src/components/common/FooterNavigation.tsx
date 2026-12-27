import React from 'react';
import {
  BedDouble,
  Utensils,
  Flower2,
  ConciergeBell,
  Wallet,
  BarChart3,
  Lock
} from 'lucide-react';
import { FooterNavItemId, PortalType } from '../../types';
import { FOOTER_NAV_ITEMS, FooterNavConfigItem } from '../../config/footerNavigation';

interface FooterNavigationProps {
  activeItemId: FooterNavItemId | null;
  onSelectItem: (item: FooterNavConfigItem) => void;
  isAuthenticated: boolean;
  currentPortal?: PortalType;
  compact?: boolean;
  className?: string;
}

const ITEM_ICONS: Record<FooterNavItemId, React.ComponentType<{ className?: string }>> = {
  rooms: BedDouble,
  dining: Utensils,
  spa: Flower2,
  services: ConciergeBell,
  payments: Wallet,
  reports: BarChart3
};

/**
 * Reusable functional footer navigation bar matching M2 Hotel Services'
 * dark navy glassmorphic electric-blue aesthetic.
 * Immune to global theme skin overrides so navigation always stays crisp.
 */
export const FooterNavigation: React.FC<FooterNavigationProps> = ({
  activeItemId,
  onSelectItem,
  isAuthenticated,
  currentPortal,
  compact = false,
  className = ''
}) => {
  return (
    <footer
      data-m2-footer="true"
      aria-label="M2 Hotel Services primary navigation"
      className={`w-full ${className}`}
    >
      <div
        className="relative w-full rounded-2xl sm:rounded-3xl bg-[#071836]/88 backdrop-blur-xl border border-[#22a7ff]/70 shadow-[0_0_28px_rgba(14,165,233,0.28),inset_0_1px_0_rgba(125,211,252,0.35)] overflow-hidden"
      >
        {/* Subtle top cyan highlight hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent opacity-90"
        />

        <nav
          aria-label="Hotel modules navigation"
          className="grid grid-cols-3 sm:grid-cols-6 sm:divide-x divide-[#38bdf8]/20"
        >
          {FOOTER_NAV_ITEMS.map((item, idx) => {
            const Icon = ITEM_ICONS[item.id];
            const isActive = activeItemId === item.id;
            const isRestrictedForCurrentPortal =
              isAuthenticated && currentPortal ? !item.allowedPortals.includes(currentPortal) : false;
            const showAuthLock =
              (!isAuthenticated && item.requiresAuthForModule) || isRestrictedForCurrentPortal;

            // Hairline border logic for 3-column mobile grid
            const mobileBorderClass = `${idx < 3 ? 'border-b sm:border-b-0 border-[#38bdf8]/15' : ''} ${
              idx % 3 !== 2 ? 'border-r sm:border-r-0 border-[#38bdf8]/15' : ''
            }`;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectItem(item)}
                aria-label={
                  showAuthLock
                    ? `${item.ariaLabel} (${isAuthenticated ? 'Restricted portal access' : 'Sign in required'})`
                    : item.ariaLabel
                }
                aria-current={isActive ? 'page' : undefined}
                title={
                  isRestrictedForCurrentPortal
                    ? `${item.label} — Restricted to ${item.allowedPortals.map(p => p.replace('_', ' ')).join(', ')}`
                    : !isAuthenticated && item.requiresAuthForModule
                    ? `${item.label} — Sign in required`
                    : item.description
                }
                className={`group relative min-w-0 overflow-hidden flex flex-col items-center justify-center ${
                  compact ? 'gap-1 min-h-[50px] sm:min-h-[56px] px-1.5 py-2' : 'gap-1.5 min-h-[62px] sm:min-h-[70px] px-1.5 sm:px-2 py-2.5 sm:py-3'
                } transition-all duration-200 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#38bdf8] active:bg-[#0ea5e9]/20 ${mobileBorderClass} ${
                  isActive
                    ? 'bg-gradient-to-b from-[#0ea5e9]/28 to-[#0284c7]/14 text-white'
                    : isRestrictedForCurrentPortal
                    ? 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                    : 'text-[#e0f2fe] hover:bg-[#0ea5e9]/15 hover:text-white'
                }`}
              >
                {/* Active top glowing indicator bar */}
                <span
                  aria-hidden="true"
                  className={`absolute top-0 inset-x-3 h-[3px] rounded-b-full transition-all duration-200 ${
                    isActive
                      ? 'bg-[#38bdf8] shadow-[0_0_12px_rgba(56,189,248,0.95)] opacity-100'
                      : 'bg-transparent opacity-0 group-hover:opacity-40 group-hover:bg-[#38bdf8]'
                  }`}
                />

                <div className={`relative flex items-center justify-center flex-shrink-0 ${compact ? 'w-8 h-5' : 'w-9 h-6'}`}>
                  <Icon
                    className={`${compact ? 'w-4 h-4 sm:w-[18px] sm:h-[18px]' : 'w-5 h-5 sm:w-[22px] sm:h-[22px]'} flex-shrink-0 transition-transform duration-200 ${
                      isActive
                        ? 'text-[#38bdf8] scale-110 drop-shadow-[0_0_8px_rgba(56,189,248,0.85)]'
                        : 'text-white group-hover:text-[#7dd3fc] group-hover:scale-105'
                    }`}
                  />
                  {showAuthLock && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1 -right-1.5 w-3.5 h-3.5 rounded-full bg-amber-400 text-[#1a1400] flex items-center justify-center shadow-sm ring-1 ring-[#071836]"
                    >
                      <Lock className="w-2 h-2" />
                    </span>
                  )}
                </div>

                <span
                  className={`max-w-full truncate ${compact ? 'text-[10px] sm:text-[11px]' : 'text-[11px] sm:text-xs'} font-bold tracking-wide leading-tight transition-colors ${
                    isActive ? 'text-[#7dd3fc]' : 'text-white/95 group-hover:text-white'
                  }`}
                >
                  {item.label}
                </span>

                {/* Bottom active pill dot */}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 w-6 h-[2px] rounded-full bg-[#38bdf8] shadow-[0_0_8px_rgba(56,189,248,0.9)]"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </footer>
  );
};
