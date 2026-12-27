import React, { useState, useEffect, lazy, Suspense } from 'react';
import { 
  Sparkles, Car, Compass, Shirt, QrCode, Wallet, Plus, 
  CheckCircle2, ChevronRight, Download, Star, Utensils, User, 
  Settings, CreditCard, ShieldCheck, FileText, Check, ArrowRight, MessageSquare,
  BedDouble, Clock, Coffee, Wine, Plane, X, Building2, MapPin, CalendarClock,
  Upload, LogIn, LogOut, Copy, Lock, Send, Image as ImageIcon
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { useBackHandler } from '../../hooks/useBackNavigation';
import { LoadingFallback } from '../common/LoadingFallback';
import { isSameHotel } from '../../utils/hotelIsolation';
import { Room, Payment } from '../../types';

const ChatSystem = lazy(() =>
  import('../chat/ChatSystem').then((m) => ({ default: m.ChatSystem }))
);
const RoomGalleryView = lazy(() =>
  import('../gallery/RoomGalleryView').then((m) => ({ default: m.RoomGalleryView }))
);
const GuestPaymentSection = lazy(() =>
  import('./GuestPaymentSection').then((m) => ({ default: m.GuestPaymentSection }))
);
const GuestProfileSection = lazy(() =>
  import('./GuestProfileSection').then((m) => ({ default: m.GuestProfileSection }))
);
const HotelSelectionModal = lazy(() =>
  import('./HotelSelectionModal').then((m) => ({ default: m.HotelSelectionModal }))
);
const GuestBookingRequestModal = lazy(() =>
  import('./GuestBookingRequestModal').then((m) => ({ default: m.GuestBookingRequestModal }))
);
const TransactionReceiptModal = lazy(() =>
  import('../common/TransactionReceiptModal').then((m) => ({ default: m.TransactionReceiptModal }))
);
const HotelSchedulesManager = lazy(() =>
  import('../common/HotelSchedulesManager').then((m) => ({ default: m.HotelSchedulesManager }))
);

interface GuestDashboardProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const GuestDashboard: React.FC<GuestDashboardProps> = ({ activeTab, setActiveTab }) => {
  const { 
    currentUser, setCurrentUser, rooms, branches, selectedBranch, setSelectedBranch,
    bookings, payments, invoices, roomServices, 
    cancelBooking, addOrder, triggerExport, setShowQRScanner,
    pendingServiceFilter, setPendingServiceFilter,
    submitPaymentEvidenceToChat, guestCheckInBooking, guestCheckOutBooking, formatCurrency
  } = useApp();
  const { showToast } = useToast();
  const { language } = useLanguage();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [roomServiceCategoryFilter, setRoomServiceCategoryFilter] = useState<'All' | 'Dining' | 'Restaurant' | 'Laundry'>('All');
  const [spaServiceCategoryFilter, setSpaServiceCategoryFilter] = useState<'All' | 'Spa' | 'Airport' | 'Tour'>('All');

  useEffect(() => {
    if (!pendingServiceFilter) return;
    if (pendingServiceFilter === 'Dining' || pendingServiceFilter === 'Restaurant' || pendingServiceFilter === 'Laundry' || pendingServiceFilter === 'All') {
      setRoomServiceCategoryFilter(pendingServiceFilter);
      setPendingServiceFilter(null);
    } else if (pendingServiceFilter === 'Spa' || pendingServiceFilter === 'Airport' || pendingServiceFilter === 'Tour') {
      setSpaServiceCategoryFilter(pendingServiceFilter);
      setPendingServiceFilter(null);
    }
  }, [pendingServiceFilter, setPendingServiceFilter]);
  const [bookingRoomModal, setBookingRoomModal] = useState<Room | null>(null);
  const [orderSuccessMsg, setOrderSuccessMsg] = useState<string | null>(null);
  const [activeReceiptForModal, setActiveReceiptForModal] = useState<Payment | null>(null);

  // Payment Evidence via Chat state (per booking)
  const [evidenceBookingId, setEvidenceBookingId] = useState<string | null>(null);
  const [evidenceRef, setEvidenceRef] = useState<string>('');
  const [evidenceNote, setEvidenceNote] = useState<string>('');
  const [evidencePreview, setEvidencePreview] = useState<string | null>(null);
  const [evidenceFileName, setEvidenceFileName] = useState<string>('payment-receipt.png');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  // Registered Hotel picker state for guest activities
  const [hotelModalOpen, setHotelModalOpen] = useState(false);
  const [pendingHotelAction, setPendingHotelAction] = useState<{
    label: string;
    run: (hotelName: string) => void;
  } | null>(null);

  const activeHotels = branches.filter(b => b.status === 'active');
  const hasChosenHotel = activeHotels.some(b => b.name === selectedBranch);
  const chosenHotelObj = activeHotels.find(b => b.name === selectedBranch) || null;

  const roomCountsByHotel = activeHotels.reduce<Record<string, number>>((acc, hotel) => {
    acc[hotel.name] = rooms.filter(room => isSameHotel(room.branch, hotel.name)).length;
    return acc;
  }, {});

  const applySelectedHotel = (hotelName: string) => {
    setSelectedBranch(hotelName);
    setCurrentUser(prev => ({ ...prev, branch: hotelName }));
  };

  /**
   * Ensures a guest user selects a registered hotel from the dropdown before
   * performing any booking, dining, spa, payment, or hotel activity.
   */
  const requireHotel = (activityLabel: string, action: (hotelName: string) => void) => {
    if (hasChosenHotel) {
      action(selectedBranch);
      return;
    }
    setPendingHotelAction({ label: activityLabel, run: action });
    setHotelModalOpen(true);
  };

  const handleHotelConfirmed = (hotelName: string) => {
    applySelectedHotel(hotelName);
    setHotelModalOpen(false);
    showToast(
      language === 'ha'
        ? `An zaɓi otal: ${hotelName}`
        : `Hotel selected: ${hotelName}`,
      'success'
    );
    const pending = pendingHotelAction;
    setPendingHotelAction(null);
    if (pending) {
      pending.run(hotelName);
    }
  };

  const openRoomBooking = (room: Room) => {
    // Always bind to the room's owning hotel directly (works straight from the Global Gallery)
    if (room.branch && activeHotels.some(h => h.name === room.branch)) {
      applySelectedHotel(room.branch);
      setBookingRoomModal(room);
      return;
    }
    requireHotel(language === 'ha' ? 'Booking na Ɗaki' : 'Room Booking', (hotelName) => {
      setBookingRoomModal({ ...room, branch: hotelName });
    });
  };

  const handleEvidenceFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file (JPG, PNG, or WebP) of your receipt.', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('Receipt image must be 2 MB or smaller.', 'error');
      return;
    }
    setEvidenceFileName(file.name);
    const reader = new FileReader();
    reader.onload = ev => {
      if (typeof ev.target?.result === 'string') {
        setEvidencePreview(ev.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSendEvidenceSubmit = (e: React.FormEvent, bookingId: string) => {
    e.preventDefault();
    if (!evidencePreview) {
      showToast('Please upload your payment receipt image first.', 'error');
      return;
    }
    const ok = submitPaymentEvidenceToChat(bookingId, {
      receiptImageUrl: evidencePreview,
      fileName: evidenceFileName,
      reference: evidenceRef,
      note: evidenceNote
    });
    if (ok) {
      showToast('Payment receipt sent to Reception via Chat! Awaiting verification.', 'success');
      setEvidenceBookingId(null);
      setEvidencePreview(null);
      setEvidenceRef('');
      setEvidenceNote('');
      setOrderSuccessMsg('Payment evidence sent via Chat to Reception. Check-In unlocks once Reception confirms your payment.');
      setTimeout(() => setOrderSuccessMsg(null), 5000);
    }
  };

  const handleQuickOrder = (title: string, category: 'Restaurant' | 'Laundry' | 'Spa' | 'Airport Pickup' | 'Tour Guide' | 'Room Service', price: number) => {
    requireHotel(`${category} Request`, (hotelName) => {
      addOrder({
        guestId: currentUser.id,
        guestName: currentUser.name,
        roomNumber: currentUser.roomNumber || '101',
        branch: hotelName,
        serviceType: category,
        items: [{ title, count: 1, price }],
        totalAmount: price
      });
      setOrderSuccessMsg(
        language === 'ha'
          ? `An tura buƙatar "${title}" kai tsaye zuwa Reception na ${hotelName}!`
          : `Request for "${title}" sent directly to ${hotelName} Reception Desk!`
      );
      setTimeout(() => setOrderSuccessMsg(null), 4500);
    });
  };

  const hotelScopedRooms = hasChosenHotel
    ? rooms.filter(r => isSameHotel(r.branch, selectedBranch))
    : [];
  const filteredRooms = hotelScopedRooms.filter(r => selectedCategory === 'All' || r.category === selectedCategory);

  // Filter for Room Services (Dining, Restaurant, Laundry) strictly scoped to chosen hotel
  const filteredRoomServices = hasChosenHotel
    ? roomServices.filter(item => {
        if (!isSameHotel(item.branch, selectedBranch)) return false;
        const isRoomServiceRelated = ['Food', 'Beverage', 'Restaurant', 'Laundry', 'Room Service'].includes(item.category);
        if (!isRoomServiceRelated) return false;
        if (roomServiceCategoryFilter === 'All') return true;
        if (roomServiceCategoryFilter === 'Dining') return item.category === 'Food' || item.category === 'Beverage' || item.category === 'Room Service';
        if (roomServiceCategoryFilter === 'Restaurant') return item.category === 'Restaurant';
        if (roomServiceCategoryFilter === 'Laundry') return item.category === 'Laundry';
        return true;
      })
    : [];

  // Filter for Spa & Services (Spa, Airport Pickup, Tour Guide) strictly scoped to chosen hotel
  const filteredSpaServices = hasChosenHotel
    ? roomServices.filter(item => {
        if (!isSameHotel(item.branch, selectedBranch)) return false;
        const isSpaServicesRelated = ['Spa', 'Airport Pickup', 'Transport', 'Tour Guide', 'Tour'].includes(item.category);
        if (!isSpaServicesRelated) return false;
        if (spaServiceCategoryFilter === 'All') return true;
        if (spaServiceCategoryFilter === 'Spa') return item.category === 'Spa';
        if (spaServiceCategoryFilter === 'Airport') return item.category === 'Airport Pickup' || item.category === 'Transport';
        if (spaServiceCategoryFilter === 'Tour') return item.category === 'Tour Guide' || item.category === 'Tour';
        return true;
      })
    : [];

  const renderHotelRequiredGate = (sectionLabel: string) => (
    <div className="p-8 sm:p-10 rounded-3xl bg-white dark:bg-[#212922] border border-amber-300/70 dark:border-amber-700/60 shadow-md text-center space-y-4 max-w-2xl mx-auto">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 flex items-center justify-center">
        <Building2 className="w-7 h-7" />
      </div>
      <div className="space-y-1.5">
        <h3 className="text-lg sm:text-xl font-black text-[#2c332d] dark:text-[#f8f5f0]">
          {language === 'ha' ? 'Zaɓi Otal Mai Rajista Tukuna' : 'Select a Registered Hotel First'}
        </h3>
        <p className="text-xs sm:text-sm text-[#6b726c] dark:text-[#a19b8f] max-w-md mx-auto leading-relaxed">
          {language === 'ha'
            ? `Kowane otal yana da nasa ɗakuna, kayayyaki, da jadawalin ayyuka daban. Zaɓi otal domin ganin ${sectionLabel} — za ka iya canza otal kowane lokaci.`
            : `Each hotel stores its own isolated rooms, items, and schedules. Pick a hotel below to view ${sectionLabel} — you can switch hotels anytime.`}
        </p>
      </div>
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 max-w-md mx-auto pt-1">
        <select
          aria-label="Choose registered hotel"
          value=""
          onChange={e => {
            if (e.target.value) {
              applySelectedHotel(e.target.value);
              showToast(
                language === 'ha' ? `An zaɓi otal: ${e.target.value}` : `Hotel selected: ${e.target.value}`,
                'success'
              );
            }
          }}
          className="flex-1 px-4 py-3 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#d4cec3] dark:border-[#344637] text-xs font-bold text-[#1f2922] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803d] cursor-pointer"
        >
          <option value="">
            {language === 'ha' ? '-- Zaɓi sunan otal --' : '-- Choose registered hotel --'}
          </option>
          {activeHotels.map(h => (
            <option key={h.id} value={h.name}>
              {h.name} ({h.city})
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setHotelModalOpen(true)}
          className="px-5 py-3 rounded-xl bg-[#2c5530] hover:bg-[#234326] text-white text-xs font-bold cursor-pointer whitespace-nowrap shadow-sm"
        >
          {language === 'ha' ? 'Duba Jerin Otal' : 'Browse Hotels'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {orderSuccessMsg && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-600 text-white font-bold text-xs shadow-lg flex flex-wrap items-center justify-between gap-2.5">
          <span className="flex items-center gap-2 min-w-0 flex-1">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <span className="break-words">{orderSuccessMsg}</span>
          </span>
          <button 
            onClick={() => setActiveTab('support_chat')}
            className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-xs text-white font-semibold transition cursor-pointer flex-shrink-0 whitespace-nowrap"
          >
            Chat with Reception
          </button>
        </div>
      )}

      {/* Registered Hotel Selector Bar (No registration required to browse) */}
      <div className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm ${
        hasChosenHotel
          ? 'bg-[#f0fdf4] dark:bg-[#13291b] border-[#86efac]/70 dark:border-[#166534]'
          : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/60'
      }`}>
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <div className={`p-2 rounded-xl flex-shrink-0 ${
            hasChosenHotel ? 'bg-[#15803d] text-white' : 'bg-amber-500 text-[#1a1400]'
          }`}>
            <Building2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#2c5530] dark:text-[#86efac]">
              {hasChosenHotel
                ? (language === 'ha' ? 'Otal ɗin da Aka Zaɓa' : 'Destination Hotel Selected')
                : (language === 'ha' ? 'Babu Rajista — Zaɓi Otal Don Fara Aiki' : 'No Registration Needed — Pick a Hotel to Book')}
            </p>
            <p className="text-xs font-bold text-[#1f2922] dark:text-white truncate">
              {chosenHotelObj
                ? `${chosenHotelObj.name} · ${chosenHotelObj.city}`
                : (language === 'ha'
                    ? 'Za a tambaye ku sunan otal kafin booking ko oda'
                    : 'Choose a registered hotel to route bookings & services')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto flex-shrink-0">
          <select
            aria-label="Select registered hotel"
            value={hasChosenHotel ? selectedBranch : ''}
            onChange={e => {
              const val = e.target.value;
              if (val) {
                applySelectedHotel(val);
                showToast(
                  language === 'ha' ? `An zaɓi otal: ${val}` : `Hotel selected: ${val}`,
                  'success'
                );
              } else {
                setSelectedBranch('All Branches');
                setCurrentUser(prev => ({ ...prev, branch: '' }));
              }
            }}
            className="flex-1 sm:w-64 px-3 py-2 rounded-xl bg-white dark:bg-[#18211a] border border-[#d4cec3] dark:border-[#344637] text-xs font-bold text-[#1f2922] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803d] cursor-pointer"
          >
            <option value="">
              {language === 'ha' ? '-- Zaɓi otal mai rajista --' : '-- Choose registered hotel --'}
            </option>
            {activeHotels.map(h => (
              <option key={h.id} value={h.name}>
                {h.name} ({h.city})
              </option>
            ))}
          </select>
        </div>
      </div>

      <Suspense fallback={<LoadingFallback label="Loading section..." />}>
        {/* ROOM GALLERY TAB */}
        {activeTab === 'room_gallery' && (
          <RoomGalleryView
            onBookRoom={openRoomBooking}
            onRequestGuestBooking={openRoomBooking}
            onRequestSelectHotel={() => setHotelModalOpen(true)}
          />
        )}

        {/* HOTEL SCHEDULES & ITEMS TAB */}
        {activeTab === 'schedules' && (
          <HotelSchedulesManager
            mode="guest"
            onRequestSelectHotel={() => setHotelModalOpen(true)}
          />
        )}
      </Suspense>

      {/* HOME TAB */}
      {activeTab === 'home' && (
        <div className="space-y-6">
          {/* Welcome Banner & Wallet Card */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" style={{ perspective: '1200px' }}>
            {/* Active Stay Card */}
            <div className="lg:col-span-2 min-w-0 p-5 sm:p-8 rounded-3xl bg-[#222b24] text-white shadow-xl relative overflow-hidden flex flex-col justify-between border border-[#334236] card-3d card-3d-forest">
              <div className="absolute top-0 right-0 w-64 h-64 bg-[#2c5530]/20 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
                  <span className="px-3 py-1 rounded-full bg-[#2c5530]/60 border border-[#3e7544] text-[11px] sm:text-xs font-bold text-[#b7e3bd] glow-badge flex items-center gap-1.5 max-w-full">
                    <Sparkles className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="truncate">Active Stay • Suite {currentUser.roomNumber || '101'}</span>
                  </span>
                  <button 
                    onClick={() => setShowQRScanner(true)}
                    className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-[#ede8e0] backdrop-blur-md transition cursor-pointer btn-3d glow-badge flex-shrink-0"
                    title="View Mobile Room Key QR"
                  >
                    <QrCode className="w-5 h-5" />
                  </button>
                </div>
                <h2 className="text-xl sm:text-3xl font-bold text-[#f8f5f0] break-words">Welcome, {currentUser.name}!</h2>
                <p className="text-xs sm:text-sm text-[#a19b8f] mt-1 break-words">
                  {chosenHotelObj
                    ? `${chosenHotelObj.name} · ${chosenHotelObj.city}`
                    : (language === 'ha' ? 'Zaɓi otal mai rajista don booking da ayyuka' : 'Select a registered hotel for bookings & services')
                  } • VIP {currentUser.loyaltyTier || 'Diamond Club'}
                </p>
              </div>

              <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mt-6 pt-4 border-t border-[#334236] text-xs">
                <div className="min-w-0">
                  <span className="text-[#8a8a8a] block text-[10px] uppercase font-bold">Check In</span>
                  <span className="font-bold text-[#f8f5f0] truncate block">Jul 20, 2026</span>
                </div>
                <div className="min-w-0">
                  <span className="text-[#8a8a8a] block text-[10px] uppercase font-bold">Check Out</span>
                  <span className="font-bold text-[#f8f5f0] truncate block">Jul 25, 2026</span>
                </div>
                <div className="col-span-2 sm:col-span-1 min-w-0">
                  <span className="text-[#8a8a8a] block text-[10px] uppercase font-bold">Front Desk</span>
                  <span className="font-bold text-[#b7e3bd] inline-flex items-center gap-1.5 glow-badge">
                    <span className="w-2 h-2 rounded-full bg-[#2c5530] dark:bg-[#b7e3bd] animate-pulse flex-shrink-0" />
                    <span className="truncate">Reception Connected</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Wallet & Quick Balance Card */}
            <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md card-3d card-3d-clay flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#8a8a8a] dark:text-[#a19b8f] uppercase tracking-wider">M2 Guest Wallet</span>
                  <div className="p-2 rounded-xl bg-[#fdf2ed] dark:bg-[#432b21] text-[#c97c5d] dark:text-[#f2ae94] glow-badge-clay">
                    <Wallet className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-3xl font-bold text-[#2c332d] dark:text-[#f8f5f0]">
                  ${currentUser.walletBalance?.toFixed(2) || '2450.00'}
                </div>
                <p className="text-xs text-[#8a8a8a] mt-1">Instant payments & zero-delay authorization</p>
              </div>

              <div className="flex gap-2 mt-4">
                <button 
                  onClick={() => setActiveTab('payments')}
                  className="flex-1 py-2.5 rounded-xl bg-[#5a6a5d] hover:bg-[#4a554c] text-white font-bold text-xs flex items-center justify-center gap-1 transition cursor-pointer btn-3d glow-sage-btn shadow-md"
                >
                  <Plus className="w-4 h-4" /> Top Up & Pay
                </button>
                <button 
                  onClick={() => setActiveTab('profile')}
                  className="py-2.5 px-4 rounded-xl bg-[#ede8e0] dark:bg-[#283229] hover:bg-[#e2ddd4] dark:hover:bg-[#303c32] text-[#2c332d] dark:text-[#f8f5f0] font-bold text-xs transition cursor-pointer btn-3d"
                >
                  VIP Profile
                </button>
              </div>
            </div>
          </div>

          {/* Quick Hotel Services Row */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-bold text-[#2c332d] dark:text-[#f8f5f0]">Guest Services & Quick Inquiries</h3>
              <button 
                onClick={() => setActiveTab('support_chat')}
                className="text-xs font-bold text-[#5a6a5d] dark:text-[#cad8ce] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap flex-shrink-0"
              >
                <MessageSquare className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Live Reception Chat</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3" style={{ perspective: '1000px' }}>
              {[
                { id: 'room_gallery', label: '360° Gallery', icon: Compass, color: 'bg-[#5a6a5d] text-[#ede8e0]' },
                { id: 'schedules', label: 'Schedules & Items', icon: CalendarClock, color: 'bg-[#0f766e] text-white' },
                { id: 'room_service', label: 'Room Services', icon: Utensils, color: 'bg-[#c97c5d] text-white' },
                { id: 'spa_services', label: 'Spa & Services', icon: Sparkles, color: 'bg-[#2c5530] text-[#b7e3bd]' },
                { id: 'payments', label: 'Pay & Invoices', icon: CreditCard, color: 'bg-[#3b5360] text-white' },
                { id: 'book_room', label: 'Book Suites', icon: BedDouble, color: 'bg-[#5a6a5d] text-[#ede8e0]' },
                { id: 'support_chat', label: 'Desk Chat', icon: MessageSquare, color: 'bg-[#2c5530] text-[#b7e3bd]' }
              ].map(act => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.id}
                    onClick={() => (act.id === 'room_gallery' ? setActiveTab('room_gallery') : requireHotel(act.label, () => setActiveTab(act.id)))}
                    className="p-4 rounded-2xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-sm hover:shadow-lg transition text-center group cursor-pointer card-3d"
                  >
                    <div className={`w-10 h-10 mx-auto rounded-xl ${act.color} flex items-center justify-center mb-2 shadow-md group-hover:scale-110 transition duration-300`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-[#2c332d] dark:text-[#f8f5f0] block">{act.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Featured Luxury Suites Showcase */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#2c332d] dark:text-[#f8f5f0]">
                {hasChosenHotel ? `Suites at ${selectedBranch}` : 'Featured Hotel Suites'}
              </h3>
              <button onClick={() => setActiveTab('room_gallery')} className="text-xs font-bold text-[#5a6a5d] dark:text-[#cad8ce] hover:underline flex items-center gap-1 cursor-pointer">
                View 360° Gallery <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {!hasChosenHotel ? (
              renderHotelRequiredGate(language === 'ha' ? 'hotuna da ɗakunan otal' : 'hotel rooms & gallery')
            ) : hotelScopedRooms.length === 0 ? (
              <div className="p-8 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] text-center space-y-2">
                <BedDouble className="w-10 h-10 mx-auto text-[#8a8a8a]" />
                <p className="text-sm font-bold text-[#2c332d] dark:text-[#f8f5f0]">
                  {language === 'ha' ? `Babu ɗakunan da aka ɗora a ${selectedBranch} tukuna.` : `No rooms uploaded for ${selectedBranch} yet.`}
                </p>
                <button
                  type="button"
                  onClick={() => setHotelModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-[#2c5530] text-white text-xs font-bold cursor-pointer"
                >
                  {language === 'ha' ? 'Canza Wani Otal' : 'Switch to Another Hotel'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6" style={{ perspective: '1200px' }}>
                {hotelScopedRooms.slice(0, 3).map(room => (
                  <div key={room.id} className="rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md hover:shadow-2xl overflow-hidden flex flex-col justify-between card-3d">
                    <div>
                      <div className="relative h-44 overflow-hidden group">
                        <img src={room.images[0]} alt={room.type} className="w-full h-full object-cover group-hover:scale-108 transition duration-500" />
                        <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md text-white font-bold text-xs shadow-md">
                          ${room.pricePerNight} <span className="text-[10px] font-normal text-[#e2ddd4]">/ night</span>
                        </span>
                      </div>
                      <div className="p-4">
                        <div className="flex items-center gap-1 text-[#d89758] text-xs font-bold mb-1">
                          <Star className="w-3.5 h-3.5 fill-[#d89758]" />
                          <span>{room.rating} Rating</span>
                          <span className="text-[#8a8a8a] font-normal">• {room.category}</span>
                        </div>
                        <h4 className="font-bold text-sm text-[#2c332d] dark:text-[#f8f5f0]">{room.type}</h4>
                        <p className="text-xs text-[#8a8a8a] mt-1 line-clamp-2">{room.description}</p>
                      </div>
                    </div>
                    <div className="p-4 pt-0">
                      <button
                        onClick={() => openRoomBooking(room)}
                        className="w-full py-2.5 rounded-xl bg-[#5a6a5d] hover:bg-[#4a554c] text-white font-bold text-xs transition duration-200 cursor-pointer btn-3d glow-sage-btn shadow-md"
                      >
                        Reserve Suite
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* BOOK ROOM / AVAILABLE ROOMS TAB */}
      {(activeTab === 'book_room' || activeTab === 'available_rooms') && (
        !hasChosenHotel ? renderHotelRequiredGate(language === 'ha' ? 'ɗakunan da za a yi booking' : 'available rooms') : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md card-3d">
            <div>
              <h2 className="text-xl font-bold text-[#2c332d] dark:text-[#f8f5f0]">Explore & Reserve Available Rooms</h2>
              <p className="text-xs text-[#8a8a8a] mt-0.5">Filter by category to reserve your luxury stay with instant confirmation.</p>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
              {['All', 'Standard Room', 'Deluxe Room', 'Executive Suite', 'Presidential Suite'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer btn-3d ${
                    selectedCategory === cat 
                      ? 'bg-[#5a6a5d] text-white shadow-md glow-sage-btn' 
                      : 'bg-[#f8f5f0] dark:bg-[#181f19] text-[#2c332d] dark:text-[#f8f5f0] border border-[#e2ddd4] dark:border-[#313d33]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRooms.map(room => (
              <div key={room.id} className="rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md overflow-hidden flex flex-col justify-between card-3d">
                <div>
                  <div className="relative h-48 overflow-hidden">
                    <img src={room.images[0]} alt={room.type} className="w-full h-full object-cover hover:scale-105 transition duration-500" />
                    <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-black/70 backdrop-blur-md text-white font-bold text-xs">
                      ${room.pricePerNight} <span className="text-[10px] text-[#ede8e0]">/ night</span>
                    </span>
                    <span className={`absolute bottom-3 left-3 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase ${
                      room.status === 'available' ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
                    }`}>
                      {room.status}
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-2 text-xs text-[#8a8a8a] mb-1">
                      <span className="font-bold text-[#d89758] flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-[#d89758]" /> {room.rating}
                      </span>
                      <span>•</span>
                      <span>Room {room.number} (Floor {room.floor})</span>
                    </div>
                    <h3 className="font-bold text-base text-[#2c332d] dark:text-[#f8f5f0]">{room.type}</h3>
                    <p className="text-xs text-[#8a8a8a] mt-1 line-clamp-2">{room.description}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {room.amenities.map(a => (
                        <span key={a} className="px-2 py-0.5 rounded-md bg-[#f8f5f0] dark:bg-[#181f19] text-[10px] text-[#2c332d] dark:text-[#cad8ce] border border-[#e2ddd4] dark:border-[#313d33]">
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="p-5 pt-0">
                  <button
                    onClick={() => openRoomBooking(room)}
                    disabled={room.status !== 'available'}
                    className={`w-full py-3 rounded-xl font-bold text-xs text-white transition cursor-pointer btn-3d ${
                      room.status === 'available' 
                        ? 'bg-[#5a6a5d] hover:bg-[#4a554c] shadow-md glow-sage-btn' 
                        : 'bg-slate-400 cursor-not-allowed opacity-60'
                    }`}
                  >
                    {room.status === 'available' ? 'Reserve & Confirm Live' : 'Currently Occupied'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
        )
      )}

      {/* MY RESERVATIONS TAB */}
      {activeTab === 'my_reservations' && (
        <div className="space-y-6">
          <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md flex flex-wrap items-center justify-between gap-3 card-3d">
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-[#2c332d] dark:text-[#f8f5f0]">My Reservations &amp; Stays</h2>
              <p className="text-xs text-[#8a8a8a]">
                Submit request → Receive payment details → Send receipt via Chat → Check In after confirmation → Check Out when done.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab('room_gallery')}
                className="px-3.5 py-2 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Global Gallery</span>
              </button>
              <button
                onClick={() => triggerExport('Guest Reservations List', 'PDF', { bookings })}
                className="px-3.5 py-2 rounded-xl bg-[#ede8e0] dark:bg-[#283229] hover:bg-[#e2ddd4] text-[#2c332d] dark:text-[#f8f5f0] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Export</span>
              </button>
            </div>
          </div>

          {bookings.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] text-center space-y-3">
              <BedDouble className="w-10 h-10 mx-auto text-[#8a8a8a]" />
              <p className="text-sm font-bold text-[#2c332d] dark:text-[#f8f5f0]">No reservations yet</p>
              <p className="text-xs text-[#8a8a8a]">Browse the Global Gallery to explore rooms across all registered hotels and submit a booking request.</p>
              <button
                onClick={() => setActiveTab('room_gallery')}
                className="px-5 py-2.5 rounded-xl bg-[#15803d] text-white text-xs font-bold cursor-pointer"
              >
                Browse Global Gallery
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map(bk => {
                const isPendingReview = bk.status === 'pending_acceptance' || bk.status === 'pending';
                const isAwaitingPayment = bk.status === 'accepted_awaiting_payment';
                const isPaid = bk.paymentStatus === 'paid';
                const isReserved = bk.status === 'confirmed';
                const isCheckedIn = bk.status === 'checked_in';
                const isCheckedOut = bk.status === 'checked_out';
                const canCheckIn = isPaid && isReserved;
                const hasEvidence = Boolean(bk.paymentEvidence?.receiptImageUrl);

                const statusLabel = isPendingReview
                  ? 'Pending Reception Review'
                  : isAwaitingPayment
                  ? 'Accepted — Payment Details Sent'
                  : isReserved && isPaid
                  ? 'Payment Confirmed — Room Reserved'
                  : isCheckedIn
                  ? 'Checked In'
                  : isCheckedOut
                  ? 'Checked Out'
                  : bk.status;

                return (
                  <div key={bk.id} className="p-4 sm:p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md space-y-4">
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-xs text-[#5a6a5d] dark:text-[#cad8ce]">{bk.id}</span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            isPendingReview
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : isAwaitingPayment
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                              : isCheckedIn
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : isReserved && isPaid
                              ? 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300'
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}>
                            {statusLabel}
                          </span>
                        </div>
                        <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0] break-words">
                          {bk.roomType} (Room #{bk.roomNumber})
                        </h3>
                        <p className="text-xs text-[#15803d] dark:text-[#86efac] font-bold flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5" /> {bk.branch}
                        </p>
                        <p className="text-xs text-[#8a8a8a]">
                          Check-in: {bk.checkIn}{bk.arrivalTime ? ` (${bk.arrivalTime})` : ''} • Check-out: {bk.checkOut}
                        </p>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full md:w-auto justify-between md:justify-end">
                        <div className="text-left sm:text-right">
                          <span className="text-[10px] text-[#8a8a8a] block uppercase font-bold">
                            {isPaid ? 'TOTAL PAID' : 'AMOUNT DUE'}
                          </span>
                          <span className="text-lg font-black text-[#15803d] dark:text-[#86efac] font-mono">
                            {formatCurrency(bk.paymentDetails?.amount || bk.totalAmount)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {/* CHECK-IN: ONLY unlocked after payment is confirmed & room reserved */}
                          {canCheckIn && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = guestCheckInBooking(bk.id);
                                if (res.ok) showToast(`Checked in to Room #${bk.roomNumber}! Enjoy your stay.`, 'success');
                                else showToast(res.error || 'Unable to check in.', 'error');
                              }}
                              className="px-4 py-2.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
                            >
                              <LogIn className="w-3.5 h-3.5" /> Check In
                            </button>
                          )}

                          {/* CHECK-OUT: available once checked in */}
                          {isCheckedIn && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = guestCheckOutBooking(bk.id);
                                if (res.ok) showToast(`Checked out from Room #${bk.roomNumber}. Thank you for staying with us!`, 'success');
                                else showToast(res.error || 'Unable to check out.', 'error');
                              }}
                              className="px-4 py-2.5 rounded-xl bg-[#c97c5d] hover:bg-[#b56b4d] text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
                            >
                              <LogOut className="w-3.5 h-3.5" /> Check Out
                            </button>
                          )}

                          {!isPaid && !isCheckedOut && (
                            <span className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Check-In locked until paid
                            </span>
                          )}

                          {(isReserved || isCheckedIn) && (
                            <button
                              onClick={() => setShowQRScanner(true)}
                              className="px-3 py-2.5 rounded-xl bg-[#5a6a5d] hover:bg-[#4a554c] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              <span>Mobile Key</span>
                            </button>
                          )}

                          <button
                            onClick={() => {
                              if (bk.branch) applySelectedHotel(bk.branch);
                              setActiveTab('support_chat');
                            }}
                            className="px-3 py-2.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 font-bold text-xs flex items-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" /> Chat
                          </button>

                          {payments.find(p => p.bookingId === bk.id) && (
                            <button
                              onClick={() => {
                                const p = payments.find(pay => pay.bookingId === bk.id);
                                if (p) setActiveReceiptForModal(p);
                              }}
                              className="px-3 py-2.5 rounded-xl bg-[#ede8e0] dark:bg-[#283229] text-[#2c332d] dark:text-[#ede8e0] font-bold text-xs flex items-center gap-1 cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Receipt</span>
                            </button>
                          )}

                          {(isPendingReview || isAwaitingPayment || (isReserved && !isCheckedIn)) && (
                            confirmCancelId === bk.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    cancelBooking(bk.id);
                                    setConfirmCancelId(null);
                                    showToast(`Booking ${bk.id} cancelled.`, 'info');
                                  }}
                                  className="px-2.5 py-2 rounded-xl bg-red-600 text-white font-bold text-[11px] cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(null)}
                                  className="px-2 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-[11px] font-bold cursor-pointer"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setConfirmCancelId(bk.id)}
                                className="px-3 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 font-bold text-xs cursor-pointer border border-red-500/20"
                              >
                                Cancel
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Reception Payment Details Card + Receipt Evidence Upload via Chat */}
                    {(isAwaitingPayment || bk.paymentDetails) && !isPaid && (
                      <div className="p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-extrabold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                            <CreditCard className="w-4 h-4" /> Payment Details from {bk.branch} Reception
                          </span>
                          {hasEvidence && (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 text-[10px] font-extrabold">
                              ✓ Receipt Sent via Chat — Awaiting Confirmation
                            </span>
                          )}
                        </div>

                        {bk.paymentDetails && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-3 rounded-xl bg-white dark:bg-[#141a15] border border-blue-200/70 dark:border-blue-800/70">
                            <div><span className="text-[10px] text-[#8a8a8a] uppercase block">Bank</span><strong>{bk.paymentDetails.bankName}</strong></div>
                            <div>
                              <span className="text-[10px] text-[#8a8a8a] uppercase block">Account Number</span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(bk.paymentDetails!.accountNumber);
                                  showToast('Account number copied!', 'success');
                                }}
                                className="font-mono font-extrabold text-blue-700 dark:text-blue-300 inline-flex items-center gap-1 cursor-pointer"
                              >
                                {bk.paymentDetails.accountNumber} <Copy className="w-3 h-3" />
                              </button>
                            </div>
                            <div><span className="text-[10px] text-[#8a8a8a] uppercase block">Account Name</span><strong>{bk.paymentDetails.accountName}</strong></div>
                            <div><span className="text-[10px] text-[#8a8a8a] uppercase block">Amount</span><strong className="text-[#15803d] dark:text-[#86efac]">{formatCurrency(bk.paymentDetails.amount)}</strong></div>
                          </div>
                        )}
                        {bk.paymentDetails?.referenceNote && (
                          <p className="text-[11px] text-blue-800 dark:text-blue-200">Note: {bk.paymentDetails.referenceNote}</p>
                        )}

                        {evidenceBookingId === bk.id ? (
                          <form onSubmit={e => handleSendEvidenceSubmit(e, bk.id)} className="p-3.5 rounded-xl bg-white dark:bg-[#141a15] border border-blue-300 dark:border-blue-700 space-y-3">
                            <div className="flex items-center justify-between">
                              <strong className="text-blue-900 dark:text-blue-200">Upload Evidence of Payment (Receipt to Reception Chat)</strong>
                              <button type="button" onClick={() => { setEvidenceBookingId(null); setEvidencePreview(null); }} className="text-slate-400 cursor-pointer"><X className="w-4 h-4" /></button>
                            </div>
                            <label className="flex flex-col items-center justify-center gap-1.5 p-4 border-2 border-dashed border-blue-300 dark:border-blue-700 rounded-xl cursor-pointer hover:bg-blue-50/50 dark:hover:bg-blue-950/30">
                              {evidencePreview ? (
                                <img src={evidencePreview} alt="Receipt preview" className="max-h-40 rounded-lg object-contain" />
                              ) : (
                                <>
                                  <ImageIcon className="w-6 h-6 text-blue-600" />
                                  <span className="font-bold text-blue-700 dark:text-blue-300">Click to select receipt screenshot / photo</span>
                                  <span className="text-[10px] text-[#8a8a8a]">JPG, PNG, or WebP (max 2 MB)</span>
                                </>
                              )}
                              <input type="file" accept="image/*" onChange={handleEvidenceFileChange} className="hidden" />
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <input
                                type="text"
                                value={evidenceRef}
                                onChange={e => setEvidenceRef(e.target.value)}
                                placeholder="Transfer reference (optional)"
                                className="px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1e2620] border border-[#dcd6cb] dark:border-[#344637]"
                              />
                              <input
                                type="text"
                                value={evidenceNote}
                                onChange={e => setEvidenceNote(e.target.value)}
                                placeholder="Short note to Reception (optional)"
                                className="px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1e2620] border border-[#dcd6cb] dark:border-[#344637]"
                              />
                            </div>
                            <button
                              type="submit"
                              className="w-full py-2.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white font-extrabold text-xs cursor-pointer flex items-center justify-center gap-2 shadow-md"
                            >
                              <Send className="w-3.5 h-3.5" /> Send Receipt via Chat to Reception
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEvidenceBookingId(bk.id);
                              setEvidencePreview(null);
                              setEvidenceRef('');
                              setEvidenceNote('');
                            }}
                            className="px-4 py-2 rounded-xl bg-[#1d4ed8] hover:bg-blue-800 text-white font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>{hasEvidence ? 'Re-send Payment Receipt via Chat' : 'Send Payment Receipt via Chat'}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ROOM SERVICES TAB (INCLUDES IN-ROOM DINING, RESTAURANT, & LAUNDRY) */}
      {(activeTab === 'room_service' || activeTab === 'restaurant' || activeTab === 'laundry') && (
        !hasChosenHotel ? renderHotelRequiredGate(language === 'ha' ? 'abinci da room services' : 'dining & room services') : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md card-3d">
            <div>
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-[#c97c5d]/20 text-[#c97c5d] dark:text-[#f2ae94]">
                  <Utensils className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#2c332d] dark:text-[#f8f5f0]">Room Services & Dining</h2>
                  <p className="text-xs text-[#8a8a8a]">In-room dining, fine restaurant specialties, and express laundry service dispatched directly to your room.</p>
                </div>
              </div>
            </div>
            
            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
              {[
                { id: 'All', label: 'All Room Services' },
                { id: 'Dining', label: 'In-Room Dining' },
                { id: 'Restaurant', label: 'Restaurant & Bar' },
                { id: 'Laundry', label: 'Laundry & Pressing' }
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setRoomServiceCategoryFilter(f.id as any)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer btn-3d ${
                    roomServiceCategoryFilter === f.id
                      ? 'bg-[#c97c5d] text-white shadow-md glow-badge-clay'
                      : 'bg-[#f8f5f0] dark:bg-[#181f19] text-[#2c332d] dark:text-[#f8f5f0] border border-[#e2ddd4] dark:border-[#313d33]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRoomServices.map(srv => (
              <div key={srv.id} className="p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md flex flex-col justify-between card-3d">
                <div>
                  <div className="relative h-44 rounded-2xl overflow-hidden mb-4">
                    <img src={srv.image} alt={srv.title} className="w-full h-full object-cover hover:scale-105 transition duration-500" />
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-white font-bold text-xs">
                      ${srv.price}
                    </span>
                    <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-lg bg-[#c97c5d] text-white text-[10px] font-bold uppercase tracking-wider">
                      {srv.category}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs text-[#8a8a8a] mb-1">
                    <span className="flex items-center gap-1 font-bold text-[#d89758]">
                      <Star className="w-3.5 h-3.5 fill-[#d89758]" /> {srv.rating}
                    </span>
                    <span className="flex items-center gap-1 text-[11px]">
                      <Clock className="w-3.5 h-3.5" /> {srv.prepTime}
                    </span>
                  </div>

                  <h3 className="font-bold text-base text-[#2c332d] dark:text-[#f8f5f0] mt-1">{srv.title}</h3>
                  <p className="text-xs text-[#8a8a8a] mt-1 leading-relaxed">{srv.description}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#e2ddd4] dark:border-[#313d33] flex items-center justify-between">
                  <span className="text-lg font-black text-[#2c5530] dark:text-[#b7e3bd] font-mono">${srv.price}</span>
                  <button
                    onClick={() => handleQuickOrder(srv.title, srv.category as any, srv.price)}
                    className="px-4 py-2.5 rounded-xl bg-[#c97c5d] hover:bg-[#b56e51] text-white font-bold text-xs shadow-md transition cursor-pointer btn-3d glow-badge-clay"
                  >
                    Order to Room
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
        )
      )}

      {/* SPA & SERVICES TAB (INCLUDES SPA, AIRPORT PICKER, & TOUR GUIDE) */}
      {(activeTab === 'spa_services' || activeTab === 'spa' || activeTab === 'airport_pickup' || activeTab === 'tour_guide') && (
        !hasChosenHotel ? renderHotelRequiredGate(language === 'ha' ? 'spa da ayyukan otal' : 'spa & hotel experiences') : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md card-3d">
            <div>
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-[#2c5530]/20 text-[#2c5530] dark:text-[#b7e3bd]">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#2c332d] dark:text-[#f8f5f0]">Spa, Airport Pickup & Tour Experiences</h2>
                  <p className="text-xs text-[#8a8a8a]">Book wellness therapies, luxury airport chauffeurs, and private curated local excursions.</p>
                </div>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
              {[
                { id: 'All', label: 'All Experiences' },
                { id: 'Spa', label: 'Spa & Wellness' },
                { id: 'Airport', label: 'Airport Pickup / Chauffeur' },
                { id: 'Tour', label: 'Tour Guide & Excursions' }
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setSpaServiceCategoryFilter(f.id as any)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer btn-3d ${
                    spaServiceCategoryFilter === f.id
                      ? 'bg-[#2c5530] text-white shadow-md glow-forest-btn'
                      : 'bg-[#f8f5f0] dark:bg-[#181f19] text-[#2c332d] dark:text-[#f8f5f0] border border-[#e2ddd4] dark:border-[#313d33]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSpaServices.map(srv => (
              <div key={srv.id} className="p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md flex flex-col justify-between card-3d">
                <div>
                  <div className="relative h-44 rounded-2xl overflow-hidden mb-4">
                    <img src={srv.image} alt={srv.title} className="w-full h-full object-cover hover:scale-105 transition duration-500" />
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-white font-bold text-xs">
                      ${srv.price}
                    </span>
                    <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-lg bg-[#2c5530] text-white text-[10px] font-bold uppercase tracking-wider">
                      {srv.category}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#8a8a8a] mb-1">
                    <span className="flex items-center gap-1 font-bold text-[#d89758]">
                      <Star className="w-3.5 h-3.5 fill-[#d89758]" /> {srv.rating}
                    </span>
                    <span className="flex items-center gap-1 text-[11px]">
                      <Clock className="w-3.5 h-3.5" /> {srv.prepTime}
                    </span>
                  </div>

                  <h3 className="font-bold text-base text-[#2c332d] dark:text-[#f8f5f0] mt-1">{srv.title}</h3>
                  <p className="text-xs text-[#8a8a8a] mt-1 leading-relaxed">{srv.description}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#e2ddd4] dark:border-[#313d33] flex items-center justify-between">
                  <span className="text-lg font-black text-[#2c5530] dark:text-[#b7e3bd] font-mono">${srv.price}</span>
                  <button
                    onClick={() => handleQuickOrder(srv.title, srv.category as any, srv.price)}
                    className="px-4 py-2.5 rounded-xl bg-[#2c5530] hover:bg-[#234426] text-white font-bold text-xs shadow-md transition cursor-pointer btn-3d glow-forest-btn"
                  >
                    Reserve Experience
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
        )
      )}

      <Suspense fallback={<LoadingFallback label="Loading section..." />}>
        {/* PAYMENTS & INVOICES & RECEIPTS TAB */}
        {(activeTab === 'payments' || activeTab === 'invoices') && (
          !hasChosenHotel
            ? renderHotelRequiredGate(language === 'ha' ? 'biyan kuɗi da rasit' : 'payments & invoices')
            : <GuestPaymentSection initialSubTab={activeTab === 'invoices' ? 'invoices' : 'gateways'} />
        )}

        {/* SUPPORT & CHAT TAB (CONNECTED ONLY TO RECEPTION) */}
        {activeTab === 'support_chat' && (
          !hasChosenHotel
            ? renderHotelRequiredGate(language === 'ha' ? 'sakon reception' : 'hotel reception chat')
            : <ChatSystem />
        )}

        {/* PROFILE TAB (GOOD CUSTOMER CLUB / FULL CREDENTIALS) */}
        {activeTab === 'profile' && <GuestProfileSection />}
      </Suspense>

      {/* SETTINGS TAB */}
      {activeTab === 'settings' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md max-w-xl mx-auto space-y-4 card-3d">
          <h2 className="text-lg font-bold text-[#2c332d] dark:text-[#f8f5f0] flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#5a6a5d]" />
            Guest Preferences & Direct Terminal Sync
          </h2>
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] flex items-center justify-between border border-[#e2ddd4] dark:border-[#313d33]">
              <div>
                <span className="font-bold block text-[#2c332d] dark:text-[#f8f5f0]">Do Not Disturb Mode</span>
                <span className="text-[10px] text-[#8a8a8a]">Signals front desk not to ring room phone</span>
              </div>
              <input type="checkbox" className="toggle cursor-pointer" defaultChecked={false} />
            </div>

            <div className="p-3.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] flex items-center justify-between border border-[#e2ddd4] dark:border-[#313d33]">
              <div>
                <span className="font-bold block text-[#2c332d] dark:text-[#f8f5f0]">Push Notifications & Room Status</span>
                <span className="text-[10px] text-[#8a8a8a]">Receive alerts when room is cleaned or orders ready</span>
              </div>
              <input type="checkbox" className="toggle cursor-pointer" defaultChecked={true} />
            </div>

            <div className="p-3.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] flex items-center justify-between border border-[#e2ddd4] dark:border-[#313d33]">
              <div>
                <span className="font-bold block text-[#2c332d] dark:text-[#f8f5f0]">Auto-Debit to M2 Hotel Wallet</span>
                <span className="text-[10px] text-[#8a8a8a]">Smooth checkout for dining and services</span>
              </div>
              <input type="checkbox" className="toggle cursor-pointer" defaultChecked={true} />
            </div>
          </div>
        </div>
      )}

      <Suspense fallback={null}>
        {/* GUEST 8-FIELD BOOKING REQUEST MODAL */}
        {bookingRoomModal && (
          <GuestBookingRequestModal
            room={bookingRoomModal}
            onClose={() => setBookingRoomModal(null)}
            onSubmitted={(bookingId, owningHotel) => {
              setOrderSuccessMsg(`Booking Request ${bookingId} sent to ${owningHotel} Reception!`);
              setTimeout(() => setOrderSuccessMsg(null), 5000);
              setActiveTab('my_reservations');
            }}
          />
        )}

        {/* Active Receipt Modal */}
        {activeReceiptForModal && (
          <TransactionReceiptModal
            payment={activeReceiptForModal}
            onClose={() => setActiveReceiptForModal(null)}
          />
        )}

        {/* Mandatory Registered Hotel Picker Modal for Guests */}
        {hotelModalOpen && (
          <HotelSelectionModal
            isOpen={hotelModalOpen}
            onClose={() => {
              setHotelModalOpen(false);
              setPendingHotelAction(null);
            }}
            branches={branches}
            roomCounts={roomCountsByHotel}
            currentSelection={hasChosenHotel ? selectedBranch : ''}
            activityLabel={pendingHotelAction?.label}
            onConfirm={handleHotelConfirmed}
          />
        )}
      </Suspense>
    </div>
  );
};
