import React, { useState } from 'react';
import { 
  Bell, Printer, Download, Search, CheckCircle2, 
  AlertTriangle, Info, Clock, CheckCheck, Trash2 
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { NotificationItem } from '../../types';

export const ReceptionNotificationsSection: React.FC = () => {
  const { notifications, markNotificationsAsRead, triggerExport } = useApp();
  const [filterType, setFilterType] = useState<'all' | 'system' | 'booking' | 'payment' | 'warning'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const safeNotifs = notifications || [];

  const filteredNotifications = safeNotifs.filter(n => {
    const matchesFilter = filterType === 'all' || n.type === filterType;
    const matchesSearch = (n.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (n.message || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 card-3d">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-[#5a6a5d] text-white">
              <Bell className="w-4 h-4" />
            </span>
            <h2 className="text-xl font-bold text-[#2c332d] dark:text-[#f8f5f0]">Reception Notifications & Dispatch Feed</h2>
          </div>
          <p className="text-xs text-[#8a8a8a]">
            Audited real-time notifications for room check-ins, guest payments, room status broadcasts, and system updates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={markNotificationsAsRead}
            className="px-3.5 py-2 rounded-xl bg-[#ede8e0] dark:bg-[#283229] hover:bg-[#e2ddd4] text-xs font-bold text-[#2c332d] dark:text-[#f8f5f0] flex items-center gap-1.5 transition cursor-pointer btn-3d"
          >
            <CheckCheck className="w-3.5 h-3.5 text-[#2c5530]" />
            <span>Mark All Read</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] hover:bg-[#ede8e0] text-xs font-bold text-[#2c332d] dark:text-[#ede8e0] flex items-center gap-1.5 transition cursor-pointer btn-3d"
          >
            <Printer className="w-3.5 h-3.5 text-[#5a6a5d]" />
            <span>Print List</span>
          </button>

          <button
            onClick={() => triggerExport('Front Desk Notifications Feed', 'PDF', notifications)}
            className="px-3.5 py-2 rounded-xl bg-[#5a6a5d] hover:bg-[#4a554c] text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition cursor-pointer btn-3d glow-sage-btn"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Feed</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'all', label: 'All Alerts' },
            { id: 'payment', label: 'Payments' },
            { id: 'booking', label: 'Check-ins & Bookings' },
            { id: 'warning', label: 'Security & Warnings' },
            { id: 'system', label: 'System & Sync' }
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setFilterType(f.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer btn-3d ${
                filterType === f.id
                  ? 'bg-[#5a6a5d] text-white shadow-md glow-sage-btn'
                  : 'bg-white dark:bg-[#212922] text-[#2c332d] dark:text-[#ede8e0] border border-[#e2ddd4] dark:border-[#313d33]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-3 text-[#8a8a8a]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notifications..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none"
          />
        </div>
      </div>

      {/* Notifications Cards Stream */}
      <div className="space-y-3">
        {filteredNotifications.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-sm">
            <Bell className="w-10 h-10 mx-auto text-[#8a8a8a]/40 mb-2" />
            <h3 className="font-bold text-sm text-[#2c332d] dark:text-[#f8f5f0]">No notifications matching filter</h3>
            <p className="text-xs text-[#8a8a8a]">Your operational feed is up to date.</p>
          </div>
        ) : (
          filteredNotifications.map((n, idx) => (
            <div
              key={`${n.id || 'notif'}-${idx}`}
              className={`p-4 rounded-2xl bg-white dark:bg-[#212922] border transition flex items-start justify-between gap-4 card-3d ${
                !n.read 
                  ? 'border-[#5a6a5d] dark:border-[#4a554c] shadow-md ring-1 ring-[#5a6a5d]/20' 
                  : 'border-[#e2ddd4] dark:border-[#313d33] shadow-sm opacity-90'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`p-2.5 rounded-xl ${
                  n.type === 'payment' ? 'bg-[#2c5530]/20 text-[#2c5530] dark:text-[#b7e3bd]' :
                  n.type === 'warning' ? 'bg-[#c97c5d]/20 text-[#c97c5d] dark:text-[#f2ae94]' :
                  n.type === 'booking' ? 'bg-[#5a6a5d]/20 text-[#5a6a5d] dark:text-[#cad8ce]' :
                  'bg-[#3b5360]/20 text-[#3b5360] dark:text-[#8cb3ca]'
                }`}>
                  {n.type === 'payment' ? <CheckCircle2 className="w-4 h-4" /> :
                   n.type === 'warning' ? <AlertTriangle className="w-4 h-4" /> :
                   n.type === 'booking' ? <CheckCheck className="w-4 h-4" /> :
                   <Info className="w-4 h-4" />}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-xs text-[#2c332d] dark:text-[#f8f5f0]">{n.title}</h4>
                    {!n.read && (
                      <span className="w-2 h-2 rounded-full bg-[#c97c5d] animate-pulse" />
                    )}
                  </div>
                  <p className="text-xs text-[#3d3d3d] dark:text-[#c4bfb6] mt-0.5 leading-relaxed">{n.message}</p>
                </div>
              </div>

              <span className="text-[10px] text-[#8a8a8a] whitespace-nowrap flex items-center gap-1 font-mono">
                <Clock className="w-3 h-3" /> {n.timestamp}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
