import React from 'react';
import { 
  Home, BedDouble, CalendarCheck, Utensils, 
  CreditCard, Bell, MessageSquare, Settings, 
  User, LogOut, CheckSquare, Users, 
  Building, Tags, Calculator, Download, HelpCircle, Shield, 
  RotateCcw, Lock, FileCode, CheckCircle, Image as ImageIcon,
  Smartphone, Wallet, Layers, Cpu, PanelLeftClose, PanelLeftOpen,
  SwatchBook, Sparkles, BarChart3, UserCog, UserCheck, KeyRound, CalendarClock, Boxes, Wrench, ClipboardCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { ROLE_NAV_CLASSES } from '../../config/roleColors';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isMobileOpen?: boolean;
  setIsMobileOpen?: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, isMobileOpen, setIsMobileOpen }) => {
  const { 
    activePortal, setIsLoggedIn, authenticatedManager, logoutManagerSession, authenticatedReception, logoutReceptionSession, currentUser, unreadMessageCount,
    isSidebarCollapsed, setIsSidebarCollapsed, toggleSidebarCollapsed, getLiveModuleForTab
  } = useApp();
  const { t } = useLanguage();
  const collapsed = isMobileOpen ? false : isSidebarCollapsed;

  const handleNavClick = (tabId: string) => {
    if (tabId === 'logout') {
      if (authenticatedManager) logoutManagerSession();
      else if (authenticatedReception) logoutReceptionSession();
      else setIsLoggedIn(false);
      return;
    }
    setActiveTab(tabId);
    if (setIsMobileOpen) setIsMobileOpen(false);
  };

  const handleMouseEnter = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsSidebarCollapsed(false);
    }
  };

  const handleMouseLeave = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsSidebarCollapsed(true);
    }
  };

  // Build strict role-scoped menu items using activePortal as single source of truth
  const getMenuItems = () => {
    if (activePortal === 'user') {
      return [
        { id: 'home', label: t('nav_guest_home'), icon: Home },
        { id: 'room_gallery', label: t('nav_room_gallery'), icon: ImageIcon },
        { id: 'schedules', label: 'Schedules & Items', icon: CalendarClock },
        { id: 'my_reservations', label: t('nav_my_reservations'), icon: CalendarCheck },
        { id: 'payments', label: t('nav_guest_payments'), icon: Wallet },
        { id: 'room_service', label: t('nav_room_service'), icon: Utensils },
        { id: 'spa_services', label: 'Spa & Experiences', icon: Sparkles },
        { id: 'support_chat', label: t('nav_support_chat'), icon: MessageSquare, badge: unreadMessageCount },
        { id: 'profile', label: t('nav_profile'), icon: User },
        { id: 'logout', label: t('nav_exit_portal'), icon: LogOut, isDanger: true }
      ];
    } else if (activePortal === 'manager') {
      // Independent Manager Operations Terminal
      return [
        { id: 'dashboard', label: 'Manager Dashboard', icon: Home },
        { id: 'staff_management', label: 'Staff List & Supervision', icon: UserCheck },
        { id: 'attendance_roster', label: 'Attendance & Roster', icon: ClipboardCheck },
        { id: 'staff_payments', label: 'Staff Salary & Payroll', icon: Wallet },
        { id: 'reception_accounts', label: 'Reception Staff UIDs', icon: KeyRound },
        { id: 'room_gallery', label: t('nav_room_gallery'), icon: ImageIcon },
        { id: 'schedules', label: 'Schedules & Uploads', icon: CalendarClock },
        { id: 'reservations', label: 'Booking Management', icon: CalendarCheck },
        { id: 'guests', label: 'Guest Management', icon: Users },
        { id: 'housekeeping', label: t('nav_housekeeping'), icon: Sparkles },
        { id: 'services', label: 'Dining, Spa & Services', icon: Utensils },
        { id: 'payments', label: 'Branch Payments', icon: CreditCard },
        { id: 'reports', label: t('nav_reports'), icon: BarChart3 },
        { id: 'subscription', label: 'Annual Subscription', icon: CreditCard },
        { id: 'support_center', label: t('nav_reception_support'), icon: MessageSquare, badge: unreadMessageCount },
        { id: 'settings', label: 'Security & Permissions', icon: Shield },
        { id: 'logout', label: 'Exit Manager', icon: LogOut, isDanger: true }
      ];
    } else if (activePortal === 'reception') {
      return [
        { id: 'dashboard', label: t('nav_reception_dashboard'), icon: Home },
        { id: 'room_gallery', label: t('nav_room_gallery'), icon: ImageIcon },
        { id: 'attendance_roster', label: 'Attendance & Roster', icon: ClipboardCheck },
        { id: 'schedules', label: 'Schedules & Uploads', icon: CalendarClock },
        { id: 'reservations', label: t('nav_reservations'), icon: CalendarCheck },
        { id: 'housekeeping', label: t('nav_housekeeping'), icon: Sparkles },
        { id: 'payments', label: t('nav_reception_payments'), icon: CreditCard },
        { id: 'services', label: 'Room Service & Desk', icon: Utensils },
        { id: 'reports', label: t('nav_reports'), icon: BarChart3 },
        { id: 'support_center', label: t('nav_reception_support'), icon: MessageSquare, badge: unreadMessageCount },
        { id: 'settings', label: t('nav_staff_settings'), icon: User },
        { id: 'logout', label: t('nav_exit_reception'), icon: LogOut, isDanger: true }
      ];
    } else {
      // Super Admin Terminal (Governance & Platform only — hotel ops removed)
      return [
        { id: 'dashboard', label: t('nav_admin_dashboard'), icon: Home },
        { id: 'modules', label: t('nav_modules'), icon: Boxes },
        { id: 'managers', label: t('nav_managers'), icon: UserCog },
        { id: 'hotels', label: t('nav_hotels'), icon: Building },
        { id: 'room_gallery', label: t('nav_admin_gallery'), icon: ImageIcon },
        { id: 'accounting', label: t('nav_accounting'), icon: Calculator },
        { id: 'subscriptions', label: 'Subscriptions (UAS)', icon: Shield },
        { id: 'reports', label: t('nav_reports'), icon: BarChart3 },
        { id: 'export_center', label: t('nav_export_center'), icon: Download },
        { id: 'support_center', label: t('nav_admin_support'), icon: MessageSquare, badge: unreadMessageCount },
        { id: 'security_profile', label: t('nav_security_profile'), icon: Shield },
        { id: 'flutter_leverage', label: t('nav_flutter_leverage'), icon: Smartphone },
        { id: 'themes', label: t('nav_themes'), icon: SwatchBook },
        { id: 'logout', label: t('nav_exit_terminal'), icon: LogOut, isDanger: true }
      ];
    }
  };

  const menuItems = getMenuItems().filter(item => {
    if (activePortal === 'super_admin' || item.id === 'logout' || item.id === 'dashboard' || item.id === 'home') {
      return true;
    }
    const mod = getLiveModuleForTab(item.id);
    if (!mod) return true;
    return mod.visibleInNav;
  });

  const roleBadgeText =
    activePortal === 'super_admin'
      ? t('role_admin')
      : activePortal === 'manager'
      ? t('role_manager')
      : activePortal === 'reception'
      ? t('role_reception')
      : t('role_guest');

  const navStyle = ROLE_NAV_CLASSES[activePortal] || ROLE_NAV_CLASSES.user;

  const displayName =
    activePortal === 'manager' && authenticatedManager
      ? authenticatedManager.fullName
      : activePortal === 'reception' && authenticatedReception
      ? authenticatedReception.fullName
      : activePortal === 'manager'
      ? 'M2 Branch Manager'
      : activePortal === 'reception'
      ? currentUser.name
      : activePortal === 'user'
      ? currentUser.name
      : 'M2 Super Admin (Global)';

  const displaySubtext =
    activePortal === 'manager' && authenticatedManager
      ? authenticatedManager.uid
      : activePortal === 'reception' && authenticatedReception
      ? authenticatedReception.uid
      : activePortal === 'manager'
      ? 'manager@m2hotels.com'
      : currentUser.email;

  return (
    <aside 
      data-m2-sidebar="true"
      data-role-sidebar={activePortal}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`${navStyle.surface} border-r-2 shadow-lg flex flex-col justify-between h-full transition-all duration-300 ease-in-out select-none z-20 flex-shrink-0 relative ${
        isMobileOpen ? 'w-full' : collapsed ? 'w-16 lg:w-[72px]' : 'w-60 lg:w-64'
      }`}
    >
      {/* Brand & User Header */}
      <div className={`p-3 sm:p-4 border-b flex-shrink-0 ${navStyle.divider}`}>
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} gap-2`}>
          <div className="flex items-center gap-3 min-w-0">
            <div 
              onClick={toggleSidebarCollapsed}
              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center shadow-xs flex-shrink-0 cursor-pointer transition ${navStyle.brandBox}`}
              title={collapsed ? 'Click to expand menu' : 'Click to collapse menu'}
            >
              <Building className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <h2 className={`font-extrabold text-sm tracking-wider truncate ${navStyle.title}`}>M2 HOTELS</h2>
                <p className={`text-[11px] font-semibold truncate ${navStyle.subtitle}`}>
                  {activePortal === 'super_admin'
                    ? t('role_admin_terminal')
                    : activePortal === 'manager'
                    ? t('role_manager_terminal')
                    : activePortal === 'reception'
                    ? t('role_reception_desk')
                    : t('role_guest_experience')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-2 sm:px-3 py-3 space-y-1.5 custom-scrollbar">
        {menuItems.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const isDanger = item.isDanger;
          const mod = activePortal !== 'super_admin' && item.id !== 'logout' && item.id !== 'dashboard' && item.id !== 'home'
            ? getLiveModuleForTab(item.id)
            : undefined;
          const isFrozen = mod?.status === 'frozen';
          const isMaint = mod?.status === 'maintenance';

          return (
            <button
              key={item.id}
              data-nav-active={isActive ? 'true' : undefined}
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold border-2 border-black shadow-[0_3px_0_0_#000000,0_5px_12px_rgba(0,0,0,0.45)] active:translate-y-[1px] active:shadow-[0_1px_0_0_#000000] transition-all group relative cursor-pointer ${
                isActive
                  ? navStyle.itemActive
                  : isDanger
                  ? navStyle.itemDanger
                  : navStyle.itemIdle
              } ${collapsed ? 'justify-center' : 'justify-start'} ${isFrozen ? 'opacity-65' : ''}`}
              title={isFrozen ? `${item.label} (Frozen)` : isMaint ? `${item.label} (Maintenance)` : item.label}
            >
              <div className="relative flex-shrink-0">
                <Icon className="w-4 h-4 transition" />
                {item.badge && item.badge > 0 && collapsed && (
                  <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-[#c97c5d] text-white text-[9px] font-extrabold rounded-full flex items-center justify-center animate-pulse">
                    {item.badge}
                  </span>
                )}
              </div>

              {!collapsed && (
                <div className="flex-1 flex items-center justify-between gap-2 min-w-0 text-left">
                  <span className="truncate">{item.label}</span>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {isFrozen && <Lock className="w-3 h-3 opacity-90" />}
                    {!isFrozen && isMaint && <Wrench className="w-3 h-3 opacity-90" />}
                    {item.badge && item.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#c97c5d] text-white text-[10px] font-bold flex-shrink-0 leading-none">
                        {item.badge}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Floating Tooltip in collapsed mode */}
              {collapsed && (
                <div className={`absolute left-full ml-3 px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition z-50 ${navStyle.tooltip}`}>
                  {item.label}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer Profile Snippet with explicit Role Identity */}
      <div className={`p-3 border-t flex-shrink-0 ${navStyle.footerBg}`}>
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
          <img
            src={currentUser.avatar}
            alt={displayName}
            className={`w-8 h-8 rounded-xl object-cover border flex-shrink-0 ${navStyle.avatarBorder}`}
          />
          {!collapsed && (
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <p className={`text-xs font-bold truncate ${navStyle.title}`}>{displayName}</p>
              </div>
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider flex-shrink-0 leading-none ${navStyle.badge}`}>
                  {roleBadgeText}
                </span>
                <p className={`text-[10px] truncate ${navStyle.subtitle}`}>{displaySubtext}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
