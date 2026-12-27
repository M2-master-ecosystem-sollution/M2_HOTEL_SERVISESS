import React, { lazy, Suspense } from 'react';
import { 
  Building2, Users, LogIn, LogOut, Bot, KeyRound, Boxes
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LoadingFallback } from '../common/LoadingFallback';
import { computeHotelMetrics } from '../../utils/hotelMetrics';

const RoomGalleryView = lazy(() =>
  import('../gallery/RoomGalleryView').then((m) => ({ default: m.RoomGalleryView }))
);
const AdminHotelsManagement = lazy(() =>
  import('./AdminHotelsManagement').then((m) => ({ default: m.AdminHotelsManagement }))
);
const AdminAccountLedger = lazy(() =>
  import('./AdminAccountLedger').then((m) => ({ default: m.AdminAccountLedger }))
);
const AdminExportCenter = lazy(() =>
  import('./AdminExportCenter').then((m) => ({ default: m.AdminExportCenter }))
);
const AdminSupportCenter = lazy(() =>
  import('./AdminSupportCenter').then((m) => ({ default: m.AdminSupportCenter }))
);
const AdminSecurityProfile = lazy(() =>
  import('./AdminSecurityProfile').then((m) => ({ default: m.AdminSecurityProfile }))
);
const AdminFlutterLeverage = lazy(() =>
  import('./AdminFlutterLeverage').then((m) => ({ default: m.AdminFlutterLeverage }))
);
const AdminThemesModule = lazy(() =>
  import('./AdminThemesModule').then((m) => ({ default: m.AdminThemesModule }))
);
const ReportsView = lazy(() =>
  import('../reports/ReportsView').then((m) => ({ default: m.ReportsView }))
);
const AdminManagerAccounts = lazy(() =>
  import('./AdminManagerAccounts').then((m) => ({ default: m.AdminManagerAccounts }))
);
const SuperAdminSubscriptionDashboard = lazy(() =>
  import('../subscription/SuperAdminSubscriptionDashboard').then((m) => ({
    default: m.SuperAdminSubscriptionDashboard,
  }))
);
const AdminModulesHub = lazy(() =>
  import('./AdminModulesHub').then((m) => ({ default: m.AdminModulesHub }))
);

interface AdminDashboardProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ activeTab, setActiveTab }) => {
  const { 
    branches, rooms, staff,
    selectedBranch, setSelectedBranch
  } = useApp();

  const safeBranches = branches || [];

  // Single source of truth counts strictly matching Manager & Reception
  const metrics = computeHotelMetrics({
    branches: safeBranches,
    rooms,
    staff,
    branchScope: selectedBranch
  });

  // Strictly the 4 metrics requested on Super Admin Dashboard:
  const totalHotelsRegistered = metrics.totalHotelsRegistered;
  const totalUsersCheckIn = metrics.checkedInCount;
  const totalUsersCheckOut = metrics.checkedOutCount;
  const totalStaffCount = metrics.totalStaff;

  return (
    <div className="space-y-6">
      <Suspense fallback={<LoadingFallback label="Loading section..." />}>
        {/* 1. ROOM GALLERY TAB */}
        {activeTab === 'room_gallery' && <RoomGalleryView />}

        {/* 1b. LIVE MODULES GOVERNANCE HUB (SUPER ADMIN EXCLUSIVE) */}
        {activeTab === 'modules' && <AdminModulesHub />}

        {/* 2. HOTEL MANAGEMENT TAB */}
        {activeTab === 'hotels' && <AdminHotelsManagement />}

        {/* 5. ACCOUNT & LEDGER TAB */}
        {activeTab === 'accounting' && <AdminAccountLedger />}

        {/* 6. EXPORT CENTER TAB */}
        {activeTab === 'export_center' && <AdminExportCenter />}

        {/* 7. SUPPORT CENTER TAB */}
        {activeTab === 'support_center' && <AdminSupportCenter />}

        {/* 8. SECURITY & PROFILE TAB */}
        {activeTab === 'security_profile' && <AdminSecurityProfile />}

        {/* 9. FLUTTER LEVERAGE TAB */}
        {activeTab === 'flutter_leverage' && <AdminFlutterLeverage />}

        {/* 10. 3D THEMES & MOTION MODULE */}
        {activeTab === 'themes' && <AdminThemesModule />}

        {/* 11. REPORTS */}
        {activeTab === 'reports' && <ReportsView />}

        {/* 12. MANAGER ACCOUNT MANAGEMENT (SUPER ADMIN EXCLUSIVE) */}
        {activeTab === 'managers' && <AdminManagerAccounts />}

        {/* 13. M2 UNIVERSAL ANNUAL SUBSCRIPTION ENGINE (SUPER ADMIN EXCLUSIVE) */}
        {activeTab === 'subscriptions' && <SuperAdminSubscriptionDashboard />}
      </Suspense>

      {/* MAIN DASHBOARD TAB (ONLY 4 SUPER ADMIN METRICS) */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Executive Banner */}
          <div className="p-6 sm:p-8 rounded-3xl bg-[#1b231d] text-white shadow-xl relative overflow-hidden flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border border-[#2d3a30]">
            <div className="relative z-10 space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2c5530]/80 border border-[#3e7544] text-[#b7e3bd] text-xs font-bold uppercase tracking-wider">
                <Bot className="w-3.5 h-3.5 text-[#b7e3bd] animate-pulse" />
                <span>Super Admin Platform Summary</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f8f5f0]">
                {selectedBranch === 'All Branches' ? 'Global Command Center' : selectedBranch}
              </h1>
              <p className="text-xs sm:text-sm text-[#a19b8f] leading-relaxed">
                High-level overview of registered hotels, live check-ins, check-outs, and total staff across the network. Operational details live inside the Manager Dashboard.
              </p>
            </div>

            {/* Branch Quick Selector & Primary Actions */}
            <div className="relative z-10 flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <select
                value={selectedBranch}
                onChange={e => setSelectedBranch(e.target.value)}
                className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-[#ede8e0] text-xs font-bold focus:outline-none cursor-pointer max-w-full min-w-0 flex-1 sm:flex-none"
              >
                <option value="All Branches" className="dark:bg-[#212922]">All Branches (Global)</option>
                {safeBranches.map(b => (
                  <option key={b.id} value={b.name} className="dark:bg-[#212922]">
                    {b.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setActiveTab('modules')}
                className="px-4 py-2.5 rounded-2xl bg-white text-[#1a1400] hover:bg-[#fef08a] font-black text-xs shadow-md flex items-center gap-1.5 transition cursor-pointer flex-shrink-0 whitespace-nowrap"
              >
                <Boxes className="w-4 h-4 flex-shrink-0" /> Modules
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('managers')}
                className="px-4 py-2.5 rounded-2xl bg-[#facc15] hover:bg-[#eab308] text-[#1a1400] font-black text-xs shadow-md flex items-center gap-1.5 transition cursor-pointer flex-shrink-0 whitespace-nowrap"
              >
                <KeyRound className="w-4 h-4 flex-shrink-0" /> Manager UID Generator
              </button>
            </div>
          </div>

          {/* EXACTLY 4 REQUESTED METRIC CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {/* 1. Total Hotels Registered */}
            <button
              type="button"
              onClick={() => setActiveTab('hotels')}
              className="text-left p-6 rounded-3xl bg-white dark:bg-[#212922] border-2 border-[#facc15]/60 hover:border-[#facc15] shadow-md space-y-3 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#6c756d] dark:text-[#b7b2a8]">
                  Total Hotels Registered
                </span>
                <div className="w-10 h-10 rounded-2xl bg-[#facc15]/20 text-[#a16207] dark:text-[#fde047] flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
              </div>
              <div className="text-4xl font-black text-[#1f2920] dark:text-[#f8f5f0]">
                {totalHotelsRegistered}
              </div>
              <span className="text-[11px] font-semibold text-[#8a8a8a] block">
                Registered hotel properties
              </span>
            </button>

            {/* 2. Total Users Check In */}
            <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border-2 border-[#2c5530]/40 shadow-md space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#2c5530] dark:text-[#b7e3bd]">
                  Total Users Check In
                </span>
                <div className="w-10 h-10 rounded-2xl bg-[#2c5530]/15 text-[#2c5530] dark:text-[#b7e3bd] flex items-center justify-center flex-shrink-0">
                  <LogIn className="w-5 h-5" />
                </div>
              </div>
              <div className="text-4xl font-black text-[#2c5530] dark:text-[#b7e3bd]">
                {totalUsersCheckIn}
              </div>
              <span className="text-[11px] font-semibold text-[#8a8a8a] block">
                Currently checked in
              </span>
            </div>

            {/* 3. Total Users Check Out */}
            <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border-2 border-[#c97c5d]/40 shadow-md space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#a05234] dark:text-[#e6a68c]">
                  Total Users Check Out
                </span>
                <div className="w-10 h-10 rounded-2xl bg-[#c97c5d]/15 text-[#c97c5d] flex items-center justify-center flex-shrink-0">
                  <LogOut className="w-5 h-5" />
                </div>
              </div>
              <div className="text-4xl font-black text-[#c97c5d]">
                {totalUsersCheckOut}
              </div>
              <span className="text-[11px] font-semibold text-[#8a8a8a] block">
                Completed check-outs
              </span>
            </div>

            {/* 4. Total Staff */}
            <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border-2 border-[#0f766e]/40 shadow-md space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0f766e] dark:text-teal-300">
                  Total Staff
                </span>
                <div className="w-10 h-10 rounded-2xl bg-[#0f766e]/15 text-[#0f766e] dark:text-teal-300 flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <div className="text-4xl font-black text-[#0f766e] dark:text-teal-300">
                {totalStaffCount}
              </div>
              <span className="text-[11px] font-semibold text-[#8a8a8a] block">
                Across registered hotels
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
