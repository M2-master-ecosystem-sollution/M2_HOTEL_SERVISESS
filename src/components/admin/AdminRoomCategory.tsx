import React, { useState } from 'react';
import { 
  Tags, BedDouble, CheckCircle2, DollarSign, 
  CalendarCheck, LogOut, CheckSquare, Plus, ArrowRight, User
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Room } from '../../types';

export const AdminRoomCategory: React.FC = () => {
  const { 
    rooms, categories, formatCurrency, liveCheckInRoom, liveCheckOutRoom, 
    createBooking, addRoom, selectedBranch 
  } = useApp();

  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [bookingTargetRoom, setBookingTargetRoom] = useState<Room | null>(null);
  const [guestName, setGuestName] = useState('Chief Emeka Okonkwo');
  const [guestEmail, setGuestEmail] = useState('emeka.okonkwo@enterprise.ng');
  const [nights, setNights] = useState(2);

  const handleExecuteBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingTargetRoom) return;

    createBooking({
      guestName,
      guestEmail,
      guestPhone: '+234 803 111 2233',
      roomId: bookingTargetRoom.id,
      roomNumber: bookingTargetRoom.number,
      roomType: bookingTargetRoom.type,
      category: bookingTargetRoom.category,
      branch: bookingTargetRoom.branch || 'M2 Grand Victoria (Lagos Island)',
      checkIn: new Date().toISOString().split('T')[0],
      checkOut: new Date(Date.now() + nights * 86400000).toISOString().split('T')[0],
      totalAmount: bookingTargetRoom.pricePerNight * nights,
      status: 'confirmed',
      paymentMethod: 'Bank Transfer'
    });

    setBookingTargetRoom(null);
  };

  const filteredRooms = rooms.filter(r => {
    const matchesCat = selectedCat === 'All' || r.category === selectedCat;
    const matchesBranch = selectedBranch === 'All Branches' || r.branch === selectedBranch;
    return matchesCat && matchesBranch;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#1b231d] text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-[#2d3a30]">
        <div className="relative z-10 space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2c5530]/80 border border-[#3e7544] text-[#b7e3bd] text-xs font-bold uppercase tracking-wider">
            <Tags className="w-3.5 h-3.5 text-[#b7e3bd]" />
            <span>Room Categories & Operations Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f8f5f0]">
            Room Categories, Pricing & Live Check-In / Out
          </h1>
          <p className="text-xs sm:text-sm text-[#a19b8f] leading-relaxed">
            Review room category tiers, base pricing structures, and immediately trigger instant booking, live check-in, or live check-out operations directly on real-time synchronized hotel data.
          </p>
        </div>
      </div>

      {/* Category Selection Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
        <button
          onClick={() => setSelectedCat('All')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer ${
            selectedCat === 'All'
              ? 'bg-[#2c5530] text-white shadow-sm'
              : 'bg-white dark:bg-[#212922] text-[#5a6a5d] dark:text-[#cad8ce] border border-[#e2ddd4] dark:border-[#354337]'
          }`}
        >
          All Categories ({rooms.length} Units)
        </button>
        {categories.map(cat => {
          const count = rooms.filter(r => r.category === cat).length;
          const avgPrice = Math.round(
            rooms.filter(r => r.category === cat).reduce((acc, r) => acc + r.pricePerNight, 0) / (count || 1)
          );
          return (
            <button
              key={cat}
              onClick={() => setSelectedCat(cat)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                selectedCat === cat
                  ? 'bg-[#2c5530] text-white shadow-sm'
                  : 'bg-white dark:bg-[#212922] text-[#5a6a5d] dark:text-[#cad8ce] border border-[#e2ddd4] dark:border-[#354337]'
              }`}
            >
              <span>{cat}</span>
              <span className="ml-2 px-2 py-0.5 rounded-full bg-black/10 dark:bg-white/10 text-[10px]">
                {count} Units • {formatCurrency(avgPrice)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Room Table with Direct Booking / Live Check-In / Check-Out */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
              Category Units & Live Operational Action Bar
            </h3>
            <p className="text-xs text-[#8a8a8a]">
              Directly synchronize live check-in, check-out, and reservations across PMS & user terminals.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#e2ddd4] dark:border-[#354337] text-[#8a8a8a] font-bold uppercase text-[10px]">
                <th className="py-3 px-3">Room & Photo</th>
                <th className="py-3 px-3">Category & Branch</th>
                <th className="py-3 px-3">Rate / Night</th>
                <th className="py-3 px-3">Live Status</th>
                <th className="py-3 px-3">Current Occupant</th>
                <th className="py-3 px-3 text-right">Instant Operations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ede8e0] dark:divide-[#2b362d]">
              {filteredRooms.map(r => (
                <tr key={r.id} className="hover:bg-[#f9f7f4] dark:hover:bg-[#273229]/60">
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-3">
                      <img src={r.coverImage || r.images[0]} alt={r.type} className="w-12 h-10 rounded-xl object-cover" />
                      <div>
                        <span className="font-bold text-[#2c332d] dark:text-[#f8f5f0]">Room #{r.number}</span>
                        <span className="block text-[10px] text-[#8a8a8a]">{r.type}</span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    <span className="font-bold text-[#2c5530] dark:text-[#b7e3bd]">{r.category}</span>
                    <span className="block text-[10px] text-[#8a8a8a]">{r.branch ? r.branch.split('(')[0] : 'Grand Victoria'}</span>
                  </td>

                  <td className="py-3 px-3 font-extrabold text-[#2c332d] dark:text-[#ede8e0]">
                    {formatCurrency(r.pricePerNight)}
                  </td>

                  <td className="py-3 px-3">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1.5 w-max ${
                      r.status === 'occupied' || r.checkInStatus === 'checked_in'
                        ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                        : r.status === 'reserved'
                        ? 'bg-[#c97c5d]/15 text-[#c97c5d]'
                        : 'bg-[#2c5530]/15 text-[#2c5530] dark:text-[#b7e3bd]'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        r.status === 'occupied' || r.checkInStatus === 'checked_in'
                          ? 'bg-red-500 animate-pulse'
                          : r.status === 'reserved'
                          ? 'bg-[#c97c5d]'
                          : 'bg-[#2c5530]'
                      }`} />
                      {r.checkInStatus === 'checked_in' ? 'Checked-In (Live)' : r.status === 'occupied' ? 'Occupied' : r.status === 'reserved' ? 'Reserved' : 'Available'}
                    </span>
                  </td>

                  <td className="py-3 px-3 text-[#5a6a5d] dark:text-[#cad8ce]">
                    {r.currentGuestName ? (
                      <div>
                        <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">{r.currentGuestName}</span>
                        <span className="block text-[10px] text-[#8a8a8a]">Checked In: {r.checkInDate || 'Today'}</span>
                      </div>
                    ) : (
                      <span className="text-[#8a8a8a] italic">Vacant</span>
                    )}
                  </td>

                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Direct Book Button */}
                      {r.status === 'available' && (
                        <button
                          onClick={() => setBookingTargetRoom(r)}
                          className="px-2.5 py-1 rounded-xl bg-[#5a6a5d] hover:bg-[#4a554c] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CalendarCheck className="w-3 h-3" /> Book
                        </button>
                      )}

                      {/* Live Check-In Button */}
                      {r.checkInStatus !== 'checked_in' && r.status !== 'occupied' && (
                        <button
                          onClick={() => liveCheckInRoom(r.id, 'Walk-in VIP Guest')}
                          className="px-2.5 py-1 rounded-xl bg-[#2c5530] hover:bg-[#234326] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckSquare className="w-3 h-3" /> Check In
                        </button>
                      )}

                      {/* Live Check-Out Button */}
                      {(r.checkInStatus === 'checked_in' || r.status === 'occupied') && (
                        <button
                          onClick={() => liveCheckOutRoom(r.id)}
                          className="px-2.5 py-1 rounded-xl bg-[#c97c5d] hover:bg-[#b56b4d] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <LogOut className="w-3 h-3" /> Check Out
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: DIRECT BOOKING */}
      {bookingTargetRoom && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#ede8e0] dark:border-[#2b362d] pb-3">
              <div>
                <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
                  Direct Book Room #{bookingTargetRoom.number}
                </h3>
                <p className="text-xs text-[#8a8a8a]">{bookingTargetRoom.type} • {bookingTargetRoom.category}</p>
              </div>
              <button onClick={() => setBookingTargetRoom(null)} className="text-[#8a8a8a]">✕</button>
            </div>

            <form onSubmit={handleExecuteBooking} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Guest Full Name</label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={e => setGuestName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={guestEmail}
                  onChange={e => setGuestEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Number of Nights</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  required
                  value={nights}
                  onChange={e => setNights(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                />
              </div>

              <div className="p-3 rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] flex items-center justify-between">
                <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">Total Booking Cost:</span>
                <span className="font-extrabold text-base text-[#2c5530] dark:text-[#b7e3bd]">
                  {formatCurrency(bookingTargetRoom.pricePerNight * nights)}
                </span>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-2xl bg-[#2c5530] text-white font-bold text-xs cursor-pointer shadow-md mt-2"
              >
                Confirm & Sync Reservation
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
