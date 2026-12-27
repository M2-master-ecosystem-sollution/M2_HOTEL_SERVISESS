import React, { useState, useEffect } from 'react';
import {
  X, Building2, User, Phone, ShieldCheck, MapPin, Globe,
  Clock, Calendar, BedDouble, CheckCircle2, Send, Info
} from 'lucide-react';
import { Room } from '../../types';
import { useApp } from '../../context/AppContext';
import { useBackHandler } from '../../hooks/useBackNavigation';

interface GuestBookingRequestModalProps {
  room: Room | null;
  onClose: () => void;
  onSubmitted?: (bookingId: string, owningHotel: string) => void;
}

/**
 * 8-field Booking Request Form shown to Guests/Users from the Global Gallery or Room view.
 * - Owning hotel is automatically bound to the room's registered hotel (`room.branch`).
 * - Submits to Reception (`pending_acceptance`); Manager receives notification only (no form details).
 * - Room is reserved ONLY after Reception accepts, sends payment details, verifies the receipt via chat, and confirms payment.
 */
export const GuestBookingRequestModal: React.FC<GuestBookingRequestModalProps> = ({
  room,
  onClose,
  onSubmitted
}) => {
  const {
    currentUser,
    branches,
    setSelectedBranch,
    submitGuestBookingRequest,
    formatCurrency
  } = useApp();

  const activeHotels = (branches || []).filter(b => b.status === 'active');
  const todayStr = new Date().toISOString().split('T')[0];

  const [selectedHotel, setSelectedHotel] = useState<string>('');
  const [guestName, setGuestName] = useState<string>('');
  const [whatsappNumber, setWhatsappNumber] = useState<string>('');
  const [ninNumber, setNinNumber] = useState<string>('');
  const [addressLga, setAddressLga] = useState<string>('');
  const [stateName, setStateName] = useState<string>('');
  const [nationality, setNationality] = useState<string>('Nigerian');
  const [arrivalTime, setArrivalTime] = useState<string>('14:00');
  const [arrivalDate, setArrivalDate] = useState<string>(todayStr);
  const [nights, setNights] = useState<number>(2);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedBookingId, setSubmittedBookingId] = useState<string | null>(null);

  useBackHandler(Boolean(room), onClose, 'guest-booking-request-modal');

  useEffect(() => {
    if (!room) return;
    setSelectedHotel(room.branch || activeHotels[0]?.name || '');
    setGuestName(currentUser?.name && currentUser.name !== 'Guest User' ? currentUser.name : '');
    setWhatsappNumber(currentUser?.phone || '');
    setNinNumber('');
    setAddressLga('');
    setStateName('');
    setNationality('Nigerian');
    setArrivalTime('14:00');
    setArrivalDate(todayStr);
    setNights(2);
    setErrorMsg(null);
    setSubmittedBookingId(null);
  }, [room?.id]);

  if (!room) return null;

  const owningHotel = room.branch || selectedHotel;
  const checkOutDate = (() => {
    const base = new Date(arrivalDate || todayStr);
    if (Number.isNaN(base.getTime())) return todayStr;
    base.setDate(base.getDate() + Math.max(1, nights));
    return base.toISOString().split('T')[0];
  })();
  const totalAmount = room.pricePerNight * Math.max(1, nights);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!owningHotel) {
      setErrorMsg('Please select the hotel that owns this room.');
      return;
    }
    if (!guestName.trim() || !whatsappNumber.trim() || !ninNumber.trim() || !addressLga.trim() || !stateName.trim() || !nationality.trim() || !arrivalTime || !arrivalDate) {
      setErrorMsg('Please complete all required booking form fields.');
      return;
    }
    if (ninNumber.replace(/\D/g, '').length < 10) {
      setErrorMsg('Please enter a valid NIN number.');
      return;
    }

    // Bind guest context to the owning hotel so chat & reservations route cleanly to its Reception
    setSelectedBranch(owningHotel);

    const created = submitGuestBookingRequest({
      guestName,
      guestEmail: currentUser?.email,
      whatsappNumber,
      ninNumber,
      addressLga,
      state: stateName,
      nationality,
      arrivalTime,
      arrivalDate,
      checkOut: checkOutDate,
      nights,
      room,
      branch: owningHotel,
      totalGuests: room.capacity || 2
    });

    setSubmittedBookingId(created.id);
    if (onSubmitted) {
      onSubmitted(created.id, owningHotel);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-white dark:bg-[#1a221c] border border-[#e2ddd4] dark:border-[#334436] shadow-2xl p-5 sm:p-7 space-y-5 my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#ede8e0] dark:border-[#2c3a2f] pb-4">
          <div className="space-y-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#15803d]/12 text-[#15803d] dark:text-[#86efac] text-[10px] font-extrabold uppercase tracking-wider">
              <BedDouble className="w-3.5 h-3.5" />
              <span>Booking Request Form</span>
            </span>
            <h2 className="text-lg sm:text-xl font-black text-[#1f2922] dark:text-[#f8f5f0] leading-tight">
              {room.type} — Room #{room.number}
            </h2>
            <p className="text-xs text-[#6f746f] dark:text-[#a8b3aa] flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-[#15803d]" />
              <span>Hotel: <strong className="text-[#1f2922] dark:text-white">{owningHotel}</strong></span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[#f3f0ea] dark:bg-[#263228] text-[#555] dark:text-[#ccc] hover:bg-red-500/15 hover:text-red-600 transition cursor-pointer"
            aria-label="Close booking form"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submittedBookingId ? (
          <div className="p-6 rounded-2xl bg-[#f0fdf4] dark:bg-[#13291b] border border-emerald-300 dark:border-emerald-700 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#15803d] text-white flex items-center justify-center shadow-md">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-base sm:text-lg font-black text-[#14532d] dark:text-[#bbf7d0]">
              Booking Request Submitted!
            </h3>
            <p className="text-xs text-[#166534] dark:text-[#dcfce7] max-w-md mx-auto leading-relaxed">
              Your booking reference is <strong className="font-mono">{submittedBookingId}</strong>. It has been sent to{' '}
              <strong>{owningHotel}</strong> Reception. Once Reception accepts your request, they will send payment details via Chat.
              Send your payment receipt in Chat so your room can be reserved and Check-In unlocked.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-extrabold cursor-pointer shadow-md"
            >
              Go to My Reservations
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Owning Hotel Confirmation */}
            <div className="p-3.5 rounded-2xl bg-[#f0fdf4] dark:bg-[#13291b] border border-emerald-200 dark:border-emerald-800 space-y-1.5">
              <label className="font-extrabold text-[#166534] dark:text-[#86efac] flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                <span>Selected Hotel (Owner of Room #{room.number})</span>
              </label>
              <select
                value={owningHotel}
                disabled={Boolean(room.branch)}
                onChange={e => setSelectedHotel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#18211a] border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-[#1f2922] dark:text-white disabled:opacity-90"
              >
                {activeHotels.map(h => (
                  <option key={h.id} value={h.name}>
                    {h.name} ({h.city})
                  </option>
                ))}
                {!activeHotels.some(h => h.name === owningHotel) && owningHotel && (
                  <option value={owningHotel}>{owningHotel}</option>
                )}
              </select>
              <p className="text-[11px] text-[#166534]/80 dark:text-[#bbf7d0]/80 flex items-start gap-1">
                <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                <span>This room belongs to <strong>{owningHotel}</strong>. Your booking form goes straight to this hotel&apos;s Reception.</span>
              </p>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 font-bold text-xs">
                {errorMsg}
              </div>
            )}

            {/* 8 Required Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* 1. Full Name */}
              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-[#15803d]" /> Full Name (Suna) *
                </label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={e => setGuestName(e.target.value)}
                  placeholder="e.g. Ibrahim Musa Bello"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#dcd6cb] dark:border-[#344637] text-[#1f2922] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                />
              </div>

              {/* 2. WhatsApp Number */}
              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-[#15803d]" /> WhatsApp Number *
                </label>
                <input
                  type="tel"
                  required
                  value={whatsappNumber}
                  onChange={e => setWhatsappNumber(e.target.value)}
                  placeholder="e.g. +234 803 123 4567"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#dcd6cb] dark:border-[#344637] text-[#1f2922] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                />
              </div>

              {/* 3. NIN No */}
              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#15803d]" /> NIN No *
                </label>
                <input
                  type="text"
                  required
                  maxLength={15}
                  value={ninNumber}
                  onChange={e => setNinNumber(e.target.value)}
                  placeholder="11-digit National ID Number"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#dcd6cb] dark:border-[#344637] text-[#1f2922] dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                />
              </div>

              {/* 4. Address & LGA */}
              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#15803d]" /> Address &amp; LGA *
                </label>
                <input
                  type="text"
                  required
                  value={addressLga}
                  onChange={e => setAddressLga(e.target.value)}
                  placeholder="e.g. 12 Ahmadu Bello Way, Nassarawa LGA"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#dcd6cb] dark:border-[#344637] text-[#1f2922] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                />
              </div>

              {/* 5. State */}
              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#15803d]" /> State *
                </label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={e => setStateName(e.target.value)}
                  placeholder="e.g. Kano State / Lagos State"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#dcd6cb] dark:border-[#344637] text-[#1f2922] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                />
              </div>

              {/* 6. Nationality */}
              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-[#15803d]" /> Nationality *
                </label>
                <input
                  type="text"
                  required
                  value={nationality}
                  onChange={e => setNationality(e.target.value)}
                  placeholder="e.g. Nigerian"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#dcd6cb] dark:border-[#344637] text-[#1f2922] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                />
              </div>

              {/* 7. Time */}
              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#15803d]" /> Arrival Time *
                </label>
                <input
                  type="time"
                  required
                  value={arrivalTime}
                  onChange={e => setArrivalTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#dcd6cb] dark:border-[#344637] text-[#1f2922] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                />
              </div>

              {/* 8. Date */}
              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#15803d]" /> Arrival Date *
                </label>
                <input
                  type="date"
                  required
                  min={todayStr}
                  value={arrivalDate}
                  onChange={e => setArrivalDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#dcd6cb] dark:border-[#344637] text-[#1f2922] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                />
              </div>
            </div>

            {/* Stay Length & Summary */}
            <div className="p-4 rounded-2xl bg-[#f8f5f0] dark:bg-[#222c24] border border-[#e2ddd4] dark:border-[#334436] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <label className="font-bold text-[#2c332d] dark:text-[#ede8e0]">Nights:</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={nights}
                  onChange={e => setNights(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                  className="w-20 px-3 py-1.5 rounded-xl bg-white dark:bg-[#141a15] border border-[#dcd6cb] dark:border-[#344637] font-bold text-center"
                />
                <span className="text-[11px] text-[#6f746f] dark:text-[#a8b3aa]">
                  Check-out: <strong>{checkOutDate}</strong>
                </span>
              </div>
              <div className="text-left sm:text-right">
                <span className="text-[10px] uppercase font-bold text-[#6f746f] dark:text-[#a8b3aa] block">
                  Estimated Total ({formatCurrency(room.pricePerNight)}/night)
                </span>
                <span className="text-lg font-black text-[#15803d] dark:text-[#86efac]">
                  {formatCurrency(totalAmount)}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-[#6f746f] dark:text-[#a8b3aa] leading-relaxed">
              Submitting sends your form strictly to <strong>{owningHotel} Reception</strong> (no payment is charged yet). Reception will review, accept, and send payment details via Chat. Your room is reserved once you send your receipt via Chat and Reception confirms payment.
            </p>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="submit"
                className="flex-1 py-3 rounded-2xl bg-[#15803d] hover:bg-[#166534] text-white font-extrabold text-xs shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Submit Booking Request to Reception</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="py-3 px-4 rounded-2xl bg-[#ede8e0] dark:bg-[#2a362c] text-[#2c332d] dark:text-[#ede8e0] font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
