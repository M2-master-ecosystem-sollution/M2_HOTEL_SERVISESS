import React, { useState } from 'react';
import { 
  ShoppingBag, X, BedDouble, CreditCard, FileText, 
  CheckCircle2, Printer, Download, ArrowRight, Eye, ShieldCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Booking, Payment } from '../../types';
import { TransactionReceiptModal } from '../common/TransactionReceiptModal';

export const GuestCartModal: React.FC = () => {
  const { 
    isCartOpen, setIsCartOpen, currentUser, bookings, 
    rooms, payments, formatCurrency, triggerExport 
  } = useApp();

  const [activeReceipt, setActiveReceipt] = useState<Payment | null>(null);

  if (!isCartOpen) return null;

  // Filter bookings for this guest
  const userBookings = bookings.filter(
    b => b.guestEmail === currentUser.email || b.guestName === currentUser.name
  );

  const paidBookings = userBookings.filter(b => b.paymentStatus === 'paid' || b.status === 'confirmed');
  const userPayments = payments.filter(
    p => p.guestEmail === currentUser.email || p.guestName === currentUser.name
  );

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-[#ede8e0] dark:border-[#2b362d] flex items-center justify-between bg-[#f9f7f4] dark:bg-[#1b231d]">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-[#2c5530] text-white">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
                My Bookings, Folio & Payment Receipts
              </h3>
              <p className="text-xs text-[#8a8a8a]">Guest Portfolio: {currentUser.name}</p>
            </div>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="p-2 rounded-xl text-[#8a8a8a] hover:bg-[#ede8e0] dark:hover:bg-[#283229] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar text-xs">
          {/* 1. BOOKED & PAID ROOMS */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-xs uppercase tracking-wider text-[#8a8a8a]">
                My Reserved & In-House Rooms ({userBookings.length})
              </h4>
              <span className="text-[10px] text-[#2c5530] dark:text-[#b7e3bd] font-bold">
                ✓ Live PMS Synchronized
              </span>
            </div>

            {userBookings.length === 0 ? (
              <div className="p-6 text-center rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] border border-[#ede8e0] dark:border-[#334235] text-[#8a8a8a]">
                <BedDouble className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No active room reservations in your folio yet.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {userBookings.map(bk => {
                  const room = rooms.find(r => r.id === bk.roomId || r.number === bk.roomNumber);
                  const roomImage = room?.coverImage || (room?.images && room.images[0]) || 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=400&q=80';

                  return (
                    <div 
                      key={bk.id}
                      className="p-3.5 rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] border border-[#ede8e0] dark:border-[#334235] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <img 
                          src={roomImage} 
                          alt={bk.roomType} 
                          className="w-14 h-14 rounded-xl object-cover border border-[#e2ddd4] dark:border-[#354337]" 
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0]">
                              Room #{bk.roomNumber}
                            </span>
                            <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase ${
                              bk.status === 'checked_in'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-[#2c5530]/15 text-[#2c5530] dark:text-[#b7e3bd]'
                            }`}>
                              {bk.status === 'checked_in' ? 'Live In-House' : 'Reserved'}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#8a8a8a]">{bk.roomType} • {bk.branch}</p>
                          <p className="text-[10px] text-[#8a8a8a]">Stay: {bk.checkIn} to {bk.checkOut}</p>
                        </div>
                      </div>

                      <div className="text-right space-y-1">
                        <span className="font-black text-sm text-[#2c5530] dark:text-[#b7e3bd] block">
                          {formatCurrency(bk.totalAmount)}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#2c5530]/10 text-[#2c5530] dark:text-[#b7e3bd] font-bold inline-block">
                          ✓ Settled in Naira
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. PAYMENT SLIPS & OFFICIAL RECEIPTS */}
          <div className="space-y-3 pt-4 border-t border-[#ede8e0] dark:border-[#2b362d]">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-xs uppercase tracking-wider text-[#8a8a8a]">
                Payment Receipts & Slips ({userPayments.length})
              </h4>
              <button
                onClick={() => triggerExport('My Receipts', 'PDF', userPayments)}
                className="text-[11px] text-[#2c5530] dark:text-[#b7e3bd] font-bold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" /> Download All Slips
              </button>
            </div>

            <div className="space-y-2">
              {userPayments.map(p => (
                <div 
                  key={p.id}
                  className="p-3 rounded-xl bg-white dark:bg-[#181f19] border border-[#ede8e0] dark:border-[#354337] flex items-center justify-between gap-2"
                >
                  <div>
                    <span className="font-mono font-bold text-[#2c332d] dark:text-[#f8f5f0]">{p.id}</span>
                    <p className="text-[10px] text-[#8a8a8a]">{p.description} • {p.date}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-extrabold text-xs text-[#2c5530] dark:text-[#b7e3bd]">
                      {formatCurrency(p.amount)}
                    </span>
                    <button
                      onClick={() => setActiveReceipt(p)}
                      className="px-2.5 py-1 rounded-lg bg-[#ede8e0] dark:bg-[#283229] hover:bg-[#e2ddd4] text-[10px] font-bold text-[#2c332d] dark:text-[#ede8e0] flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3 h-3" /> View Slip
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#ede8e0] dark:border-[#2b362d] bg-[#f9f7f4] dark:bg-[#1b231d] flex items-center justify-between">
          <span className="text-xs text-[#8a8a8a]">Total Folio Items: {userBookings.length + userPayments.length}</span>
          <button
            onClick={() => setIsCartOpen(false)}
            className="px-4 py-2 rounded-xl bg-[#2c5530] hover:bg-[#234326] text-white text-xs font-bold cursor-pointer"
          >
            Close Folio Cart
          </button>
        </div>
      </div>

      {/* Transaction Receipt Modal */}
      {activeReceipt && (
        <TransactionReceiptModal
          payment={activeReceipt}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
};
