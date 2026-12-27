import React from 'react';
import {
  Home,
  Image as ImageIcon,
  CalendarCheck,
  MessageSquare,
  Menu,
  Sparkles,
  Building,
  Wallet,
  Users,
  BarChart3,
  Boxes,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { ROLE_NAV_CLASSES } from '../../config/roleColors';

interface MobileBottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenMenu: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenMenu,
}) => {
  const { activePortal, unreadMessageCount } = useApp();
  const { language, t } = useLanguage();

  const roleLabel =
    activePortal === 'super_admin'
      ? t('role_admin')
      : activePortal === 'manager'
      ? t('role_manager')
      : activePortal === 'reception'
      ? t('role_reception')
      : t('role_guest');

  const items =
    activePortal === 'user'
      ? [
          { id: 'home', label: language === 'ha' ? 'Gida' : 'Home', icon: Home },
          { id: 'room_gallery', label: language === 'ha' ? 'Ɗakuna' : 'Rooms', icon: ImageIcon },
          { id: 'my_reservations', label: language === 'ha' ? 'Bookings' : 'Bookings', icon: CalendarCheck },
          { id: 'payments', label: language === 'ha' ? 'Biya' : 'Pay', icon: Wallet },
          { id: 'support_chat', label: 'Chat', icon: MessageSquare, badge: unreadMessageCount },
        ]
      : activePortal === 'manager'
      ? [
          { id: 'dashboard', label: language === 'ha' ? 'Gida' : 'Home', icon: Home },
          { id: 'staff_management', label: language === 'ha' ? 'Ma’aikata' : 'Staff', icon: Users },
          { id: 'reservations', label: 'Bookings', icon: CalendarCheck },
          { id: 'reports', label: language === 'ha' ? 'Rahoto' : 'Reports', icon: BarChart3 },
        ]
      : activePortal === 'reception'
      ? [
          { id: 'dashboard', label: language === 'ha' ? 'Gida' : 'Home', icon: Home },
          { id: 'reservations', label: language === 'ha' ? 'Matrix' : 'Matrix', icon: CalendarCheck },
          { id: 'housekeeping', label: language === 'ha' ? 'Tsafta' : 'Clean', icon: Sparkles },
          { id: 'support_center', label: 'Chat', icon: MessageSquare, badge: unreadMessageCount },
        ]
      : [
          { id: 'dashboard', label: language === 'ha' ? 'Gida' : 'Home', icon: Home },
          { id: 'modules', label: 'Modules', icon: Boxes },
          { id: 'hotels', label: language === 'ha' ? 'Rassa' : 'Branches', icon: Building },
          { id: 'support_center', label: 'Chat', icon: MessageSquare, badge: unreadMessageCount },
        ];

  const navStyle = ROLE_NAV_CLASSES[activePortal] || ROLE_NAV_CLASSES.user;

  return (
    <nav
      data-m2-mobile-nav="true"
      data-role-mobile-nav={activePortal}
      aria-label={`${roleLabel} mobile navigation`}
      className={`md:hidden fixed bottom-0 inset-x-0 z-40 w-full max-w-full border-t-2 px-1 sm:px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-0.5 shadow-[0_-6px_20px_-2px_rgba(0,0,0,0.28)] ${navStyle.surface}`}
    >
      {items.map(item => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            data-nav-active={isActive ? 'true' : undefined}
            onClick={() => setActiveTab(item.id)}
            className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 px-0.5 sm:px-1.5 py-1.5 rounded-xl border border-black shadow-[0_2px_0_0_#000000,0_3px_8px_rgba(0,0,0,0.35)] active:translate-y-[1px] active:shadow-[0_1px_0_0_#000000] transition cursor-pointer overflow-hidden ${
              isActive ? navStyle.mobileItemActive : navStyle.mobileItemIdle
            }`}
          >
            <div className="relative flex-shrink-0">
              <Icon className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
              {item.badge && item.badge > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-0.5 rounded-full bg-[#c97c5d] text-white text-[9px] font-extrabold flex items-center justify-center leading-none">
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              )}
            </div>
            <span className="w-full text-center text-[10px] leading-tight truncate">{item.label}</span>
          </button>
        );
      })}

      <button
        onClick={onOpenMenu}
        className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 px-0.5 sm:px-1.5 py-1.5 rounded-xl font-medium border border-black shadow-[0_2px_0_0_#000000,0_3px_8px_rgba(0,0,0,0.35)] active:translate-y-[1px] active:shadow-[0_1px_0_0_#000000] transition cursor-pointer overflow-hidden ${navStyle.mobileItemIdle}`}
        aria-label="Open full menu"
      >
        <Menu className="w-[18px] h-[18px] sm:w-5 sm:h-5 flex-shrink-0" />
        <span className="w-full text-center text-[10px] leading-tight truncate">{language === 'ha' ? 'Menu' : 'More'}</span>
      </button>
    </nav>
  );
};
