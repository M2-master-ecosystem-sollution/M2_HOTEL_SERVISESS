import React, { useMemo, useState } from 'react';
import {
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { BarChart3, Download, Building2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { computeHotelMetrics } from '../../utils/hotelMetrics';

const CATEGORY_COLORS = ['#0f766e', '#2563eb', '#c97c5d', '#7c3aed', '#059669', '#d97706', '#0284c7'];

export const ReportsView: React.FC = () => {
  const {
    triggerExport,
    branches,
    rooms,
    bookings,
    payments,
    orders,
    staff,
    activePortal,
    lockedHotelBranch,
    selectedBranch,
    formatCurrency,
    currency
  } = useApp();
  const [timeFilter, setTimeFilter] = useState<'Daily' | 'Weekly' | 'Monthly' | 'Yearly'>('Monthly');

  const effectiveScope =
    activePortal === 'manager' || activePortal === 'reception'
      ? lockedHotelBranch || selectedBranch
      : selectedBranch;

  const metrics = useMemo(
    () =>
      computeHotelMetrics({
        branches,
        rooms,
        bookings,
        payments,
        orders,
        staff,
        branchScope: effectiveScope
      }),
    [branches, rooms, bookings, payments, orders, staff, effectiveScope]
  );

  // Build real revenue vs payroll/expense series from actual payments & bookings
  const revenueData = useMemo(() => {
    const map = new Map<string, { name: string; Revenue: number; Pending: number }>();
    const toBucket = (rawDate?: string): string => {
      const clean = (rawDate || '').trim().slice(0, 10);
      if (!clean) return 'Current';
      if (timeFilter === 'Daily') return clean;
      if (timeFilter === 'Yearly') return clean.slice(0, 4);
      if (timeFilter === 'Weekly') return `Wk ${clean.slice(5, 7)}-${Math.ceil(Number(clean.slice(8, 10) || 1) / 7)}`;
      return clean.slice(0, 7); // YYYY-MM
    };

    metrics.scopedPayments.forEach((p) => {
      const key = toBucket(p.date);
      const curr = map.get(key) || { name: key, Revenue: 0, Pending: 0 };
      if (p.status === 'successful') curr.Revenue += Number(p.amount) || 0;
      else if (p.status === 'pending') curr.Pending += Number(p.amount) || 0;
      map.set(key, curr);
    });

    if (map.size === 0) {
      return [{ name: 'No Records', Revenue: 0, Pending: 0 }];
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [metrics.scopedPayments, timeFilter]);

  // Real room category distribution computed directly from scopedRooms
  const categoryDistribution = useMemo(() => {
    const total = metrics.scopedRooms.length;
    if (total === 0) return [];
    const counts = new Map<string, number>();
    metrics.scopedRooms.forEach((r) => {
      counts.set(r.category, (counts.get(r.category) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, count], idx) => ({
        name,
        count,
        value: Math.round((count / total) * 100),
        color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length]
      }))
      .sort((a, b) => b.count - a.count);
  }, [metrics.scopedRooms]);

  const handleExportClick = () => {
    triggerExport('Hotel Operational & Financial Report', 'PDF', {
      scope: effectiveScope,
      timeframe: timeFilter,
      totalHotels: metrics.totalHotelsRegistered,
      totalRooms: metrics.totalRooms,
      occupiedRooms: metrics.occupiedRooms,
      occupancyPct: `${metrics.occupancyPct}%`,
      totalBookings: metrics.totalBookedCount,
      totalStaff: metrics.totalStaff,
      totalRevenue: metrics.totalRevenue,
      pendingPayments: metrics.pendingPaymentsAmount,
      monthlyPayroll: metrics.monthlyPayrollTotal,
      generatedAt: new Date().toISOString()
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Controls Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-[#0f766e] dark:text-emerald-400" />
            Operational & Financial Analytics
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" />
            <span>
              Live source data for <strong>{effectiveScope || 'All Branches'}</strong> ({metrics.totalHotelsRegistered} hotel{metrics.totalHotelsRegistered === 1 ? '' : 's'}, {metrics.totalRooms} room{metrics.totalRooms === 1 ? '' : 's'})
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
            {(['Daily', 'Weekly', 'Monthly', 'Yearly'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setTimeFilter(f)}
                className={`px-3 py-1.5 rounded-xl transition cursor-pointer ${
                  timeFilter === f
                    ? 'bg-[#0f766e] text-white shadow'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportClick}
            className="px-4 py-2 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white font-bold text-xs flex items-center gap-2 shadow-lg transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Live Metric Cards Row (100% Real Source Totals) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Settled Revenue ({currency})
          </span>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1">
            {formatCurrency(metrics.totalRevenue)}
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            From {metrics.successfulPaymentsCount} settled payment{metrics.successfulPaymentsCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Live Occupancy Rate
          </span>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {metrics.occupancyPct}%
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {metrics.occupiedRooms} occupied / {metrics.totalRooms} total rooms
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            RevPAR (Revenue / Room)
          </span>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {formatCurrency(metrics.revpar)}
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Across {metrics.totalHotelsRegistered} registered hotel{metrics.totalHotelsRegistered === 1 ? '' : 's'}
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Monthly Staff Payroll
          </span>
          <div className="text-2xl font-black text-[#c97c5d] mt-1">
            {formatCurrency(metrics.monthlyPayrollTotal)}
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {metrics.totalStaff} registered staff • {formatCurrency(metrics.pendingPaymentsAmount)} pending in
          </p>
        </div>
      </div>

      {/* Visual Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Settled vs Pending Revenue Area Chart */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Settled vs Pending Payments
              </h3>
              <p className="text-xs text-slate-500">
                Grouped from {metrics.totalPaymentsCount} actual ledger record{metrics.totalPaymentsCount === 1 ? '' : 's'} ({timeFilter})
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-[#0f766e] dark:text-emerald-400 text-xs font-bold">
              {currency}
            </span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0f766e" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorPend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c97c5d" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#c97c5d" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip />
                <Area type="monotone" dataKey="Revenue" stroke="#0f766e" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                <Area type="monotone" dataKey="Pending" stroke="#c97c5d" strokeWidth={2} fillOpacity={1} fill="url(#colorPend)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Real Room Category Share Pie Chart */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl">
          <h3 className="font-bold text-base text-slate-900 dark:text-white mb-1">
            Rooms By Category
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Exact share of {metrics.totalRooms} live room{metrics.totalRooms === 1 ? '' : 's'}
          </p>
          {categoryDistribution.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-slate-400">
              No rooms in current scope.
            </div>
          ) : (
            <>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryDistribution}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={4}
                    >
                      {categoryDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 text-xs pt-2 max-h-40 overflow-y-auto custom-scrollbar">
                {categoryDistribution.map((c) => (
                  <div key={c.name} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: c.color }}
                      />
                      <span className="text-slate-700 dark:text-slate-300 truncate">{c.name}</span>
                    </div>
                    <span className="font-bold whitespace-nowrap">
                      {c.count} ({c.value}%)
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
