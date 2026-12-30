import React, { useMemo, useState, useRef } from 'react';
import {
  CalendarClock,
  Plus,
  Trash2,
  MapPin,
  Clock,
  Building2,
  Database,
  Lock,
  Utensils,
  Sparkles,
  Upload,
  CheckCircle2,
  X,
  Image as ImageIcon,
  Calendar,
  ArrowRight,
  Pencil
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  HotelActivitySchedule,
  HotelScheduleCategory,
  HotelScheduleStatus,
  RoomServiceItem
} from '../../types';
import { getHotelId, isSameHotel } from '../../utils/hotelIsolation';

interface HotelSchedulesManagerProps {
  mode?: 'staff' | 'guest' | 'admin';
  onRequestSelectHotel?: () => void;
}

const SCHEDULE_CATEGORIES: HotelScheduleCategory[] = [
  'Event',
  'Check-In',
  'Dining',
  'Spa',
  'Housekeeping',
  'Tour',
  'Maintenance',
  'Meeting'
];

const SERVICE_CATEGORIES: RoomServiceItem['category'][] = [
  'Restaurant',
  'Room Service',
  'Food',
  'Beverage',
  'Laundry',
  'Spa',
  'Airport Pickup',
  'Transport',
  'Tour Guide'
];

const STATUS_BADGE: Record<HotelScheduleStatus, string> = {
  scheduled: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  active: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  completed: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
  cancelled: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
};

export const HotelSchedulesManager: React.FC<HotelSchedulesManagerProps> = ({
  mode,
  onRequestSelectHotel
}) => {
  const {
    activePortal,
    branches,
    activeBranches,
    selectedBranch,
    setSelectedBranch,
    lockedHotelBranch,
    schedules,
    roomServices,
    addHotelSchedule,
    updateHotelSchedule,
    deleteHotelSchedule,
    addRoomServiceItem,
    updateRoomServiceItem,
    deleteRoomServiceItem,
    formatCurrency
  } = useApp();
  const { language } = useLanguage();
  const { showToast } = useToast();

  const effectiveMode =
    mode ||
    (activePortal === 'user'
      ? 'guest'
      : activePortal === 'super_admin'
      ? 'admin'
      : 'staff');

  const isGuest = effectiveMode === 'guest';
  const isStaffLocked = effectiveMode === 'staff';
  const isAdmin = effectiveMode === 'admin';
  const canUploadAndManageServices =
    !isGuest && !isAdmin && (activePortal === 'manager' || activePortal === 'reception');

  // Super Admin can inspect one hotel or All Branches; Staff is strictly locked to 1 hotel; Guest must choose 1 hotel
  const activeHotelName = isStaffLocked
    ? lockedHotelBranch
    : isGuest
    ? (activeBranches.some(b => b.name === selectedBranch) ? selectedBranch : '')
    : (selectedBranch || 'All Branches');

  const activeHotelId = activeHotelName && activeHotelName !== 'All Branches'
    ? getHotelId(activeHotelName, branches)
    : '';

  const [activeSubTab, setActiveSubTab] = useState<'schedules' | 'items'>('schedules');
  const [showAddScheduleModal, setShowAddScheduleModal] = useState(false);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const itemFileInputRef = useRef<HTMLInputElement>(null);

  const [scheduleForm, setScheduleForm] = useState<{
    title: string;
    category: HotelScheduleCategory;
    date: string;
    startTime: string;
    endTime: string;
    location: string;
    description: string;
    status: HotelScheduleStatus;
    branch: string;
  }>({
    title: '',
    category: 'Event',
    date: new Date().toISOString().slice(0, 10),
    startTime: '10:00',
    endTime: '12:00',
    location: '',
    description: '',
    status: 'scheduled',
    branch: activeHotelName && activeHotelName !== 'All Branches' ? activeHotelName : (activeBranches[0]?.name || '')
  });

  const [itemForm, setItemForm] = useState<{
    title: string;
    category: RoomServiceItem['category'];
    price: number;
    prepTime: string;
    description: string;
    image: string;
    branch: string;
  }>({
    title: '',
    category: 'Restaurant',
    price: 25000,
    prepTime: '25 min',
    description: '',
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
    branch: activeHotelName && activeHotelName !== 'All Branches' ? activeHotelName : (activeBranches[0]?.name || '')
  });

  const scopedSchedules = useMemo<HotelActivitySchedule[]>(() => {
    if (isGuest && !activeHotelName) return [];
    if (isAdmin && activeHotelName === 'All Branches') return schedules;
    return schedules.filter(sc => isSameHotel(sc.branch, activeHotelName));
  }, [schedules, activeHotelName, isGuest, isAdmin]);

  const scopedItems = useMemo<RoomServiceItem[]>(() => {
    if (isGuest && !activeHotelName) return [];
    if (isAdmin && activeHotelName === 'All Branches') return roomServices;
    return roomServices.filter(item => isSameHotel(item.branch, activeHotelName));
  }, [roomServices, activeHotelName, isGuest, isAdmin]);

  const handleOpenAddSchedule = () => {
    setScheduleForm(prev => ({
      ...prev,
      branch: activeHotelName && activeHotelName !== 'All Branches' ? activeHotelName : (activeBranches[0]?.name || '')
    }));
    setShowAddScheduleModal(true);
  };

  const handleOpenAddItem = () => {
    setEditingItemId(null);
    setItemForm({
      title: '',
      category: 'Restaurant',
      price: 25000,
      prepTime: '25 min',
      description: '',
      image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
      branch: lockedHotelBranch || (activeHotelName && activeHotelName !== 'All Branches' ? activeHotelName : (activeBranches[0]?.name || ''))
    });
    setShowAddItemModal(true);
  };

  const handleOpenEditItem = (item: RoomServiceItem) => {
    if (!canUploadAndManageServices || !isSameHotel(item.branch, lockedHotelBranch)) return;
    setEditingItemId(item.id);
    setItemForm({
      title: item.title,
      category: item.category,
      price: item.price,
      prepTime: item.prepTime || '25 min',
      description: item.description || '',
      image: item.image || '',
      branch: item.branch
    });
    setShowAddItemModal(true);
  };

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canUploadAndManageServices) {
      showToast(
        language === 'ha'
          ? 'Manager da Reception kaɗai ne za su iya ɗora jadawali.'
          : 'Only Manager and Reception can upload schedules for their hotel.',
        'error'
      );
      return;
    }
    const targetBranch = lockedHotelBranch;
    if (!targetBranch || targetBranch === 'All Branches') {
      showToast(language === 'ha' ? 'Zaɓi otal da farko.' : 'Select a registered hotel first.', 'error');
      return;
    }
    addHotelSchedule({
      branch: targetBranch,
      title: scheduleForm.title.trim(),
      category: scheduleForm.category,
      date: scheduleForm.date,
      startTime: scheduleForm.startTime,
      endTime: scheduleForm.endTime,
      location: scheduleForm.location.trim() || 'Main Hotel Wing',
      description: scheduleForm.description.trim(),
      status: scheduleForm.status
    });
    showToast(
      language === 'ha'
        ? `An adana jadawali a database na ${targetBranch}`
        : `Schedule saved inside ${targetBranch} database`,
      'success'
    );
    setScheduleForm(prev => ({ ...prev, title: '', location: '', description: '' }));
    setShowAddScheduleModal(false);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canUploadAndManageServices) {
      showToast(
        language === 'ha'
          ? 'Manager da Reception kaɗai ne za su iya ɗora ko gyara ayyukan otal.'
          : 'Only Manager and Reception can upload or edit services for their hotel.',
        'error'
      );
      return;
    }
    const targetBranch = lockedHotelBranch;
    if (!targetBranch || targetBranch === 'All Branches') {
      showToast(language === 'ha' ? 'Zaɓi otal da farko.' : 'Select a registered hotel first.', 'error');
      return;
    }
    const safePrice = Math.max(0, Number(itemForm.price) || 0);
    const cleanTitle = itemForm.title.trim();
    const cleanImage =
      itemForm.image.trim() ||
      'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80';

    if (editingItemId) {
      updateRoomServiceItem(editingItemId, {
        title: cleanTitle,
        category: itemForm.category,
        price: safePrice,
        prepTime: itemForm.prepTime.trim() || '25 min',
        description: itemForm.description.trim() || `Exclusive service offered by ${targetBranch}.`,
        image: cleanImage
      });
      showToast(
        language === 'ha'
          ? `An sabunta "${cleanTitle}" da farashi a ${targetBranch}`
          : `Updated "${cleanTitle}" and price in ${targetBranch}`,
        'success'
      );
    } else {
      addRoomServiceItem({
        branch: targetBranch,
        title: cleanTitle,
        category: itemForm.category,
        price: safePrice,
        prepTime: itemForm.prepTime.trim() || '25 min',
        description: itemForm.description.trim() || `Exclusive service offered by ${targetBranch}.`,
        image: cleanImage
      });
      showToast(
        language === 'ha'
          ? `An ɗora kaya a database na ${targetBranch}`
          : `Item uploaded to ${targetBranch} database`,
        'success'
      );
    }
    setEditingItemId(null);
    setItemForm(prev => ({ ...prev, title: '', description: '', price: 25000 }));
    setShowAddItemModal(false);
  };

  const handleItemImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = ev => {
      if (ev.target?.result) {
        setItemForm(prev => ({ ...prev, image: ev.target!.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  // Guest hasn't chosen a registered hotel yet
  if (isGuest && !activeHotelName) {
    return (
      <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-[#1e261f] border border-amber-300/70 dark:border-amber-700/60 shadow-lg text-center space-y-5 max-w-2xl mx-auto">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <Building2 className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-black text-[#1f2922] dark:text-[#f8f5f0]">
            {language === 'ha'
              ? 'Zaɓi Otal Mai Rajista Kafin Duba Jadawali da Kaya'
              : 'Choose a Registered Hotel First'}
          </h2>
          <p className="text-xs sm:text-sm text-[#6f746f] dark:text-[#a8b3aa] leading-relaxed">
            {language === 'ha'
              ? 'Kowane otal yana da nasa database daban. Zaɓi otal ɗin da kake so don ganin jadawalin ayyukansu da kayansu — kuma zaka iya canza otal kowane lokaci.'
              : 'Each registered hotel has its own isolated records. Select a hotel to view its activity schedule and items — you can switch hotels anytime.'}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
          <select
            aria-label="Choose hotel for schedules"
            value=""
            onChange={e => {
              if (e.target.value) setSelectedBranch(e.target.value);
            }}
            className="w-full px-4 py-3 rounded-2xl bg-[#f8f5f0] dark:bg-[#131a15] border-2 border-[#d4cec3] dark:border-[#344637] text-xs font-bold text-[#1f2922] dark:text-white cursor-pointer"
          >
            <option value="">
              {language === 'ha' ? '-- Zaɓi otal mai rajista --' : '-- Choose registered hotel --'}
            </option>
            {activeBranches.map(b => (
              <option key={b.id} value={b.name}>
                {b.name} ({b.city})
              </option>
            ))}
          </select>
          {onRequestSelectHotel && (
            <button
              type="button"
              onClick={onRequestSelectHotel}
              className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-extrabold whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>{language === 'ha' ? 'Buɗe Zaɓi' : 'Pick Hotel'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-5 sm:p-7 rounded-3xl bg-[#1b231d] text-white shadow-xl border border-[#2d3a30] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2c5530]/80 border border-[#3e7544] text-[#b7e3bd] text-[10px] font-extrabold uppercase tracking-wider">
              <Database className="w-3.5 h-3.5" />
              <span>
                {activeHotelId
                  ? `Isolated Hotel DB: ${activeHotelId}`
                  : 'Global Multi-Hotel View'}
              </span>
            </span>
            {isStaffLocked && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold">
                <Lock className="w-3 h-3" />
                <span>{activeHotelName}</span>
              </span>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#f8f5f0]">
            {isGuest
              ? (language === 'ha' ? `Jadawali & Kayan ${activeHotelName}` : `${activeHotelName} — Schedules & Items`)
              : (language === 'ha' ? 'Jadawalin Ayyuka & Kayan Otal' : 'Hotel Activity Schedules & Uploaded Items')}
          </h2>
          <p className="text-xs text-[#a8b3aa] max-w-2xl leading-relaxed">
            {isGuest
              ? (language === 'ha'
                  ? 'Kana ganin bayanan wannan otal ɗin ne kawai. Zaka iya canza otal daga sama don duba wani.'
                  : 'Showing records strictly from this selected hotel. Use the hotel dropdown above anytime to compare another hotel.')
              : isStaffLocked
              ? (language === 'ha'
                  ? 'Dukkan kaya, ɗakuna, da jadawali da kuka ɗora suna ajiye a rumbun bayanai na otal ɗinku kaɗai. Wani otal ba zai ga naku ba.'
                  : 'All rooms, items, and schedules uploaded here are isolated strictly to your hotel database. No other hotel can see them.')
              : 'Inspect or manage isolated items and activity schedules across registered hotels.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          {isAdmin && (
            <select
              aria-label="Filter hotel database"
              value={selectedBranch}
              onChange={e => setSelectedBranch(e.target.value)}
              className="px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/20 text-xs font-bold text-white cursor-pointer"
            >
              <option value="All Branches" className="text-slate-900">All Registered Hotels</option>
              {branches.map(b => (
                <option key={b.id} value={b.name} className="text-slate-900">
                  {b.name}
                </option>
              ))}
            </select>
          )}
          {canUploadAndManageServices && (
            <>
              <button
                type="button"
                onClick={handleOpenAddSchedule}
                className="px-4 py-2.5 rounded-2xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer transition whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{language === 'ha' ? 'Ƙara Jadawali' : 'Add Schedule'}</span>
              </button>
              <button
                type="button"
                onClick={handleOpenAddItem}
                className="px-4 py-2.5 rounded-2xl bg-[#c97c5d] hover:bg-[#b56b4d] text-white font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer transition whitespace-nowrap"
              >
                <Upload className="w-4 h-4" />
                <span>{language === 'ha' ? 'Ɗora Kaya' : 'Upload Item'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveSubTab('schedules')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition cursor-pointer ${
            activeSubTab === 'schedules'
              ? 'bg-[#2c5530] text-white shadow-md'
              : 'bg-white dark:bg-[#212922] text-[#2c332d] dark:text-[#ede8e0] border border-[#e2ddd4] dark:border-[#354337]'
          }`}
        >
          <CalendarClock className="w-4 h-4" />
          <span>{language === 'ha' ? 'Jadawalin Ayyuka' : 'Activity Schedules'} ({scopedSchedules.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('items')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition cursor-pointer ${
            activeSubTab === 'items'
              ? 'bg-[#c97c5d] text-white shadow-md'
              : 'bg-white dark:bg-[#212922] text-[#2c332d] dark:text-[#ede8e0] border border-[#e2ddd4] dark:border-[#354337]'
          }`}
        >
          <Utensils className="w-4 h-4" />
          <span>{language === 'ha' ? 'Kayan Otal & Ayyuka' : 'Hotel Items & Services'} ({scopedItems.length})</span>
        </button>
      </div>

      {/* ACTIVITY SCHEDULES LIST */}
      {activeSubTab === 'schedules' && (
        scopedSchedules.length === 0 ? (
          <div className="p-10 text-center rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] space-y-2">
            <Calendar className="w-10 h-10 mx-auto text-[#8a8a8a]" />
            <h3 className="font-bold text-sm text-[#2c332d] dark:text-[#f8f5f0]">
              {language === 'ha' ? 'Babu jadawali a wannan otal tukuna' : 'No activity schedules uploaded for this hotel yet'}
            </h3>
            <p className="text-xs text-[#8a8a8a]">
              {isGuest
                ? (language === 'ha' ? 'Zaka iya canza zuwa wani otal don duba nasu jadawalin.' : 'Try switching to another registered hotel to view its schedules.')
                : isAdmin
                ? (language === 'ha' ? 'Manager da Reception kaɗai ne za su iya ɗora jadawali zuwa database ɗin otal ɗin su.' : 'Read-only view. Only each hotel’s Manager and Reception can upload schedules.')
                : (language === 'ha' ? 'Danna "Ƙara Jadawali" don fara loda jadawalin otal ɗinku.' : 'Click "Add Schedule" to upload your hotel’s upcoming activities.')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {scopedSchedules.map(sc => (
              <div
                key={sc.id}
                className="p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[#2c5530]/12 text-[#2c5530] dark:text-[#b7e3bd] text-[10px] font-extrabold uppercase tracking-wider">
                      {sc.category}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${STATUS_BADGE[sc.status]}`}>
                      {sc.status}
                    </span>
                  </div>
                  <h3 className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0] leading-snug">
                    {sc.title}
                  </h3>
                  <p className="text-xs text-[#6f746f] dark:text-[#a8b3aa] leading-relaxed">
                    {sc.description || 'Scheduled hotel activity.'}
                  </p>
                  <div className="space-y-1 pt-2 border-t border-[#ede8e0] dark:border-[#2e3b31] text-[11px] text-[#4d564f] dark:text-[#cad8ce]">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#2c5530] dark:text-[#b7e3bd] flex-shrink-0" />
                      <span className="font-bold">{sc.date}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#2c5530] dark:text-[#b7e3bd] flex-shrink-0" />
                      <span>{sc.startTime} — {sc.endTime}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#c97c5d] flex-shrink-0" />
                      <span className="truncate">{sc.location}</span>
                    </p>
                    {isAdmin && activeHotelName === 'All Branches' && (
                      <p className="flex items-center gap-1.5 text-[10px] font-bold text-[#2c5530] dark:text-[#86efac]">
                        <Building2 className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{sc.branch}</span>
                      </p>
                    )}
                  </div>
                </div>

                {canUploadAndManageServices && (
                  <div className="pt-2 border-t border-[#ede8e0] dark:border-[#2e3b31] flex items-center justify-between gap-2">
                    <select
                      aria-label={`Update status for ${sc.title}`}
                      value={sc.status}
                      onChange={e => updateHotelSchedule(sc.id, { status: e.target.value as HotelScheduleStatus })}
                      className="px-2.5 py-1.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] text-[11px] font-bold cursor-pointer"
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="active">Active</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => deleteHotelSchedule(sc.id)}
                      className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 cursor-pointer transition"
                      title="Delete schedule"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      )}

      {/* HOTEL ITEMS & SERVICES LIST */}
      {activeSubTab === 'items' && (
        scopedItems.length === 0 ? (
          <div className="p-10 text-center rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] space-y-2">
            <Sparkles className="w-10 h-10 mx-auto text-[#8a8a8a]" />
            <h3 className="font-bold text-sm text-[#2c332d] dark:text-[#f8f5f0]">
              {language === 'ha' ? 'Babu kayan da aka ɗora a wannan otal tukuna' : 'No items uploaded for this hotel yet'}
            </h3>
            <p className="text-xs text-[#8a8a8a]">
              {isGuest
                ? (language === 'ha' ? 'Canza otal don ganin kayan wasu otal masu rajista.' : 'Switch hotels to browse items from other registered hotels.')
                : isAdmin
                ? (language === 'ha' ? 'Manager da Reception kaɗai ne za su iya ɗora sabbin ayyuka da hotuna ga server ɗin otal ɗin su.' : 'Read-only view. Only each hotel’s Manager and Reception can upload new services and photos.')
                : (language === 'ha' ? 'Danna "Ɗora Kaya" don saka abinci, spa, wanki, da sauran kayan otal ɗinku.' : 'Click "Upload Item" to add dining, spa, laundry, or transport offerings.')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {scopedItems.map(item => (
              <div
                key={item.id}
                className="rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] overflow-hidden shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 bg-black overflow-hidden">
                    <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#c97c5d] text-white text-[10px] font-bold uppercase tracking-wider">
                      {item.category}
                    </span>
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/70 text-white text-xs font-extrabold">
                      {formatCurrency(item.price)}
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <h3 className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0]">{item.title}</h3>
                    <p className="text-xs text-[#6f746f] dark:text-[#a8b3aa] line-clamp-2">{item.description}</p>
                    <div className="flex items-center justify-between pt-2 text-[11px] text-[#8a8a8a]">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {item.prepTime || 'On request'}
                      </span>
                      {isAdmin && activeHotelName === 'All Branches' && (
                        <span className="truncate font-bold text-[#2c5530] dark:text-[#86efac] max-w-[140px]">
                          {item.branch}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {canUploadAndManageServices && (
                  <div className="px-4 pb-4 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEditItem(item)}
                      className="px-3 py-1.5 rounded-xl bg-[#2c5530]/12 hover:bg-[#2c5530]/20 text-[#2c5530] dark:text-[#b7e3bd] text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                    >
                      <Pencil className="w-3.5 h-3.5" /> {language === 'ha' ? 'Gyara Suna/Farashi' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteRoomServiceItem(item.id)}
                      className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      )}

      {/* ADD SCHEDULE MODAL */}
      {showAddScheduleModal && canUploadAndManageServices && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={e => {
            if (e.target === e.currentTarget) setShowAddScheduleModal(false);
          }}
        >
          <form
            onSubmit={handleSaveSchedule}
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-white dark:bg-[#1b231d] border border-[#e2ddd4] dark:border-[#334436] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#ede8e0] dark:border-[#2e3b31] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#1f2922] dark:text-white">
                  {language === 'ha' ? 'Ƙara Jadawalin Ayyuka' : 'Add Hotel Activity Schedule'}
                </h3>
                <p className="text-[11px] text-[#6f746f] dark:text-[#a8b3aa]">
                  Target DB: {lockedHotelBranch}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddScheduleModal(false)}
                className="p-1.5 rounded-xl hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Activity Title *</label>
              <input
                type="text"
                required
                value={scheduleForm.title}
                onChange={e => setScheduleForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="e.g. Friday Poolside Live Music & Buffet"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#131a15] border border-[#e2ddd4] dark:border-[#354337] text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Category</label>
                <select
                  value={scheduleForm.category}
                  onChange={e => setScheduleForm(prev => ({ ...prev, category: e.target.value as HotelScheduleCategory }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#131a15] border border-[#e2ddd4] dark:border-[#354337] text-xs font-bold"
                >
                  {SCHEDULE_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={scheduleForm.date}
                  onChange={e => setScheduleForm(prev => ({ ...prev, date: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#131a15] border border-[#e2ddd4] dark:border-[#354337] text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Start Time *</label>
                <input
                  type="time"
                  required
                  value={scheduleForm.startTime}
                  onChange={e => setScheduleForm(prev => ({ ...prev, startTime: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#131a15] border border-[#e2ddd4] dark:border-[#354337] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">End Time *</label>
                <input
                  type="time"
                  required
                  value={scheduleForm.endTime}
                  onChange={e => setScheduleForm(prev => ({ ...prev, endTime: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#131a15] border border-[#e2ddd4] dark:border-[#354337] text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Location / Venue</label>
              <input
                type="text"
                value={scheduleForm.location}
                onChange={e => setScheduleForm(prev => ({ ...prev, location: e.target.value }))}
                placeholder="e.g. Grand Banquet Hall / Terrace"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#131a15] border border-[#e2ddd4] dark:border-[#354337] text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Description</label>
              <textarea
                rows={3}
                value={scheduleForm.description}
                onChange={e => setScheduleForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Activity details for guests and staff..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#131a15] border border-[#e2ddd4] dark:border-[#354337] text-xs"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-3 rounded-2xl bg-[#2c5530] hover:bg-[#234326] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{language === 'ha' ? 'Adana Jadawali' : 'Save Schedule'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddScheduleModal(false)}
                className="px-5 py-3 rounded-2xl bg-[#ede8e0] dark:bg-[#283229] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* UPLOAD / EDIT HOTEL ITEM MODAL */}
      {showAddItemModal && canUploadAndManageServices && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={e => {
            if (e.target === e.currentTarget) {
              setEditingItemId(null);
              setShowAddItemModal(false);
            }
          }}
        >
          <form
            onSubmit={handleSaveItem}
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-white dark:bg-[#1b231d] border border-[#e2ddd4] dark:border-[#334436] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#ede8e0] dark:border-[#2e3b31] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#1f2922] dark:text-white">
                  {editingItemId
                    ? (language === 'ha' ? 'Gyara Sunan Aiki & Farashi' : 'Rename Service & Set Price')
                    : (language === 'ha' ? 'Ɗora Kayan Otal ko Aiki' : 'Upload Hotel Item or Service')}
                </h3>
                <p className="text-[11px] text-[#6f746f] dark:text-[#a8b3aa]">
                  Target DB: {lockedHotelBranch}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingItemId(null);
                  setShowAddItemModal(false);
                }}
                className="p-1.5 rounded-xl hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Item / Service Name *</label>
              <input
                type="text"
                required
                value={itemForm.title}
                onChange={e => setItemForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="e.g. Special Jollof & Grilled Fish / Full Body Massage"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#131a15] border border-[#e2ddd4] dark:border-[#354337] text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Category</label>
                <select
                  value={itemForm.category}
                  onChange={e => setItemForm(prev => ({ ...prev, category: e.target.value as RoomServiceItem['category'] }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#131a15] border border-[#e2ddd4] dark:border-[#354337] text-xs font-bold"
                >
                  {SERVICE_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Price (NGN ₦) *</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={itemForm.price}
                  onChange={e => setItemForm(prev => ({ ...prev, price: Number(e.target.value) }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#131a15] border border-[#e2ddd4] dark:border-[#354337] text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Prep / Delivery Time</label>
              <input
                type="text"
                value={itemForm.prepTime}
                onChange={e => setItemForm(prev => ({ ...prev, prepTime: e.target.value }))}
                placeholder="e.g. 25 min / 2 Hours"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#131a15] border border-[#e2ddd4] dark:border-[#354337] text-xs"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold">Photo (Upload or URL)</label>
              <div className="flex gap-2">
                <input
                  ref={itemFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleItemImageFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => itemFileInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl bg-[#2c5530] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <ImageIcon className="w-3.5 h-3.5" /> Device Photo
                </button>
                <input
                  type="text"
                  value={itemForm.image}
                  onChange={e => setItemForm(prev => ({ ...prev, image: e.target.value }))}
                  placeholder="https://..."
                  className="flex-1 px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#131a15] border border-[#e2ddd4] dark:border-[#354337] text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Description</label>
              <textarea
                rows={2}
                value={itemForm.description}
                onChange={e => setItemForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe this hotel item or service..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#131a15] border border-[#e2ddd4] dark:border-[#354337] text-xs"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-3 rounded-2xl bg-[#c97c5d] hover:bg-[#b56b4d] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {editingItemId ? <CheckCircle2 className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
                <span>
                  {editingItemId
                    ? (language === 'ha' ? 'Ajiye Canje-canje' : 'Save Changes')
                    : (language === 'ha' ? 'Ɗora zuwa Database na Otal' : 'Upload to Hotel DB')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingItemId(null);
                  setShowAddItemModal(false);
                }}
                className="px-5 py-3 rounded-2xl bg-[#ede8e0] dark:bg-[#283229] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
