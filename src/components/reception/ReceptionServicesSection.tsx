import React, { useState, useEffect } from 'react';
import { 
  Sparkles, Utensils, Shirt, Car, Compass, Clock, 
  CheckCircle2, AlertCircle, Plus, Search, Filter, 
  User, Check, ArrowUpRight 
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isSameHotel } from '../../utils/hotelIsolation';
import { Order, RoomServiceItem } from '../../types';

export const ReceptionServicesSection: React.FC = () => {
  const { orders, updateOrderStatus, roomServices, addOrder, rooms, staff, pendingServiceFilter, setPendingServiceFilter, lockedHotelBranch, selectedBranch, activePortal } = useApp();
  const [selectedTab, setSelectedTab] = useState<'all' | 'Room Service' | 'Restaurant' | 'Laundry' | 'Housekeeping' | 'Spa' | 'Airport Pickup'>('all');

  const isAdminGlobal = activePortal === 'super_admin' && selectedBranch === 'All Branches';
  const strictBranch = activePortal === 'super_admin'
    ? (selectedBranch !== 'All Branches' ? selectedBranch : '')
    : lockedHotelBranch;

  const scopedRooms = isAdminGlobal
    ? (rooms || [])
    : strictBranch
    ? (rooms || []).filter(r => isSameHotel(r.branch, strictBranch))
    : [];

  useEffect(() => {
    if (!pendingServiceFilter) return;
    if (
      pendingServiceFilter === 'all' ||
      pendingServiceFilter === 'Room Service' ||
      pendingServiceFilter === 'Restaurant' ||
      pendingServiceFilter === 'Laundry' ||
      pendingServiceFilter === 'Housekeeping' ||
      pendingServiceFilter === 'Spa' ||
      pendingServiceFilter === 'Airport Pickup'
    ) {
      setSelectedTab(pendingServiceFilter);
      setPendingServiceFilter(null);
    }
  }, [pendingServiceFilter, setPendingServiceFilter]);
  const [searchFilter, setSearchFilter] = useState('');
  const [showNewServiceModal, setShowNewServiceModal] = useState(false);

  // New Service Order Form State
  const [newOrderRoom, setNewOrderRoom] = useState(scopedRooms[0]?.number || '101');
  const [newOrderGuest, setNewOrderGuest] = useState('');
  const [newOrderType, setNewOrderType] = useState<'Restaurant' | 'Laundry' | 'Housekeeping' | 'Spa' | 'Airport Pickup' | 'Room Service'>('Housekeeping');
  const [newOrderTitle, setNewOrderTitle] = useState('Express Room Sanitization');
  const [newOrderPrice, setNewOrderPrice] = useState(0);

  const safeOrders = isAdminGlobal
    ? (orders || [])
    : strictBranch
    ? (orders || []).filter(o => isSameHotel(o.branch, strictBranch))
    : [];

  const filteredOrders = safeOrders.filter(o => {
    const matchesTab = selectedTab === 'all' || o.serviceType === selectedTab;
    const matchesSearch = (o.guestName || '').toLowerCase().includes(searchFilter.toLowerCase()) || 
                          (o.roomNumber && o.roomNumber.includes(searchFilter)) ||
                          (o.serviceType || '').toLowerCase().includes(searchFilter.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const matchedRoom = scopedRooms.find(r => r.number === newOrderRoom);
    addOrder({
      guestId: `guest-manual-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      guestName: newOrderGuest || `Guest Room ${newOrderRoom}`,
      roomNumber: newOrderRoom,
      branch: strictBranch || matchedRoom?.branch,
      serviceType: newOrderType,
      items: [{ title: newOrderTitle, count: 1, price: Number(newOrderPrice) }],
      totalAmount: Number(newOrderPrice)
    });
    setShowNewServiceModal(false);
    setNewOrderGuest('');
    setNewOrderPrice(0);
  };

  const getServiceBadgeColor = (type: string) => {
    switch (type) {
      case 'Restaurant': return 'bg-[#c97c5d]/20 text-[#c97c5d] dark:text-[#f2ae94] border-[#c97c5d]/40';
      case 'Laundry': return 'bg-[#3b5360]/20 text-[#3b5360] dark:text-[#8cb3ca] border-[#3b5360]/40';
      case 'Housekeeping': return 'bg-[#2c5530]/20 text-[#2c5530] dark:text-[#b7e3bd] border-[#2c5530]/40';
      case 'Spa': return 'bg-[#5a6a5d]/20 text-[#5a6a5d] dark:text-[#cad8ce] border-[#5a6a5d]/40';
      default: return 'bg-[#8a8a8a]/20 text-[#2c332d] dark:text-[#ede8e0] border-[#8a8a8a]/40';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4 card-3d">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-[#5a6a5d] text-white">
              <Sparkles className="w-4 h-4" />
            </span>
            <h2 className="text-xl font-bold text-[#2c332d] dark:text-[#f8f5f0]">Room Service & Hotel Desk Queue</h2>
          </div>
          <p className="text-xs text-[#8a8a8a]">
            Reception operational center managing Room Service orders, Housekeeping, Dining, Laundry presses, and Guest requests.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNewServiceModal(true)}
            className="px-4 py-2.5 rounded-xl bg-[#5a6a5d] hover:bg-[#4a554c] text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer btn-3d glow-sage-btn"
          >
            <Plus className="w-4 h-4" />
            <span>Dispatch New Service</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'all', label: 'All Requests' },
            { id: 'Room Service', label: 'Room Service' },
            { id: 'Housekeeping', label: 'Housekeeping' },
            { id: 'Restaurant', label: 'Restaurant & Dining' },
            { id: 'Laundry', label: 'Laundry Service' },
            { id: 'Spa', label: 'Spa Wellness' },
            { id: 'Airport Pickup', label: 'Airport Transfer' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setSelectedTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer btn-3d ${
                selectedTab === tab.id
                  ? 'bg-[#5a6a5d] text-white shadow-md glow-sage-btn'
                  : 'bg-white dark:bg-[#212922] text-[#2c332d] dark:text-[#ede8e0] border border-[#e2ddd4] dark:border-[#313d33]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-3 text-[#8a8a8a]" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search by guest, room, item..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none"
          />
        </div>
      </div>

      {/* Services Queue Cards List */}
      {filteredOrders.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-sm">
          <Sparkles className="w-12 h-12 mx-auto text-[#8a8a8a]/40 mb-3" />
          <h3 className="font-bold text-sm text-[#2c332d] dark:text-[#f8f5f0]">No pending requests in this category</h3>
          <p className="text-xs text-[#8a8a8a] mt-1">All guest requests and orders have been fulfilled.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" style={{ perspective: '1000px' }}>
          {filteredOrders.map(order => (
            <div
              key={order.id}
              className="p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md flex flex-col justify-between card-3d"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase border ${getServiceBadgeColor(order.serviceType)}`}>
                    {order.serviceType}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    order.status === 'completed' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                    order.status === 'in_progress' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' :
                    'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  }`}>
                    {order.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-xl bg-[#ede8e0] dark:bg-[#283229] flex items-center justify-center text-[#5a6a5d] font-bold text-xs">
                    {order.roomNumber}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-[#2c332d] dark:text-[#f8f5f0]">{order.guestName}</h4>
                    <span className="text-[10px] text-[#8a8a8a] flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {order.createdAt}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] space-y-1 my-3">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-xs">
                      <span className="font-medium text-[#2c332d] dark:text-[#cad8ce]">{item.count}x {item.title}</span>
                      <span className="font-bold font-mono text-[#2c5530] dark:text-[#b7e3bd]">${item.price * item.count}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-[#e2ddd4] dark:border-[#313d33] flex justify-between text-xs font-black text-[#2c332d] dark:text-[#f8f5f0]">
                    <span>Total Charge:</span>
                    <span>${order.totalAmount}</span>
                  </div>
                </div>
              </div>

              {/* Status change actions */}
              <div className="pt-3 border-t border-[#e2ddd4] dark:border-[#313d33] flex items-center gap-2">
                {order.status !== 'completed' && (
                  <>
                    {order.status === 'pending' && (
                      <button
                        onClick={() => updateOrderStatus(order.id, 'in_progress')}
                        className="flex-1 py-2 rounded-xl bg-[#3b5360] hover:bg-[#2f434e] text-white font-bold text-xs transition cursor-pointer btn-3d"
                      >
                        Accept & Prepare
                      </button>
                    )}
                    {order.status === 'in_progress' && (
                      <button
                        onClick={() => updateOrderStatus(order.id, 'completed')}
                        className="flex-1 py-2 rounded-xl bg-[#2c5530] hover:bg-[#244728] text-white font-bold text-xs transition cursor-pointer btn-3d glow-forest-btn"
                      >
                        Mark Delivered
                      </button>
                    )}
                  </>
                )}
                {order.status === 'completed' && (
                  <div className="w-full py-2 text-center text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Fulfilled & Logged
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Service Dispatch Modal */}
      {showNewServiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <form onSubmit={handleCreateOrder} className="w-full max-w-md max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-white dark:bg-[#1a211b] border border-[#e2ddd4] dark:border-[#2f3d32] p-6 shadow-2xl space-y-4 card-3d">
            <h3 className="text-lg font-bold text-[#2c332d] dark:text-[#f8f5f0]">Dispatch Hotel Service Request</h3>

            <div>
              <label className="block text-xs font-bold text-[#8a8a8a] mb-1">Select Room & Guest</label>
              <select
                value={newOrderRoom}
                onChange={(e) => setNewOrderRoom(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#252f27] border border-[#e2ddd4] dark:border-[#354337] text-xs font-semibold text-[#2c332d] dark:text-[#f8f5f0]"
              >
                {scopedRooms.map(r => (
                  <option key={r.id} value={r.number}>Room {r.number} ({r.type})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#8a8a8a] mb-1">Guest Name (Optional)</label>
              <input
                type="text"
                value={newOrderGuest}
                onChange={(e) => setNewOrderGuest(e.target.value)}
                placeholder="e.g. VIP Guest in Suite"
                className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#252f27] border border-[#e2ddd4] dark:border-[#354337] text-xs text-[#2c332d] dark:text-[#f8f5f0]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#8a8a8a] mb-1">Service Type</label>
              <select
                value={newOrderType}
                onChange={(e) => setNewOrderType(e.target.value as any)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#252f27] border border-[#e2ddd4] dark:border-[#354337] text-xs font-semibold text-[#2c332d] dark:text-[#f8f5f0]"
              >
                <option value="Housekeeping">Housekeeping (Sanitizing / Towels)</option>
                <option value="Restaurant">Restaurant (Dining / Beverage)</option>
                <option value="Laundry">Laundry (Dry Cleaning / Express Press)</option>
                <option value="Spa">Spa & Wellness (Massage / Aroma)</option>
                <option value="Airport Pickup">Airport Pickup / Chauffeur</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#8a8a8a] mb-1">Service Item / Description</label>
              <input
                type="text"
                required
                value={newOrderTitle}
                onChange={(e) => setNewOrderTitle(e.target.value)}
                placeholder="e.g. Deep Suite Sanitization & Fresh Linens"
                className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#252f27] border border-[#e2ddd4] dark:border-[#354337] text-xs text-[#2c332d] dark:text-[#f8f5f0]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#8a8a8a] mb-1">Amount ($ USD)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={newOrderPrice}
                onChange={(e) => setNewOrderPrice(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#252f27] border border-[#e2ddd4] dark:border-[#354337] text-xs font-bold text-[#2c332d] dark:text-[#f8f5f0]"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-3 rounded-xl bg-[#5a6a5d] hover:bg-[#4a554c] text-white font-bold text-xs shadow-md transition cursor-pointer btn-3d glow-sage-btn"
              >
                Dispatch to Department
              </button>
              <button
                type="button"
                onClick={() => setShowNewServiceModal(false)}
                className="py-3 px-4 rounded-xl bg-[#ede8e0] dark:bg-[#283229] hover:bg-[#e2ddd4] text-xs font-bold text-[#2c332d] dark:text-[#f8f5f0] transition cursor-pointer btn-3d"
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
