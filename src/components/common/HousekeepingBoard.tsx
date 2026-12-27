import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Wrench,
  CheckCircle2,
  BedDouble,
  AlertTriangle,
  Search,
  Plus,
  Download,
  UserCheck,
  Clock,
  X,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { Room } from '../../types';

interface MaintenanceTicket {
  id: string;
  roomId: string;
  roomNumber: string;
  branch: string;
  issue: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assignedTo: string;
  status: 'open' | 'resolved';
  createdAt: string;
  resolvedAt?: string;
}

const ASSIGNMENTS_KEY = 'm2_hotels_hk_assignments_v1';
const TICKETS_KEY = 'm2_hotels_hk_tickets_v1';

const PRIORITY_STYLES: Record<MaintenanceTicket['priority'], string> = {
  low: 'bg-slate-100 text-slate-700 dark:bg-slate-800/60 dark:text-slate-300',
  medium: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
  urgent: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
};

const STATUS_BADGE: Record<Room['status'], { labelKey: 'hk_ready' | 'hk_occupied' | 'hk_cleaning' | 'hk_maintenance'; cls: string; raw?: string }> = {
  available: {
    labelKey: 'hk_ready',
    cls: 'bg-[#2c5530]/12 text-[#2c5530] dark:bg-[#2c5530]/30 dark:text-[#b7e3bd] border-[#2c5530]/25',
  },
  occupied: {
    labelKey: 'hk_occupied',
    cls: 'bg-blue-500/12 text-blue-700 dark:bg-blue-900/35 dark:text-blue-300 border-blue-500/25',
  },
  reserved: {
    labelKey: 'hk_occupied',
    raw: 'Reserved',
    cls: 'bg-purple-500/12 text-purple-700 dark:bg-purple-900/35 dark:text-purple-300 border-purple-500/25',
  },
  cleaning: {
    labelKey: 'hk_cleaning',
    cls: 'bg-amber-500/12 text-amber-800 dark:bg-amber-900/35 dark:text-amber-300 border-amber-500/25',
  },
  maintenance: {
    labelKey: 'hk_maintenance',
    cls: 'bg-[#c97c5d]/15 text-[#a04c2d] dark:bg-[#c97c5d]/25 dark:text-[#f2b8a2] border-[#c97c5d]/30',
  },
};

export const HousekeepingBoard: React.FC = () => {
  const { rooms, staff, selectedBranch, lockedHotelBranch, activePortal, updateRoomStatus, addAuditLog } = useApp();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const strictBranch = activePortal === 'super_admin' ? selectedBranch : (lockedHotelBranch || selectedBranch);

  const [viewMode, setViewMode] = useState<'rooms' | 'tickets'>('rooms');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showTicketModal, setShowTicketModal] = useState(false);

  // Persisted staff assignments per roomId
  const [assignments, setAssignments] = useState<Record<string, string>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem(ASSIGNMENTS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Persisted maintenance tickets
  const [tickets, setTickets] = useState<MaintenanceTicket[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(TICKETS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Ticket form state
  const [formRoomId, setFormRoomId] = useState('');
  const [formIssue, setFormIssue] = useState('');
  const [formPriority, setFormPriority] = useState<MaintenanceTicket['priority']>('medium');
  const [formAssignee, setFormAssignee] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(assignments));
    } catch {
      // ignore storage quota errors
    }
  }, [assignments]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TICKETS_KEY, JSON.stringify(tickets));
    } catch {
      // ignore storage quota errors
    }
  }, [tickets]);

  const branchRooms = useMemo(
    () =>
      (rooms || []).filter(
        r => (activePortal === 'super_admin' && strictBranch === 'All Branches') || r.branch === strictBranch
      ),
    [rooms, strictBranch, activePortal]
  );

  const branchStaff = useMemo(() => {
    const all = (staff || []).filter(
      s => (activePortal === 'super_admin' && strictBranch === 'All Branches') || s.branch === strictBranch
    );
    const hkFirst = all.filter(
      s => s.category === 'Cleaners' || s.category === 'Maintenance'
    );
    return hkFirst.length > 0 ? hkFirst : all;
  }, [staff, strictBranch, activePortal]);

  const branchTickets = useMemo(
    () =>
      tickets.filter(
        tk => (activePortal === 'super_admin' && strictBranch === 'All Branches') || tk.branch === strictBranch
      ),
    [tickets, strictBranch, activePortal]
  );

  const openTicketsCount = branchTickets.filter(tk => tk.status === 'open').length;

  const stats = useMemo(
    () => ({
      total: branchRooms.length,
      ready: branchRooms.filter(r => r.status === 'available').length,
      cleaning: branchRooms.filter(r => r.status === 'cleaning').length,
      maintenance: branchRooms.filter(r => r.status === 'maintenance').length,
      occupied: branchRooms.filter(r => r.status === 'occupied' || r.checkInStatus === 'checked_in').length,
    }),
    [branchRooms]
  );

  const filteredRooms = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return branchRooms.filter(room => {
      const matchesStatus = statusFilter === 'all' || room.status === statusFilter;
      const assigned = (assignments[room.id] || '').toLowerCase();
      const matchesQuery =
        !q ||
        room.number.toLowerCase().includes(q) ||
        room.type.toLowerCase().includes(q) ||
        room.category.toLowerCase().includes(q) ||
        assigned.includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [branchRooms, statusFilter, searchTerm, assignments]);

  const handleAssignStaff = (room: Room, staffName: string) => {
    setAssignments(prev => ({ ...prev, [room.id]: staffName }));
    if (addAuditLog && staffName) {
      addAuditLog('HOUSEKEEPING_ASSIGNED', `Assigned ${staffName} to Room ${room.number} (${room.branch})`);
    }
    if (staffName) {
      showToast(`Assigned ${staffName} to Room ${room.number}`, 'success');
    }
  };

  const handleStatusChange = (room: Room, status: Room['status']) => {
    updateRoomStatus(room.id, status);
    showToast(`Room ${room.number} marked as ${status}`, 'info');
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    const targetRoom = branchRooms.find(r => r.id === formRoomId) || branchRooms[0];
    if (!targetRoom || !formIssue.trim()) return;

    const newTicket: MaintenanceTicket = {
      id: `MT-${Date.now().toString(36).toUpperCase()}`,
      roomId: targetRoom.id,
      roomNumber: targetRoom.number,
      branch: targetRoom.branch,
      issue: formIssue.trim(),
      priority: formPriority,
      assignedTo: formAssignee || t('hk_unassigned'),
      status: 'open',
      createdAt: new Date().toLocaleString(),
    };

    setTickets(prev => [newTicket, ...prev]);
    updateRoomStatus(targetRoom.id, 'maintenance');
    showToast(`Ticket ${newTicket.id} opened for Room ${targetRoom.number}`, 'warning');
    setFormIssue('');
    setFormPriority('medium');
    setFormAssignee('');
    setShowTicketModal(false);
    setViewMode('tickets');
  };

  const toggleTicketStatus = (ticket: MaintenanceTicket) => {
    const nextStatus: MaintenanceTicket['status'] =
      ticket.status === 'open' ? 'resolved' : 'open';
    setTickets(prev =>
      prev.map(item =>
        item.id === ticket.id
          ? {
              ...item,
              status: nextStatus,
              resolvedAt: nextStatus === 'resolved' ? new Date().toLocaleString() : undefined,
            }
          : item
      )
    );
    if (nextStatus === 'resolved') {
      updateRoomStatus(ticket.roomId, 'cleaning');
      showToast(`Ticket ${ticket.id} resolved — Room ${ticket.roomNumber} moved to cleaning`, 'success');
    } else {
      updateRoomStatus(ticket.roomId, 'maintenance');
      showToast(`Ticket ${ticket.id} reopened`, 'warning');
    }
  };

  const handleExportCSV = () => {
    const header = ['Room Number', 'Category', 'Type', 'Branch', 'Floor', 'Status', 'Assigned Staff', 'Open Tickets'];
    const rows = branchRooms.map(room => {
      const ticketCount = branchTickets.filter(tk => tk.roomId === room.id && tk.status === 'open').length;
      return [
        room.number,
        room.category,
        room.type,
        room.branch,
        room.floor,
        room.status,
        assignments[room.id] || 'Unassigned',
        ticketCount,
      ]
        .map(val => `"${String(val).replace(/"/g, '""')}"`)
        .join(',');
    });

    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `m2-housekeeping-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Housekeeping CSV exported', 'success');
  };

  const priorityLabel = (p: MaintenanceTicket['priority']) => {
    if (p === 'low') return t('hk_priority_low');
    if (p === 'medium') return t('hk_priority_medium');
    if (p === 'high') return t('hk_priority_high');
    return t('hk_priority_urgent');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-[#1b231d] text-white border border-[#2d3a30] shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#c97c5d]" />
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">{t('hk_title')}</h1>
          </div>
          <p className="text-xs sm:text-sm text-[#c4bfb6]">{t('hk_subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('hk_export_csv')}</span>
          </button>
          <button
            onClick={() => {
              setFormRoomId(branchRooms[0]?.id || '');
              setShowTicketModal(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#c97c5d] hover:bg-[#b56b4e] text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('hk_new_ticket')}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: t('hk_total_rooms'), value: stats.total, icon: BedDouble, accent: 'text-[#2c332d] dark:text-[#f8f5f0]' },
          { label: t('hk_ready'), value: stats.ready, icon: CheckCircle2, accent: 'text-[#2c5530] dark:text-[#b7e3bd]' },
          { label: t('hk_cleaning'), value: stats.cleaning, icon: Sparkles, accent: 'text-amber-700 dark:text-amber-300' },
          { label: t('hk_maintenance'), value: stats.maintenance, icon: Wrench, accent: 'text-[#c97c5d]' },
          { label: t('hk_occupied'), value: stats.occupied, icon: UserCheck, accent: 'text-blue-700 dark:text-blue-300' },
          { label: t('hk_open_tickets'), value: openTicketsCount, icon: AlertTriangle, accent: 'text-red-600 dark:text-red-400' },
        ].map(card => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="p-4 rounded-2xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#303c32] shadow-xs"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold text-[#6b726c] dark:text-[#a4ada5] truncate">{card.label}</span>
                <Icon className={`w-4 h-4 flex-shrink-0 ${card.accent}`} />
              </div>
              <p className={`text-2xl font-extrabold tabular-nums ${card.accent}`}>{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[#ede8e0] dark:bg-[#252f27] border border-[#e2ddd4] dark:border-[#303c32] w-fit">
          <button
            onClick={() => setViewMode('rooms')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              viewMode === 'rooms'
                ? 'bg-[#2c5530] text-white shadow-xs'
                : 'text-[#3d3d3d] dark:text-[#c4bfb6] hover:text-[#2c5530]'
            }`}
          >
            {t('hk_tab_rooms')} ({branchRooms.length})
          </button>
          <button
            onClick={() => setViewMode('tickets')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              viewMode === 'tickets'
                ? 'bg-[#2c5530] text-white shadow-xs'
                : 'text-[#3d3d3d] dark:text-[#c4bfb6] hover:text-[#2c5530]'
            }`}
          >
            {t('hk_tab_tickets')} ({openTicketsCount})
          </button>
        </div>

        {viewMode === 'rooms' && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 md:max-w-lg">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8a8a8a] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={t('hk_search_placeholder')}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#2c5530]/40"
              />
            </div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] text-xs font-semibold text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#2c5530]/40"
            >
              <option value="all">{t('hk_filter_all')}</option>
              <option value="available">{t('hk_ready')}</option>
              <option value="cleaning">{t('hk_cleaning')}</option>
              <option value="maintenance">{t('hk_maintenance')}</option>
              <option value="occupied">{t('hk_occupied')}</option>
              <option value="reserved">Reserved</option>
            </select>
          </div>
        )}
      </div>

      {/* Room Turnover Grid */}
      {viewMode === 'rooms' && (
        filteredRooms.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#303c32] text-center text-sm text-[#6b726c] dark:text-[#a4ada5]">
            {t('hk_no_rooms')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredRooms.map(room => {
              const badge = STATUS_BADGE[room.status] || STATUS_BADGE.available;
              const openCount = branchTickets.filter(tk => tk.roomId === room.id && tk.status === 'open').length;

              return (
                <div
                  key={room.id}
                  className="p-4 rounded-2xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#303c32] shadow-xs flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-base font-extrabold text-[#2c332d] dark:text-[#f8f5f0]">
                          Room {room.number}
                        </p>
                        <p className="text-xs text-[#6b726c] dark:text-[#a4ada5]">
                          {room.type} · Floor {room.floor}
                        </p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${badge.cls}`}>
                        {badge.raw || t(badge.labelKey)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#6b726c] dark:text-[#a4ada5]">
                      <span className="truncate">{room.branch}</span>
                      {openCount > 0 && (
                        <span className="flex items-center gap-1 text-red-600 dark:text-red-400 font-bold">
                          <AlertTriangle className="w-3 h-3" />
                          {openCount}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Staff Assignment */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-[#5a6a5d] dark:text-[#b7e3bd] flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{t('hk_ticket_assignee')}</span>
                    </label>
                    <select
                      value={assignments[room.id] || ''}
                      onChange={e => handleAssignStaff(room, e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl bg-[#f8f5f0] dark:bg-[#1a221b] border border-[#e2ddd4] dark:border-[#354337] text-xs font-medium text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#2c5530]/40"
                    >
                      <option value="">{t('hk_assign_staff')}</option>
                      {branchStaff.map(member => (
                        <option key={member.id} value={member.name}>
                          {member.name} ({member.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quick Status Actions */}
                  <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[#ede8e0] dark:border-[#2b362d]">
                    <button
                      onClick={() => handleStatusChange(room, 'available')}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        room.status === 'available'
                          ? 'bg-[#2c5530] text-white'
                          : 'bg-[#ede8e0]/80 dark:bg-[#2a342c] text-[#2c332d] dark:text-[#ede8e0] hover:bg-[#2c5530]/15'
                      }`}
                    >
                      {t('hk_mark_ready')}
                    </button>
                    <button
                      onClick={() => handleStatusChange(room, 'cleaning')}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        room.status === 'cleaning'
                          ? 'bg-amber-600 text-white'
                          : 'bg-[#ede8e0]/80 dark:bg-[#2a342c] text-[#2c332d] dark:text-[#ede8e0] hover:bg-amber-500/20'
                      }`}
                    >
                      {t('hk_mark_cleaning')}
                    </button>
                    <button
                      onClick={() => handleStatusChange(room, 'maintenance')}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        room.status === 'maintenance'
                          ? 'bg-[#c97c5d] text-white'
                          : 'bg-[#ede8e0]/80 dark:bg-[#2a342c] text-[#2c332d] dark:text-[#ede8e0] hover:bg-[#c97c5d]/20'
                      }`}
                    >
                      {t('hk_mark_maintenance')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Maintenance Tickets View */}
      {viewMode === 'tickets' && (
        branchTickets.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#303c32] text-center space-y-2">
            <Wrench className="w-8 h-8 text-[#5a6a5d] dark:text-[#a8d5af] mx-auto opacity-70" />
            <p className="text-sm font-semibold text-[#2c332d] dark:text-[#ede8e0]">{t('hk_no_tickets')}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {branchTickets.map(ticket => (
              <div
                key={ticket.id}
                className="p-4 rounded-2xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#303c32] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-[#6b726c] dark:text-[#a4ada5]">{ticket.id}</span>
                    <span className="text-sm font-extrabold text-[#2c332d] dark:text-[#f8f5f0]">
                      Room {ticket.roomNumber}
                    </span>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${PRIORITY_STYLES[ticket.priority]}`}>
                      {priorityLabel(ticket.priority)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                        ticket.status === 'resolved'
                          ? 'bg-[#2c5530]/15 text-[#2c5530] dark:text-[#b7e3bd]'
                          : 'bg-red-500/12 text-red-700 dark:text-red-300'
                      }`}
                    >
                      {ticket.status === 'resolved' ? t('hk_ticket_resolved') : t('hk_open_tickets')}
                    </span>
                  </div>
                  <p className="text-sm text-[#3d3d3d] dark:text-[#ede8e0]">{ticket.issue}</p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#6b726c] dark:text-[#a4ada5]">
                    <span className="flex items-center gap-1">
                      <UserCheck className="w-3 h-3" /> {ticket.assignedTo}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {ticket.createdAt}
                    </span>
                    <span>{ticket.branch}</span>
                  </div>
                </div>

                <button
                  onClick={() => toggleTicketStatus(ticket)}
                  className={`flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex-shrink-0 ${
                    ticket.status === 'open'
                      ? 'bg-[#2c5530] hover:bg-[#234326] text-white'
                      : 'bg-[#ede8e0] dark:bg-[#2a342c] text-[#2c332d] dark:text-[#ede8e0] hover:bg-[#e2ddd4]'
                  }`}
                >
                  {ticket.status === 'open' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t('hk_ticket_resolve')}</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t('hk_ticket_reopen')}</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )
      )}

      <p className="text-[11px] text-[#6b726c] dark:text-[#a4ada5]">{t('hk_saved_note')}</p>

      {/* Create Ticket Modal */}
      {showTicketModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-2xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#2c332d] dark:text-[#f8f5f0] flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#c97c5d]" />
                <span>{t('hk_new_ticket')}</span>
              </h2>
              <button
                onClick={() => setShowTicketModal(false)}
                className="p-1.5 rounded-lg hover:bg-[#ede8e0] dark:hover:bg-[#2b362d] text-[#5a6a5d] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">
                  {t('hk_ticket_room')}
                </label>
                <select
                  value={formRoomId}
                  onChange={e => setFormRoomId(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a221b] border border-[#e2ddd4] dark:border-[#354337] text-xs text-[#2c332d] dark:text-[#f8f5f0]"
                >
                  {branchRooms.map(room => (
                    <option key={room.id} value={room.id}>
                      Room {room.number} — {room.type} ({room.branch})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">
                  {t('hk_ticket_issue')}
                </label>
                <textarea
                  value={formIssue}
                  onChange={e => setFormIssue(e.target.value)}
                  required
                  rows={3}
                  placeholder="e.g. Air conditioner cooling slowly, bathroom tap leaking..."
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a221b] border border-[#e2ddd4] dark:border-[#354337] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#2c5530]/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">
                    {t('hk_ticket_priority')}
                  </label>
                  <select
                    value={formPriority}
                    onChange={e => setFormPriority(e.target.value as MaintenanceTicket['priority'])}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a221b] border border-[#e2ddd4] dark:border-[#354337] text-xs text-[#2c332d] dark:text-[#f8f5f0]"
                  >
                    <option value="low">{t('hk_priority_low')}</option>
                    <option value="medium">{t('hk_priority_medium')}</option>
                    <option value="high">{t('hk_priority_high')}</option>
                    <option value="urgent">{t('hk_priority_urgent')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">
                    {t('hk_ticket_assignee')}
                  </label>
                  <select
                    value={formAssignee}
                    onChange={e => setFormAssignee(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a221b] border border-[#e2ddd4] dark:border-[#354337] text-xs text-[#2c332d] dark:text-[#f8f5f0]"
                  >
                    <option value="">{t('hk_unassigned')}</option>
                    {branchStaff.map(member => (
                      <option key={member.id} value={member.name}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTicketModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#ede8e0] dark:bg-[#2a342c] text-xs font-bold text-[#2c332d] dark:text-[#ede8e0] cursor-pointer"
                >
                  {t('close')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#2c5530] hover:bg-[#234326] text-xs font-bold text-white cursor-pointer"
                >
                  {t('hk_ticket_submit')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
