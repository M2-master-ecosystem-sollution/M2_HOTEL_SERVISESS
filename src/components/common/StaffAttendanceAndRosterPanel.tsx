import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  Pencil,
  Phone,
  Plus,
  Search,
  Send,
  Trash2,
  Users
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { RosterDay, StaffRosterEntry } from '../../types';
import { isSameHotel } from '../../utils/hotelIsolation';

interface StaffAttendanceAndRosterPanelProps {
  mode: 'manager' | 'staff_reception';
  initialSection?: 'attendance' | 'roster' | 'performance';
}

const WEEK_DAYS: RosterDay[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const JS_DAY_TO_ROSTER: RosterDay[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const formatMinutes = (minutes?: number): string => {
  if (!minutes || minutes <= 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

export const StaffAttendanceAndRosterPanel: React.FC<StaffAttendanceAndRosterPanelProps> = ({
  mode,
  initialSection = 'attendance'
}) => {
  const {
    staff,
    staffAttendance,
    staffRosters,
    staffCheckIn,
    staffCheckOut,
    upsertRosterEntry,
    deleteRosterEntry,
    postRosterToReception,
    lockedHotelBranch,
    selectedBranch,
    currentUser
  } = useApp();
  const { showToast } = useToast();

  const isManager = mode === 'manager';
  const strictBranch = lockedHotelBranch || (selectedBranch !== 'All Branches' ? selectedBranch : '');

  const [section, setSection] = useState<'attendance' | 'roster' | 'performance'>(initialSection);
  const [now, setNow] = useState<Date>(() => new Date());
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [attendanceNote, setAttendanceNote] = useState('');
  const [selectedRosterDayFilter, setSelectedRosterDayFilter] = useState<RosterDay | 'All'>('All');

  // Manager Roster Builder State
  const [showRosterForm, setShowRosterForm] = useState(false);
  const [editingRosterId, setEditingRosterId] = useState<string | null>(null);
  const [rosterForm, setRosterForm] = useState<{
    staffId: string;
    staffName: string;
    phone: string;
    category: string;
    shiftLabel: string;
    startTime: string;
    endTime: string;
    workingDays: RosterDay[];
    notes: string;
  }>({
    staffId: '',
    staffName: '',
    phone: '',
    category: 'Receptionist',
    shiftLabel: 'Morning Shift',
    startTime: '07:00',
    endTime: '15:00',
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    notes: ''
  });

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const todayIso = now.toISOString().slice(0, 10);
  const todayRosterDay: RosterDay = JS_DAY_TO_ROSTER[now.getDay()];

  const branchStaff = useMemo(
    () => (strictBranch ? staff.filter((s) => isSameHotel(s.branch, strictBranch)) : staff),
    [staff, strictBranch]
  );

  // Auto-select current logged-in staff member if matched
  useEffect(() => {
    if (selectedStaffId && branchStaff.some((s) => s.id === selectedStaffId)) return;
    const matched = branchStaff.find(
      (s) =>
        s.name.toLowerCase() === currentUser.name.toLowerCase() ||
        (currentUser.phone && s.phone === currentUser.phone)
    );
    if (matched) {
      setSelectedStaffId(matched.id);
    } else if (branchStaff[0]) {
      setSelectedStaffId(branchStaff[0].id);
    }
  }, [branchStaff, currentUser.name, currentUser.phone, selectedStaffId]);

  const branchAttendance = useMemo(
    () =>
      strictBranch
        ? staffAttendance.filter((a) => isSameHotel(a.branch, strictBranch))
        : staffAttendance,
    [staffAttendance, strictBranch]
  );

  const branchRosters = useMemo(() => {
    const scoped = strictBranch
      ? staffRosters.filter((r) => isSameHotel(r.branch, strictBranch))
      : staffRosters;
    return isManager ? scoped : scoped.filter((r) => r.status === 'published');
  }, [staffRosters, strictBranch, isManager]);

  const todayRecords = useMemo(
    () => branchAttendance.filter((a) => a.date === todayIso),
    [branchAttendance, todayIso]
  );

  const currentlyCheckedIn = useMemo(
    () => todayRecords.filter((a) => !a.checkOutTime),
    [todayRecords]
  );

  const onDutyRosterToday = useMemo(
    () =>
      branchRosters.filter(
        (r) => r.status === 'published' && r.workingDays.includes(todayRosterDay)
      ),
    [branchRosters, todayRosterDay]
  );

  const draftRosterCount = useMemo(
    () => branchRosters.filter((r) => r.status === 'draft').length,
    [branchRosters]
  );

  const selectedMember = branchStaff.find((s) => s.id === selectedStaffId);
  const selectedActiveRecord = selectedMember
    ? todayRecords.find((a) => a.staffId === selectedMember.id && !a.checkOutTime)
    : undefined;

  const filteredAttendance = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return branchAttendance;
    return branchAttendance.filter(
      (a) =>
        a.staffName.toLowerCase().includes(q) ||
        (a.staffCategory || '').toLowerCase().includes(q) ||
        a.date.includes(q) ||
        a.status.toLowerCase().includes(q)
    );
  }, [branchAttendance, searchTerm]);

  const filteredRosters = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return branchRosters.filter((r) => {
      const matchesDay =
        selectedRosterDayFilter === 'All' || r.workingDays.includes(selectedRosterDayFilter);
      const matchesSearch =
        !q ||
        r.staffName.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.shiftLabel.toLowerCase().includes(q);
      return matchesDay && matchesSearch;
    });
  }, [branchRosters, selectedRosterDayFilter, searchTerm]);

  const staffPerformanceRows = useMemo(() => {
    return branchStaff.map((member) => {
      const logs = branchAttendance.filter((a) => a.staffId === member.id);
      const presentCount = logs.filter((a) => a.status === 'present').length;
      const lateCount = logs.filter((a) => a.status === 'late').length;
      const totalShifts = presentCount + lateCount;
      const totalMinutes = logs.reduce((acc, a) => acc + (a.totalMinutes || 0), 0);
      const punctualityPct =
        totalShifts > 0 ? Math.round((presentCount / totalShifts) * 100) : 100;
      const isCheckedInNow = todayRecords.some(
        (a) => a.staffId === member.id && !a.checkOutTime
      );
      return {
        member,
        presentCount,
        lateCount,
        totalShifts,
        totalMinutes,
        punctualityPct,
        isCheckedInNow
      };
    });
  }, [branchStaff, branchAttendance, todayRecords]);

  const handleCheckIn = () => {
    if (!selectedMember) {
      showToast('Select a staff member first.', 'error');
      return;
    }
    const res = staffCheckIn(
      selectedMember.id,
      attendanceNote,
      isManager ? 'manager' : 'reception'
    );
    if (!res.ok) {
      showToast(res.error || 'Could not check in.', 'error');
      return;
    }
    setAttendanceNote('');
    showToast(
      `${selectedMember.name} checked in at ${res.record?.checkInTime} (${
        res.record?.status === 'late' ? 'Late' : 'On Time'
      }).`,
      'success'
    );
  };

  const handleCheckOut = () => {
    if (!selectedMember) {
      showToast('Select a staff member first.', 'error');
      return;
    }
    const res = staffCheckOut(
      selectedMember.id,
      attendanceNote,
      isManager ? 'manager' : 'reception'
    );
    if (!res.ok) {
      showToast(res.error || 'Could not check out.', 'error');
      return;
    }
    setAttendanceNote('');
    showToast(
      `${selectedMember.name} checked out at ${res.record?.checkOutTime} (${formatMinutes(
        res.record?.totalMinutes
      )}).`,
      'success'
    );
  };

  const openNewRosterForm = () => {
    setEditingRosterId(null);
    const defaultStaff = branchStaff[0];
    setRosterForm({
      staffId: defaultStaff?.id || '',
      staffName: defaultStaff?.name || '',
      phone: defaultStaff?.phone || '',
      category: defaultStaff?.category || 'Receptionist',
      shiftLabel: 'Morning Shift',
      startTime: '07:00',
      endTime: '15:00',
      workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      notes: ''
    });
    setShowRosterForm(true);
  };

  const openEditRosterForm = (entry: StaffRosterEntry) => {
    setEditingRosterId(entry.id);
    setRosterForm({
      staffId: entry.staffId || '',
      staffName: entry.staffName,
      phone: entry.phone,
      category: entry.category,
      shiftLabel: entry.shiftLabel,
      startTime: entry.startTime,
      endTime: entry.endTime,
      workingDays: entry.workingDays,
      notes: entry.notes || ''
    });
    setShowRosterForm(true);
  };

  const toggleWorkingDay = (day: RosterDay) => {
    setRosterForm((prev) => ({
      ...prev,
      workingDays: prev.workingDays.includes(day)
        ? prev.workingDays.filter((d) => d !== day)
        : [...prev.workingDays, day]
    }));
  };

  const handleSaveRoster = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rosterForm.staffName.trim() || !rosterForm.phone.trim()) {
      showToast('Staff name and phone number are required.', 'error');
      return;
    }
    if (rosterForm.workingDays.length === 0) {
      showToast('Select at least one working day for this staff member.', 'error');
      return;
    }
    upsertRosterEntry({
      id: editingRosterId || undefined,
      branch: strictBranch || selectedBranch,
      staffId: rosterForm.staffId || undefined,
      staffName: rosterForm.staffName,
      phone: rosterForm.phone,
      category: rosterForm.category,
      shiftLabel: rosterForm.shiftLabel,
      startTime: rosterForm.startTime,
      endTime: rosterForm.endTime,
      workingDays: rosterForm.workingDays,
      notes: rosterForm.notes
    });
    showToast(
      editingRosterId
        ? `Updated roster for ${rosterForm.staffName}.`
        : `Added ${rosterForm.staffName} to draft roster. Click "Post to Reception" when ready.`,
      'success'
    );
    setShowRosterForm(false);
    setEditingRosterId(null);
  };

  const handlePostRoster = () => {
    const res = postRosterToReception(strictBranch || undefined);
    if (res.count === 0) {
      showToast('Add at least one staff roster entry before posting.', 'error');
      return;
    }
    showToast(
      `Posted weekly roster (${res.count} entries) live to Reception for ${res.branch}!`,
      'success'
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner with Live Clock */}
      <div className="p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-[#122620] via-[#18332b] to-[#0f1f1b] text-white border border-emerald-500/25 shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-[11px] font-bold uppercase tracking-wider">
            <Clock className="w-3.5 h-3.5" />
            <span>
              {strictBranch || 'All Hotels'} • {todayRosterDay}, {todayIso}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            {isManager ? 'Staff Attendance, Performance & Roster' : 'Staff Check-In & Duty Roster'}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100/75 leading-relaxed">
            {isManager
              ? 'Monitor staff check-in/check-out logs, calculate worked hours and punctuality, build the weekly roster, and post it live to Reception.'
              : 'Clock staff in and out with live timestamps, and view the Manager-published weekly duty roster and who is on duty today.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="px-4 py-3 rounded-2xl bg-black/30 border border-white/15 backdrop-blur-md text-center min-w-[130px]">
            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">
              Live Clock
            </p>
            <p className="text-xl font-black font-mono tracking-tight">
              {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </p>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-center min-w-[100px]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
              Checked In
            </p>
            <p className="text-xl font-black">{currentlyCheckedIn.length}</p>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/20 text-center min-w-[110px]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-white/75">
              On Duty Today
            </p>
            <p className="text-xl font-black">{onDutyRosterToday.length}</p>
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSection('attendance')}
            className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer transition whitespace-nowrap ${
              section === 'attendance'
                ? 'bg-[#0f766e] text-white shadow-md'
                : 'bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#324036] text-[#2c332d] dark:text-[#e5ece6]'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Staff Attendance ({todayRecords.length} today)</span>
          </button>

          <button
            type="button"
            onClick={() => setSection('roster')}
            className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer transition whitespace-nowrap ${
              section === 'roster'
                ? 'bg-[#0f766e] text-white shadow-md'
                : 'bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#324036] text-[#2c332d] dark:text-[#e5ece6]'
            }`}
          >
            <CalendarDays className="w-4 h-4" />
            <span>Weekly Roster ({branchRosters.length})</span>
          </button>

          {isManager && (
            <button
              type="button"
              onClick={() => setSection('performance')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer transition whitespace-nowrap ${
                section === 'performance'
                  ? 'bg-[#0f766e] text-white shadow-md'
                  : 'bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#324036] text-[#2c332d] dark:text-[#e5ece6]'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Staff Performance</span>
            </button>
          )}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#8a8a8a] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search staff, role, date..."
            className="w-full pl-9 pr-3 py-2 rounded-2xl bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#324036] text-xs focus:outline-none focus:border-[#0f766e]"
          />
        </div>
      </div>

      {/* SECTION 1: ATTENDANCE CHECK-IN & CHECK-OUT */}
      {section === 'attendance' && (
        <div className="space-y-5">
          {/* Quick Clock-In / Clock-Out Terminal */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#324036] shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-[#2c332d] dark:text-white">
                  Staff Check-In / Check-Out Terminal
                </h2>
                <p className="text-xs text-[#8a8a8a]">
                  On-time shift threshold: 08:30 AM. Check-in after 08:30 is automatically marked Late.
                </p>
              </div>
              {selectedMember && (
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider self-start sm:self-center ${
                    selectedActiveRecord
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-200 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {selectedActiveRecord
                    ? `Checked In since ${selectedActiveRecord.checkInTime}`
                    : 'Not Currently Checked In'}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-5 space-y-1">
                <label className="text-[11px] font-bold uppercase text-[#5a6a5d] dark:text-[#cad8ce]">
                  Select Staff Member
                </label>
                <select
                  value={selectedStaffId}
                  onChange={(e) => setSelectedStaffId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#e2ddd4] dark:border-[#324036] text-xs font-bold text-[#2c332d] dark:text-white focus:outline-none"
                >
                  {branchStaff.length === 0 ? (
                    <option value="">No staff registered for this hotel yet</option>
                  ) : (
                    branchStaff.map((s) => (
                      <option key={s.id} value={s.id} className="dark:bg-[#1e2721]">
                        {s.name} — {s.category}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="md:col-span-4 space-y-1">
                <label className="text-[11px] font-bold uppercase text-[#5a6a5d] dark:text-[#cad8ce]">
                  Optional Shift Note
                </label>
                <input
                  type="text"
                  value={attendanceNote}
                  onChange={(e) => setAttendanceNote(e.target.value)}
                  placeholder="e.g., Covering front desk morning shift"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#e2ddd4] dark:border-[#324036] text-xs text-[#2c332d] dark:text-white focus:outline-none"
                />
              </div>

              <div className="md:col-span-3 flex gap-2">
                <button
                  type="button"
                  onClick={handleCheckIn}
                  disabled={!selectedMember || Boolean(selectedActiveRecord)}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Check In</span>
                </button>
                <button
                  type="button"
                  onClick={handleCheckOut}
                  disabled={!selectedMember || !selectedActiveRecord}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#c97c5d] hover:bg-[#b56b4d] disabled:opacity-45 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Check Out</span>
                </button>
              </div>
            </div>
          </div>

          {/* Attendance History Table */}
          <div className="p-5 rounded-3xl bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#324036] shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#2c332d] dark:text-white">
                Attendance Log History ({filteredAttendance.length})
              </h3>
              <span className="text-[11px] font-semibold text-[#8a8a8a]">
                Saved timestamps for Manager review
              </span>
            </div>

            {filteredAttendance.length === 0 ? (
              <div className="py-10 text-center space-y-2 text-[#8a8a8a]">
                <Clock className="w-10 h-10 mx-auto opacity-45" />
                <p className="text-xs font-bold">No check-in records yet.</p>
                <p className="text-[11px]">Use the terminal above to record the first staff check-in.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[680px]">
                  <thead>
                    <tr className="border-b border-[#ede8e0] dark:border-[#2e3c32] text-[10px] font-extrabold uppercase text-[#8a8a8a]">
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Staff Member</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3">Check-In</th>
                      <th className="py-2.5 px-3">Check-Out</th>
                      <th className="py-2.5 px-3">Hours Worked</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Recorded By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ede8e0] dark:divide-[#2b372e]">
                    {filteredAttendance.map((rec) => (
                      <tr key={rec.id} className="hover:bg-[#f8f5f0]/70 dark:hover:bg-white/5">
                        <td className="py-3 px-3 font-mono text-[11px] whitespace-nowrap">{rec.date}</td>
                        <td className="py-3 px-3 font-bold text-[#2c332d] dark:text-white">
                          {rec.staffName}
                          {rec.notes && (
                            <span className="block text-[10px] font-normal text-[#8a8a8a] truncate max-w-[200px]">
                              {rec.notes}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-[#5a6a5d] dark:text-[#cad8ce]">
                          {rec.staffCategory || rec.staffRole || 'Staff'}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-emerald-700 dark:text-emerald-300">
                          {rec.checkInTime}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-[#c97c5d]">
                          {rec.checkOutTime || (
                            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              Active
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px]">
                          {formatMinutes(rec.totalMinutes)}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                              rec.status === 'present'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : rec.status === 'late'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {rec.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-[11px] text-[#8a8a8a]">{rec.recordedBy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: WEEKLY STAFF ROSTER */}
      {section === 'roster' && (
        <div className="space-y-5">
          {/* On Duty Today Spotlight */}
          <div className="p-5 rounded-3xl bg-gradient-to-br from-[#0f766e]/10 to-emerald-500/5 border border-[#0f766e]/30 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0f766e] dark:text-emerald-300" />
                <h3 className="text-sm font-extrabold text-[#2c332d] dark:text-white">
                  On Duty Today ({todayRosterDay}) — {onDutyRosterToday.length} Staff Scheduled
                </h3>
              </div>
              {isManager && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openNewRosterForm}
                    className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#1e2721] border border-[#0f766e]/40 text-[#0f766e] dark:text-emerald-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#0f766e]/10"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Staff to Roster</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePostRoster}
                    className="px-4 py-2 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      Post to Reception
                      {draftRosterCount > 0 ? ` (${draftRosterCount} draft)` : ''}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {onDutyRosterToday.length === 0 ? (
              <p className="text-xs text-[#8a8a8a]">
                No staff scheduled for {todayRosterDay} yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {onDutyRosterToday.map((r) => (
                  <div
                    key={`today-${r.id}`}
                    className="p-3.5 rounded-2xl bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#324036] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#2c332d] dark:text-white truncate">
                        {r.staffName}
                      </p>
                      <p className="text-[11px] font-semibold text-[#0f766e] dark:text-emerald-300 truncate">
                        {r.category} • {r.shiftLabel}
                      </p>
                      <p className="text-[10px] text-[#8a8a8a] flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" /> {r.phone}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold block">
                        {r.startTime}–{r.endTime}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Manager Add / Edit Roster Form */}
          {isManager && showRosterForm && (
            <form
              onSubmit={handleSaveRoster}
              className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#1e2721] border-2 border-[#0f766e]/40 shadow-lg space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#2c332d] dark:text-white">
                  {editingRosterId ? 'Edit Staff Roster Entry' : 'Add Staff to Weekly Roster'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowRosterForm(false)}
                  className="text-xs font-bold text-[#8a8a8a] hover:text-[#2c332d] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-[#8a8a8a]">
                    Pick From Staff List (Optional)
                  </label>
                  <select
                    value={rosterForm.staffId}
                    onChange={(e) => {
                      const found = branchStaff.find((s) => s.id === e.target.value);
                      setRosterForm((prev) => ({
                        ...prev,
                        staffId: e.target.value,
                        staffName: found ? found.name : prev.staffName,
                        phone: found ? found.phone : prev.phone,
                        category: found ? found.category : prev.category
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#e2ddd4] dark:border-[#324036] text-xs focus:outline-none"
                  >
                    <option value="">Manual entry...</option>
                    {branchStaff.map((s) => (
                      <option key={s.id} value={s.id} className="dark:bg-[#1e2721]">
                        {s.name} ({s.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-[#8a8a8a]">
                    Staff Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={rosterForm.staffName}
                    onChange={(e) => setRosterForm((p) => ({ ...p, staffName: e.target.value }))}
                    placeholder="Full name"
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#e2ddd4] dark:border-[#324036] text-xs font-semibold focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-[#8a8a8a]">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={rosterForm.phone}
                    onChange={(e) => setRosterForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+234 803 ..."
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#e2ddd4] dark:border-[#324036] text-xs font-semibold focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-[#8a8a8a]">
                    Department / Role
                  </label>
                  <input
                    type="text"
                    value={rosterForm.category}
                    onChange={(e) => setRosterForm((p) => ({ ...p, category: e.target.value }))}
                    placeholder="Receptionist, Housekeeping..."
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#e2ddd4] dark:border-[#324036] text-xs font-semibold focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-[#8a8a8a]">
                    Shift Name
                  </label>
                  <select
                    value={rosterForm.shiftLabel}
                    onChange={(e) => {
                      const val = e.target.value;
                      let start = rosterForm.startTime;
                      let end = rosterForm.endTime;
                      if (val === 'Morning Shift') {
                        start = '07:00';
                        end = '15:00';
                      } else if (val === 'Afternoon Shift') {
                        start = '14:00';
                        end = '22:00';
                      } else if (val === 'Night Shift') {
                        start = '22:00';
                        end = '07:00';
                      }
                      setRosterForm((p) => ({ ...p, shiftLabel: val, startTime: start, endTime: end }));
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#e2ddd4] dark:border-[#324036] text-xs font-semibold focus:outline-none"
                  >
                    <option value="Morning Shift" className="dark:bg-[#1e2721]">Morning Shift</option>
                    <option value="Afternoon Shift" className="dark:bg-[#1e2721]">Afternoon Shift</option>
                    <option value="Night Shift" className="dark:bg-[#1e2721]">Night Shift</option>
                    <option value="Full Day Shift" className="dark:bg-[#1e2721]">Full Day Shift</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-[#8a8a8a]">Start Time</label>
                  <input
                    type="time"
                    value={rosterForm.startTime}
                    onChange={(e) => setRosterForm((p) => ({ ...p, startTime: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#e2ddd4] dark:border-[#324036] text-xs font-mono focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-[#8a8a8a]">End Time</label>
                  <input
                    type="time"
                    value={rosterForm.endTime}
                    onChange={(e) => setRosterForm((p) => ({ ...p, endTime: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#e2ddd4] dark:border-[#324036] text-xs font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-[#8a8a8a]">
                  Working Days of the Week *
                </label>
                <div className="flex flex-wrap gap-2">
                  {WEEK_DAYS.map((day) => {
                    const active = rosterForm.workingDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleWorkingDay(day)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                          active
                            ? 'bg-[#0f766e] text-white shadow-sm'
                            : 'bg-[#f8f5f0] dark:bg-[#141a15] border border-[#e2ddd4] dark:border-[#324036] text-[#5a6a5d] dark:text-[#cad8ce]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ede8e0] dark:border-[#2e3c32]">
                <button
                  type="button"
                  onClick={() => setShowRosterForm(false)}
                  className="px-4 py-2 rounded-xl bg-[#ede8e0] dark:bg-[#2a362c] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-extrabold cursor-pointer"
                >
                  {editingRosterId ? 'Save Changes' : 'Save to Roster'}
                </button>
              </div>
            </form>
          )}

          {/* Day Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['All', ...WEEK_DAYS] as const).map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedRosterDayFilter(day)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition ${
                  selectedRosterDayFilter === day
                    ? 'bg-[#2c5530] text-white'
                    : day === todayRosterDay
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35'
                    : 'bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#324036] text-[#5a6a5d] dark:text-[#cad8ce]'
                }`}
              >
                {day === todayRosterDay ? `${day} (Today)` : day}
              </button>
            ))}
          </div>

          {/* Weekly Schedule Table */}
          <div className="p-5 rounded-3xl bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#324036] shadow-sm overflow-x-auto">
            {filteredRosters.length === 0 ? (
              <div className="py-10 text-center space-y-2 text-[#8a8a8a]">
                <CalendarDays className="w-10 h-10 mx-auto opacity-45" />
                <p className="text-xs font-bold">No roster entries found.</p>
                {isManager ? (
                  <p className="text-[11px]">Click "Add Staff to Roster" to schedule your team.</p>
                ) : (
                  <p className="text-[11px]">Your Hotel Manager has not posted a roster yet.</p>
                )}
              </div>
            ) : (
              <table className="w-full text-left text-xs min-w-[780px]">
                <thead>
                  <tr className="border-b border-[#ede8e0] dark:border-[#2e3c32] text-[10px] font-extrabold uppercase text-[#8a8a8a]">
                    <th className="py-2.5 px-3">Staff Name</th>
                    <th className="py-2.5 px-3">Phone</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Shift Time</th>
                    {WEEK_DAYS.map((d) => (
                      <th
                        key={d}
                        className={`py-2.5 px-1.5 text-center ${
                          d === todayRosterDay ? 'text-emerald-600 dark:text-emerald-300' : ''
                        }`}
                      >
                        {d}
                      </th>
                    ))}
                    <th className="py-2.5 px-3">Status</th>
                    {isManager && <th className="py-2.5 px-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ede8e0] dark:divide-[#2b372e]">
                  {filteredRosters.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#f8f5f0]/60 dark:hover:bg-white/5">
                      <td className="py-3 px-3 font-extrabold text-[#2c332d] dark:text-white whitespace-nowrap">
                        {entry.staffName}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#5a6a5d] dark:text-[#cad8ce] whitespace-nowrap">
                        {entry.phone}
                      </td>
                      <td className="py-3 px-3 text-[#5a6a5d] dark:text-[#cad8ce] whitespace-nowrap">
                        {entry.category}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="font-semibold text-[#2c332d] dark:text-white block">
                          {entry.shiftLabel}
                        </span>
                        <span className="text-[10px] font-mono text-[#8a8a8a]">
                          {entry.startTime} – {entry.endTime}
                        </span>
                      </td>
                      {WEEK_DAYS.map((d) => {
                        const isWorking = entry.workingDays.includes(d);
                        return (
                          <td key={d} className="py-3 px-1.5 text-center">
                            {isWorking ? (
                              <span
                                className={`inline-flex w-6 h-6 rounded-lg items-center justify-center ${
                                  d === todayRosterDay
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                }`}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </span>
                            ) : (
                              <span className="text-[#c5c0b6] dark:text-white/20 text-[10px]">—</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            entry.status === 'published'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {entry.status === 'published' ? 'Posted' : 'Draft'}
                        </span>
                      </td>
                      {isManager && (
                        <td className="py-3 px-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditRosterForm(entry)}
                              className="p-1.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-[#0f766e] dark:text-emerald-300 cursor-pointer"
                              title="Edit roster entry"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                deleteRosterEntry(entry.id);
                                showToast(`Removed ${entry.staffName} from roster.`, 'info');
                              }}
                              className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-600 cursor-pointer"
                              title="Delete roster entry"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: MANAGER STAFF PERFORMANCE SUMMARY */}
      {section === 'performance' && isManager && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {staffPerformanceRows.length === 0 ? (
            <div className="col-span-full p-10 text-center rounded-3xl bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#324036] text-xs text-[#8a8a8a]">
              No staff records found for this hotel yet.
            </div>
          ) : (
            staffPerformanceRows.map((row) => (
              <div
                key={row.member.id}
                className="p-5 rounded-3xl bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#324036] shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-sm text-[#2c332d] dark:text-white truncate">
                      {row.member.name}
                    </h4>
                    <p className="text-[11px] font-semibold text-[#0f766e] dark:text-emerald-300 truncate">
                      {row.member.category}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase flex-shrink-0 ${
                      row.isCheckedInNow
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-200 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {row.isCheckedInNow ? 'Checked In' : 'Off Shift'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15]">
                    <p className="text-[10px] font-bold text-[#8a8a8a] uppercase">On Time</p>
                    <p className="text-base font-black text-emerald-600 dark:text-emerald-300">
                      {row.presentCount}
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15]">
                    <p className="text-[10px] font-bold text-[#8a8a8a] uppercase">Late</p>
                    <p className="text-base font-black text-amber-600 dark:text-amber-300">
                      {row.lateCount}
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15]">
                    <p className="text-[10px] font-bold text-[#8a8a8a] uppercase">Worked</p>
                    <p className="text-xs font-black text-[#2c332d] dark:text-white pt-1">
                      {formatMinutes(row.totalMinutes)}
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-[#8a8a8a]">Punctuality Score</span>
                    <span className="text-[#0f766e] dark:text-emerald-300">
                      {row.punctualityPct}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#ede8e0] dark:bg-[#2a362c] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0f766e] to-emerald-400 transition-all"
                      style={{ width: `${row.punctualityPct}%` }}
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
