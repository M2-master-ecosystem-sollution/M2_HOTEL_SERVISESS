import React, { useState } from 'react';
import {
  CalendarCheck, ArrowRightLeft, Search, QrCode, BedDouble, Download,
  CheckCircle2, Clock, X, Eye, Receipt, ShieldCheck, Phone, Mail,
  MapPin, Globe, Calendar, Send, Building2, Lock, Image as ImageIcon
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { Booking, Payment } from '../../types';
import { TransactionReceiptModal } from '../common/TransactionReceiptModal';
import { isSameHotel } from '../../utils/hotelIsolation';

interface ReceptionReservationsSectionProps {
  initialFilter?: 'all' | 'pending_acceptance' | 'awaiting_payment' | 'reserved_only' | 'checked_in' | 'checked_out' | 'paid' | 'unpaid';
}

export const ReceptionReservationsSection: React.FC<ReceptionReservationsSectionProps> = ({
  initialFilter = 'all'
}) => {
  const {
    bookings, rooms, payments, hotelAccounts, currentRole, activePortal,
    updateBookingStatus, updateRoomStatus, transferBookingRoom,
    acceptBookingWithPaymentDetails, confirmBookingPaymentAndReserve,
    setShowQRScanner, triggerExport, formatCurrency, selectedBranch
  } = useApp();
  const { showToast } = useToast();

  const isManagerView = activePortal === 'manager' || currentRole === 'manager';
  const isReceptionView = !isManagerView && (activePortal === 'reception' || currentRole === 'reception');

  const [filterMode, setFilterMode] = useState<'all' | 'pending_acceptance' | 'awaiting_payment' | 'reserved_only' | 'checked_in' | 'checked_out' | 'paid' | 'unpaid'>(initialFilter);
  const [searchTerm, setSearchTerm] = useState('');
  const [transferModalBooking, setTransferModalBooking] = useState<Booking | null>(null);
  const [selectedTransferRoom, setSelectedTransferRoom] = useState('');
  const [activeReceiptModal, setActiveReceiptModal] = useState<Payment | null>(null);

  // Reception: Review 8-field Booking Form + Send Payment Details modal
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);
  const [payBankName, setPayBankName] = useState('');
  const [payAccountNumber, setPayAccountNumber] = useState('');
  const [payAccountName, setPayAccountName] = useState('');
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payNote, setPayNote] = useState('');

  // Evidence lightbox
  const [evidenceLightboxUrl, setEvidenceLightboxUrl] = useState<string | null>(null);

  const safeBookings = bookings || [];
  const branchBookings =
    selectedBranch === 'All Branches'
      ? safeBookings
      : safeBookings.filter(b => isSameHotel(b.branch, selectedBranch));

  const filteredBookings = branchBookings.filter(b => {
    let matchesMode = true;
    if (filterMode === 'pending_acceptance') {
      matchesMode = b.status === 'pending_acceptance' || b.status === 'pending';
    } else if (filterMode === 'awaiting_payment') {
      matchesMode = b.status === 'accepted_awaiting_payment';
    } else if (filterMode === 'reserved_only') {
      matchesMode = b.status === 'confirmed';
    } else if (filterMode === 'checked_in') {
      matchesMode = b.status === 'checked_in';
    } else if (filterMode === 'checked_out') {
      matchesMode = b.status === 'checked_out';
    } else if (filterMode === 'paid') {
      matchesMode = b.paymentStatus === 'paid';
    } else if (filterMode === 'unpaid') {
      matchesMode = b.paymentStatus === 'pending' || b.paymentStatus === 'partial' || b.paymentStatus === 'partially_paid';
    }

    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      (b.guestName || '').toLowerCase().includes(q) ||
      (b.roomNumber && b.roomNumber.includes(searchTerm)) ||
      (b.id || '').toLowerCase().includes(q) ||
      (b.roomType || '').toLowerCase().includes(q) ||
      (b.guestEmail && b.guestEmail.toLowerCase().includes(q));

    return matchesMode && matchesSearch;
  });

  const countAll = branchBookings.length;
  const countPendingReview = branchBookings.filter(b => b.status === 'pending_acceptance' || b.status === 'pending').length;
  const countAwaitingPay = branchBookings.filter(b => b.status === 'accepted_awaiting_payment').length;
  const countReserved = branchBookings.filter(b => b.status === 'confirmed').length;
  const countCheckedIn = branchBookings.filter(b => b.status === 'checked_in').length;
  const countCheckedOut = branchBookings.filter(b => b.status === 'checked_out').length;
  const countPaid = branchBookings.filter(b => b.paymentStatus === 'paid').length;
  const countUnpaid = branchBookings.filter(b => b.paymentStatus !== 'paid' && b.paymentStatus !== 'refunded').length;

  const openReviewAndAccept = (booking: Booking) => {
    if (isManagerView) return;
    setReviewBooking(booking);
    const matchingAcct = (hotelAccounts || []).find(
      a => isSameHotel(a.branchName, booking.branch) && (a.isActiveForGuest || a.isActiveForReception)
    );
    setPayBankName(booking.paymentDetails?.bankName || matchingAcct?.bankName || 'Zenith Bank');
    setPayAccountNumber(booking.paymentDetails?.accountNumber || matchingAcct?.accountNumber || '');
    setPayAccountName(booking.paymentDetails?.accountName || matchingAcct?.accountName || `${booking.branch}`);
    setPayAmount(booking.paymentDetails?.amount || booking.totalAmount);
    setPayNote(booking.paymentDetails?.referenceNote || `Ref: ${booking.id} — Room #${booking.roomNumber}`);
  };

  const handleAcceptAndSendPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBooking) return;
    if (!payBankName.trim() || !payAccountNumber.trim() || !payAccountName.trim() || Number(payAmount) <= 0) {
      showToast('Please provide bank name, account number, account name, and amount.', 'error');
      return;
    }
    acceptBookingWithPaymentDetails(reviewBooking.id, {
      bankName: payBankName.trim(),
      accountNumber: payAccountNumber.trim(),
      accountName: payAccountName.trim(),
      amount: Number(payAmount),
      currency: 'NGN',
      referenceNote: payNote.trim()
    });
    showToast(`Accepted ${reviewBooking.id} and sent payment details to Guest via Chat!`, 'success');
    setReviewBooking(null);
  };

  const handleConfirmPaymentAndReserve = (booking: Booking) => {
    if (isManagerView) return;
    confirmBookingPaymentAndReserve(booking.id);
    showToast(`Payment confirmed! Room #${booking.roomNumber} is now reserved and Guest can Check In.`, 'success');
    if (reviewBooking?.id === booking.id) setReviewBooking(null);
  };

  const handleLiveCheckIn = (booking: Booking) => {
    updateBookingStatus(booking.id, 'checked_in');
    const room = rooms.find(r => r.number === booking.roomNumber || r.id === booking.roomId);
    if (room) {
      updateRoomStatus(room.id, 'occupied');
    }
  };

  const handleLiveCheckOut = (booking: Booking) => {
    updateBookingStatus(booking.id, 'checked_out');
    const room = rooms.find(r => r.number === booking.roomNumber || r.id === booking.roomId);
    if (room) {
      updateRoomStatus(room.id, 'cleaning');
    }
  };

  const handleExecuteTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferModalBooking || !selectedTransferRoom) return;
    transferBookingRoom(transferModalBooking.id, selectedTransferRoom);
    setTransferModalBooking(null);
    setSelectedTransferRoom('');
  };

  const handleViewReceipt = (booking: Booking) => {
    const matchedPayment =
      payments.find(p => p.bookingId === booking.id) || {
        id: `RCP-${booking.id}`,
        bookingId: booking.id,
        guestName: booking.guestName,
        guestEmail: booking.guestEmail || 'guest@enterprise.ng',
        roomNumber: booking.roomNumber,
        amount: booking.totalAmount,
        currency: 'NGN',
        method: (booking.paymentMethod || 'Bank Transfer') as any,
        status: booking.paymentStatus === 'paid' ? ('successful' as const) : ('pending' as const),
        date: booking.checkIn,
        reference: booking.paymentEvidence?.reference || `REF-${booking.id}`,
        description: `Suite Folio (${booking.roomType} #${booking.roomNumber})`,
        payerDetails: booking.guestName,
        receiptUrl: booking.paymentEvidence?.receiptImageUrl
      };
    setActiveReceiptModal(matchedPayment);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#1b231d] text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-[#2d3a30]">
        <div className="relative z-10 space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2c5530]/80 border border-[#3e7544] text-[#b7e3bd] text-xs font-bold uppercase tracking-wider">
            <CalendarCheck className="w-3.5 h-3.5 text-[#b7e3bd]" />
            <span>{isManagerView ? 'Manager Status Overview' : 'Reception Desk Matrix'} • {selectedBranch}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f8f5f0]">
            {isManagerView ? 'Reservations Activity Summary' : 'Booking Requests & Live Reservations'}
          </h1>
          <p className="text-xs sm:text-sm text-[#a19b8f] leading-relaxed">
            {isManagerView
              ? 'Live booking status summary for your hotel. Guest booking forms and payment verification are handled exclusively by Reception.'
              : 'Review incoming 8-field guest booking forms, accept and send bank details via Chat, verify payment receipts, and reserve rooms.'}
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2">
          {!isManagerView && (
            <button
              onClick={() => setShowQRScanner(true)}
              className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-[#ede8e0] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <QrCode className="w-4 h-4 text-[#b7e3bd]" />
              <span>Scan Mobile Pass</span>
            </button>
          )}
          <button
            onClick={() => triggerExport('Reservations Ledger', 'PDF', filteredBookings.map(b => ({
              id: b.id, roomNumber: b.roomNumber, status: b.status, paymentStatus: b.paymentStatus, checkIn: b.checkIn, checkOut: b.checkOut, totalAmount: b.totalAmount
            })))}
            className="px-4 py-2.5 rounded-2xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-xs shadow-md flex items-center gap-2 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Summary</span>
          </button>
        </div>
      </div>

      {/* Manager Privacy Notice */}
      {isManagerView && (
        <div className="p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 flex items-center gap-3 text-xs text-teal-900 dark:text-teal-200">
          <Lock className="w-4 h-4 text-teal-600 dark:text-teal-400 flex-shrink-0" />
          <span>
            <strong>Privacy Boundary:</strong> Full guest booking forms (NIN, WhatsApp, Address/LGA, State, Nationality) and payment receipts are viewed and processed exclusively by <strong>Reception</strong>. Managers receive live booking notifications and status counts here.
          </span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-amber-400/50 shadow-sm">
          <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase block">New Requests</span>
          <span className="text-2xl font-black text-amber-600 dark:text-amber-400">{countPendingReview}</span>
          <span className="text-[10px] text-[#8a8a8a] block mt-0.5">Awaiting Review</span>
        </div>
        <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-blue-400/50 shadow-sm">
          <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase block">Awaiting Pay</span>
          <span className="text-2xl font-black text-blue-600 dark:text-blue-400">{countAwaitingPay}</span>
          <span className="text-[10px] text-[#8a8a8a] block mt-0.5">Details Sent</span>
        </div>
        <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#2c5530]/40 shadow-sm">
          <span className="text-[10px] font-bold text-[#2c5530] dark:text-[#b7e3bd] uppercase block">Reserved</span>
          <span className="text-2xl font-black text-[#2c5530] dark:text-[#b7e3bd]">{countReserved}</span>
          <span className="text-[10px] text-[#8a8a8a] block mt-0.5">Paid &amp; Held</span>
        </div>
        <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-emerald-500/40 shadow-sm">
          <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase block">Checked-In</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{countCheckedIn}</span>
          <span className="text-[10px] text-[#8a8a8a] block mt-0.5">In-House Now</span>
        </div>
        <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm">
          <span className="text-[10px] font-bold text-[#8a8a8a] uppercase block">Checked-Out</span>
          <span className="text-2xl font-black text-[#2c332d] dark:text-[#f8f5f0]">{countCheckedOut}</span>
          <span className="text-[10px] text-[#8a8a8a] block mt-0.5">Departed</span>
        </div>
        <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm">
          <span className="text-[10px] font-bold text-[#8a8a8a] uppercase block">Paid / Unpaid</span>
          <span className="text-2xl font-black text-[#2c332d] dark:text-[#f8f5f0]">{countPaid} / {countUnpaid}</span>
          <span className="text-[10px] text-[#8a8a8a] block mt-0.5">Total: {countAll}</span>
        </div>
      </div>

      {/* Filter Pills + Search */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1">
            {[
              { id: 'all', label: `All (${countAll})` },
              { id: 'pending_acceptance', label: `New Requests (${countPendingReview})` },
              { id: 'awaiting_payment', label: `Awaiting Payment (${countAwaitingPay})` },
              { id: 'reserved_only', label: `Reserved (${countReserved})` },
              { id: 'checked_in', label: `Checked-In (${countCheckedIn})` },
              { id: 'checked_out', label: `Checked-Out (${countCheckedOut})` },
              { id: 'paid', label: `Paid (${countPaid})` },
              { id: 'unpaid', label: `Unpaid (${countUnpaid})` }
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setFilterMode(f.id as any)}
                className={`px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  filterMode === f.id
                    ? 'bg-[#2c5530] text-white shadow-xs'
                    : 'bg-[#f8f5f0] dark:bg-[#181f19] text-[#5a6a5d] dark:text-[#cad8ce] hover:bg-[#ede8e0]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a8a8a]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search booking ref, room #..."
              className="w-full pl-10 pr-4 py-2 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#ede8e0] dark:border-[#2b362d] bg-[#f9f7f4] dark:bg-[#1b231d] text-[#8a8a8a] font-extrabold uppercase text-[10px] tracking-wider">
                <th className="py-3.5 px-4">Ref</th>
                <th className="py-3.5 px-4">{isManagerView ? 'Booking Summary' : 'Guest & Contact'}</th>
                <th className="py-3.5 px-4">Room &amp; Hotel</th>
                <th className="py-3.5 px-4">Dates</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Payment</th>
                <th className="py-3.5 px-4 text-right">{isManagerView ? 'Activity' : 'Reception Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ede8e0] dark:divide-[#2b362d]">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#8a8a8a]">
                    <BedDouble className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="font-bold">No reservations found in this filter.</p>
                  </td>
                </tr>
              ) : (
                filteredBookings.map(bk => {
                  const isPendingReview = bk.status === 'pending_acceptance' || bk.status === 'pending';
                  const isAwaitingPayment = bk.status === 'accepted_awaiting_payment';
                  const isReserved = bk.status === 'confirmed';
                  const isCheckedIn = bk.status === 'checked_in';
                  const isCheckedOut = bk.status === 'checked_out';
                  const isPaid = bk.paymentStatus === 'paid';
                  const hasEvidence = Boolean(bk.paymentEvidence?.receiptImageUrl);

                  return (
                    <tr key={bk.id} className="hover:bg-[#f8f5f0]/60 dark:hover:bg-[#283229]/60 transition">
                      <td className="py-4 px-4 font-mono font-bold text-[#2c5530] dark:text-[#b7e3bd] whitespace-nowrap">
                        {bk.id}
                      </td>

                      <td className="py-4 px-4">
                        {isManagerView ? (
                          <div className="space-y-0.5">
                            <span className="font-bold text-[#2c332d] dark:text-[#f8f5f0] block">Guest Request (Form Hidden)</span>
                            <span className="text-[10px] text-[#8a8a8a] flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Handled by Reception
                            </span>
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <span className="font-extrabold text-[#2c332d] dark:text-[#f8f5f0] block">{bk.guestName}</span>
                            <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#8a8a8a]">
                              {(bk.whatsappNumber || bk.guestPhone) && (
                                <span className="flex items-center gap-0.5">
                                  <Phone className="w-2.5 h-2.5" /> {bk.whatsappNumber || bk.guestPhone}
                                </span>
                              )}
                              {bk.guestEmail && (
                                <span className="flex items-center gap-0.5">
                                  <Mail className="w-2.5 h-2.5" /> {bk.guestEmail}
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <div className="font-black text-[#2c332d] dark:text-[#ede8e0]">Room #{bk.roomNumber}</div>
                        <div className="text-[11px] text-[#8a8a8a]">{bk.roomType}</div>
                        <div className="text-[10px] text-[#2c5530] dark:text-[#b7e3bd] font-bold">{bk.branch}</div>
                      </td>

                      <td className="py-4 px-4 text-[11px] whitespace-nowrap">
                        <div className="font-semibold text-[#2c332d] dark:text-[#ede8e0]">{bk.checkIn} → {bk.checkOut}</div>
                        {!isManagerView && bk.arrivalTime && (
                          <div className="text-[10px] text-[#8a8a8a]">Arrival: {bk.arrivalTime}</div>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase inline-flex items-center gap-1 whitespace-nowrap ${
                          isPendingReview
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                            : isAwaitingPayment
                            ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30'
                            : isReserved
                            ? 'bg-[#2c5530]/15 text-[#2c5530] dark:text-[#b7e3bd] border border-[#2c5530]/30'
                            : isCheckedIn
                            ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                            : 'bg-[#ede8e0] dark:bg-[#1f2821] text-[#8a8a8a]'
                        }`}>
                          {isPendingReview ? 'Pending Review' : isAwaitingPayment ? 'Awaiting Payment' : isReserved ? 'Reserved (Paid)' : isCheckedIn ? 'Checked In' : isCheckedOut ? 'Checked Out' : bk.status}
                        </span>
                        {!isManagerView && hasEvidence && !isPaid && (
                          <button
                            type="button"
                            onClick={() => setEvidenceLightboxUrl(bk.paymentEvidence!.receiptImageUrl)}
                            className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            <ImageIcon className="w-3 h-3" /> Receipt Sent! View
                          </button>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <div className="font-black text-[#2c5530] dark:text-[#b7e3bd]">{formatCurrency(bk.paymentDetails?.amount || bk.totalAmount)}</div>
                        <span className={`text-[9px] px-2 py-0.5 rounded-md font-bold inline-block mt-0.5 ${
                          isPaid ? 'bg-[#2c5530]/15 text-[#2c5530] dark:text-[#b7e3bd]' : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}>
                          {isPaid ? '✓ Paid' : hasEvidence ? '🧾 Evidence Sent' : 'Unpaid'}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        {isManagerView ? (
                          <span className="text-[10px] font-semibold text-[#8a8a8a]">Notification Only</span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            {isPendingReview && (
                              <button
                                onClick={() => openReviewAndAccept(bk)}
                                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#1a1400] font-extrabold text-[11px] shadow-xs transition cursor-pointer inline-flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" /> Review &amp; Accept
                              </button>
                            )}

                            {isAwaitingPayment && (
                              <>
                                <button
                                  onClick={() => openReviewAndAccept(bk)}
                                  className="px-2.5 py-1.5 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 text-blue-700 dark:text-blue-300 font-bold text-[11px] cursor-pointer"
                                  title="View Booking Form & Payment Details"
                                >
                                  Form
                                </button>
                                <button
                                  onClick={() => handleConfirmPaymentAndReserve(bk)}
                                  className="px-3 py-1.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white font-extrabold text-[11px] shadow-xs transition cursor-pointer inline-flex items-center gap-1"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Paid &amp; Reserve
                                </button>
                              </>
                            )}

                            {isReserved && isPaid && (
                              <button
                                onClick={() => handleLiveCheckIn(bk)}
                                className="px-3 py-1.5 rounded-xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-[11px] shadow-xs transition cursor-pointer"
                              >
                                Check-In
                              </button>
                            )}

                            {isCheckedIn && (
                              <button
                                onClick={() => handleLiveCheckOut(bk)}
                                className="px-3 py-1.5 rounded-xl bg-[#c97c5d] hover:bg-[#b56b4d] text-white font-bold text-[11px] shadow-xs transition cursor-pointer"
                              >
                                Check-Out
                              </button>
                            )}

                            {(isReserved || isCheckedIn) && (
                              <button
                                onClick={() => setTransferModalBooking(bk)}
                                className="px-2 py-1.5 rounded-xl bg-[#ede8e0] dark:bg-[#283229] text-[#2c332d] dark:text-[#ede8e0] cursor-pointer"
                                title="Transfer Room"
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {isPaid && (
                              <button
                                onClick={() => handleViewReceipt(bk)}
                                className="px-2 py-1.5 rounded-xl bg-[#2c5530]/10 hover:bg-[#2c5530]/20 text-[#2c5530] dark:text-[#b7e3bd] cursor-pointer"
                                title="View Folio Receipt"
                              >
                                <Receipt className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* RECEPTION ONLY: REVIEW FULL 8-FIELD FORM & SEND PAYMENT DETAILS MODAL */}
      {isReceptionView && reviewBooking && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={e => {
            if (e.target === e.currentTarget) setReviewBooking(null);
          }}
        >
          <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-white dark:bg-[#1a221c] border border-[#e2ddd4] dark:border-[#354337] p-6 shadow-2xl space-y-5 my-auto">
            <div className="flex items-start justify-between border-b border-[#ede8e0] dark:border-[#2b362d] pb-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                  Reception Confidential Form • {reviewBooking.id}
                </span>
                <h3 className="text-lg font-black text-[#1f2922] dark:text-[#f8f5f0]">
                  Room #{reviewBooking.roomNumber} — {reviewBooking.roomType}
                </h3>
                <p className="text-xs text-[#6f746f] dark:text-[#a8b3aa] flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-[#15803d]" /> {reviewBooking.branch}
                </p>
              </div>
              <button onClick={() => setReviewBooking(null)} className="p-1.5 rounded-xl text-[#8a8a8a] hover:bg-[#ede8e0] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* All 8 Submitted Guest Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs p-4 rounded-2xl bg-[#f8f5f0] dark:bg-[#222c24] border border-[#e2ddd4] dark:border-[#334436]">
              <div><span className="text-[#8a8a8a] block text-[10px] font-bold uppercase">1. Full Name</span><strong>{reviewBooking.guestName}</strong></div>
              <div><span className="text-[#8a8a8a] block text-[10px] font-bold uppercase">2. WhatsApp Number</span><strong className="font-mono">{reviewBooking.whatsappNumber || reviewBooking.guestPhone || '—'}</strong></div>
              <div><span className="text-[#8a8a8a] block text-[10px] font-bold uppercase">3. NIN No</span><strong className="font-mono">{reviewBooking.ninNumber || '—'}</strong></div>
              <div><span className="text-[#8a8a8a] block text-[10px] font-bold uppercase">4. Address &amp; LGA</span><strong className="flex items-start gap-1"><MapPin className="w-3.5 h-3.5 text-[#15803d] flex-shrink-0 mt-0.5" />{reviewBooking.addressLga || '—'}</strong></div>
              <div><span className="text-[#8a8a8a] block text-[10px] font-bold uppercase">5. State</span><strong>{reviewBooking.state || '—'}</strong></div>
              <div><span className="text-[#8a8a8a] block text-[10px] font-bold uppercase">6. Nationality</span><strong className="flex items-center gap-1"><Globe className="w-3.5 h-3.5 text-[#15803d]" />{reviewBooking.nationality || '—'}</strong></div>
              <div><span className="text-[#8a8a8a] block text-[10px] font-bold uppercase">7. Arrival Time</span><strong className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-[#15803d]" />{reviewBooking.arrivalTime || '—'}</strong></div>
              <div><span className="text-[#8a8a8a] block text-[10px] font-bold uppercase">8. Arrival Date → Check-Out</span><strong className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-[#15803d]" />{reviewBooking.arrivalDate || reviewBooking.checkIn} → {reviewBooking.checkOut}</strong></div>
            </div>

            {/* Payment Evidence Preview (if Guest already sent receipt via Chat) */}
            {reviewBooking.paymentEvidence?.receiptImageUrl && (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> Evidence of Payment Received via Chat
                  </span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-300">{reviewBooking.paymentEvidence.submittedAt}</span>
                </div>
                <img
                  src={reviewBooking.paymentEvidence.receiptImageUrl}
                  alt="Payment Evidence Receipt"
                  onClick={() => setEvidenceLightboxUrl(reviewBooking.paymentEvidence!.receiptImageUrl)}
                  className="max-h-56 w-auto rounded-xl border border-emerald-300 cursor-pointer object-contain mx-auto"
                />
                {reviewBooking.paymentEvidence.reference && (
                  <p className="text-xs text-emerald-900 dark:text-emerald-100"><strong>Ref:</strong> {reviewBooking.paymentEvidence.reference}</p>
                )}
                {reviewBooking.paymentEvidence.note && (
                  <p className="text-xs text-emerald-800 dark:text-emerald-200"><strong>Note:</strong> {reviewBooking.paymentEvidence.note}</p>
                )}
                <button
                  type="button"
                  onClick={() => handleConfirmPaymentAndReserve(reviewBooking)}
                  className="w-full py-2.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white font-extrabold text-xs cursor-pointer shadow-md flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm Payment &amp; Reserve Room #{reviewBooking.roomNumber}</span>
                </button>
              </div>
            )}

            {/* Accept & Send Payment Details Form */}
            <form onSubmit={handleAcceptAndSendPayment} className="space-y-3 text-xs border-t border-[#ede8e0] dark:border-[#2b362d] pt-4">
              <h4 className="font-extrabold text-sm text-[#1d4ed8] dark:text-blue-300 flex items-center gap-1.5">
                <Send className="w-4 h-4" />
                <span>{reviewBooking.status === 'accepted_awaiting_payment' ? 'Update / Resend Payment Details to Guest' : 'Accept Request & Send Payment Details via Chat'}</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Bank Name *</label>
                  <input
                    type="text"
                    required
                    value={payBankName}
                    onChange={e => setPayBankName(e.target.value)}
                    placeholder="e.g. Zenith Bank"
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#dcd6cb] dark:border-[#344637]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Account Number *</label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={payAccountNumber}
                    onChange={e => setPayAccountNumber(e.target.value)}
                    placeholder="0123456789"
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#dcd6cb] dark:border-[#344637] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Account Name *</label>
                  <input
                    type="text"
                    required
                    value={payAccountName}
                    onChange={e => setPayAccountName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#dcd6cb] dark:border-[#344637]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Amount Due (₦ NGN) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={payAmount}
                    onChange={e => setPayAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#dcd6cb] dark:border-[#344637] font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Payment Note / Reference Instructions</label>
                <input
                  type="text"
                  value={payNote}
                  onChange={e => setPayNote(e.target.value)}
                  placeholder="Optional reference or transfer instruction"
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#dcd6cb] dark:border-[#344637]"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-2xl bg-[#1d4ed8] hover:bg-blue-800 text-white font-extrabold text-xs shadow-md cursor-pointer flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Accept &amp; Send Payment Details via Chat</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReviewBooking(null)}
                  className="px-4 py-2.5 rounded-2xl bg-[#ede8e0] dark:bg-[#283229] text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Room Transfer Modal */}
      {!isManagerView && transferModalBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={e => {
            if (e.target === e.currentTarget) setTransferModalBooking(null);
          }}
        >
          <form onSubmit={handleExecuteTransfer} className="w-full max-w-md rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#ede8e0] dark:border-[#2b362d]">
              <div>
                <h3 className="text-base font-extrabold text-[#2c332d] dark:text-[#f8f5f0]">
                  Transfer Room: {transferModalBooking.guestName}
                </h3>
                <p className="text-xs text-[#8a8a8a]">Currently in Room #{transferModalBooking.roomNumber}</p>
              </div>
              <button type="button" onClick={() => setTransferModalBooking(null)} className="p-1.5 rounded-xl text-[#8a8a8a] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <select
              required
              value={selectedTransferRoom}
              onChange={(e) => setSelectedTransferRoom(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] text-xs"
            >
              <option value="">Choose Available Room...</option>
              {rooms
                .filter(r => r.status === 'available' && (!transferModalBooking.branch || isSameHotel(r.branch, transferModalBooking.branch)))
                .map(r => (
                  <option key={r.id} value={r.number}>
                    Room #{r.number} - {r.type} ({formatCurrency(r.pricePerNight)}/night)
                  </option>
                ))}
            </select>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#2c5530] text-white font-bold text-xs cursor-pointer">Confirm Transfer</button>
              <button type="button" onClick={() => setTransferModalBooking(null)} className="py-2.5 px-4 rounded-xl bg-[#ede8e0] dark:bg-[#283229] text-xs font-bold cursor-pointer">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Evidence Receipt Image Lightbox */}
      {evidenceLightboxUrl && (
        <div
          onClick={() => setEvidenceLightboxUrl(null)}
          className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="relative max-w-3xl max-h-[88vh] bg-[#111b21] rounded-3xl p-2 border border-white/20">
            <button
              onClick={() => setEvidenceLightboxUrl(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-black/70 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img src={evidenceLightboxUrl} alt="Payment Receipt Evidence" className="max-h-[82vh] w-auto rounded-2xl object-contain mx-auto" />
          </div>
        </div>
      )}

      {/* Official Transaction Receipt Modal */}
      {activeReceiptModal && (
        <TransactionReceiptModal
          payment={activeReceiptModal}
          onClose={() => setActiveReceiptModal(null)}
        />
      )}
    </div>
  );
};
