import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Search, ArrowUpDown, Compass, Upload, History, 
  Tags, Star, Image as ImageIcon, Eye, 
  CheckCircle2, LogIn, LogOut, CreditCard, 
  Building2, Pencil, LayoutGrid, Images, ChevronLeft, ChevronRight, X
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HotelGalleryImage, Room } from '../../types';
import { isSameHotel } from '../../utils/hotelIsolation';
import { buildGlobalSampleGallery } from '../../data/hotelRoomsSeed';
import { PhotoLightboxModal } from './PhotoLightboxModal';
import { Tour360ViewerModal } from './Tour360ViewerModal';
import { UploadRoomImagesModal } from './UploadRoomImagesModal';
import { UploadHistoryModal } from './UploadHistoryModal';
import { ManageCategoriesModal } from './ManageCategoriesModal';
import { EditRoomDetailsModal } from './EditRoomDetailsModal';
import { GuestBookingRequestModal } from '../guest/GuestBookingRequestModal';
import { useBackHandler } from '../../hooks/useBackNavigation';

interface RoomGalleryViewProps {
  onBookRoom?: (room: Room) => void;
  onRequestGuestBooking?: (room: Room) => void;
  onRequestSelectHotel?: () => void;
}

export const RoomGalleryView: React.FC<RoomGalleryViewProps> = ({
  onBookRoom,
  onRequestGuestBooking,
  onRequestSelectHotel
}) => {
  const { 
    rooms, branches, currentRole, activePortal, categories, formatCurrency,
    selectedBranch, lockedHotelBranch,
    liveCheckInRoom, liveCheckOutRoom
  } = useApp();

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<'All' | 'available' | 'occupied' | 'checked_in'>('All');
  const [guestHotelFilter, setGuestHotelFilter] = useState<string>('All');
  const [sortOrder, setSortOrder] = useState<'default' | 'lowest_price' | 'highest_price'>('default');
  const [viewMode, setViewMode] = useState<'rooms' | 'photos'>('rooms');
  const [selectedGalleryCategory, setSelectedGalleryCategory] = useState<string>('All');
  const [activeGalleryIdx, setActiveGalleryIdx] = useState<number | null>(null);

  // Modal active states
  const [activeLightboxRoom, setActiveLightboxRoom] = useState<Room | null>(null);
  const [active360TourRoom, setActive360TourRoom] = useState<Room | null>(null);
  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [uploadCategoryTarget, setUploadCategoryTarget] = useState<string | undefined>(undefined);
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);
  const [showCategoriesModal, setShowCategoriesModal] = useState<boolean>(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);

  // Guest booking request modal (8-field form routed to owning hotel's Reception)
  const [guestActionRoom, setGuestActionRoom] = useState<Room | null>(null);
  const [paymentSuccessToast, setPaymentSuccessToast] = useState<string | null>(null);

  useBackHandler(activeGalleryIdx !== null, () => setActiveGalleryIdx(null), 'gallery-photo-lightbox');
  useBackHandler(Boolean(activeLightboxRoom), () => setActiveLightboxRoom(null), 'room-lightbox');
  useBackHandler(Boolean(active360TourRoom), () => setActive360TourRoom(null), 'room-360');
  useBackHandler(showUploadModal, () => setShowUploadModal(false), 'room-upload');
  useBackHandler(showHistoryModal, () => setShowHistoryModal(false), 'room-history');
  useBackHandler(showCategoriesModal, () => setShowCategoriesModal(false), 'room-categories');
  useBackHandler(Boolean(editingRoom), () => setEditingRoom(null), 'room-edit');

  const activeHotels = (branches || []).filter(b => b.status === 'active');
  const isGuest = activePortal === 'user' || currentRole === 'guest';
  const isAdmin = activePortal === 'super_admin' || currentRole === 'admin';
  const isManager = !isAdmin && (activePortal === 'manager' || currentRole === 'manager');
  const isReception = !isAdmin && !isManager && (activePortal === 'reception' || currentRole === 'reception');

  // Strict Upload & Edit Permissions:
  // - Super Admin: CANNOT upload images, services, or edit hotel pricing/names
  // - Manager & Reception: EXCLUSIVELY can upload images, rename rooms, and set any price for their own hotel
  const canUploadImages = isManager || isReception;
  const canEditRooms = isManager || isReception;
  const canManageCategories = isManager || isReception;
  const canViewUploadHistory = isManager || isReception;
  const canOperateCheckInOut = isManager || isReception;

  const effectiveBranch = isAdmin
    ? selectedBranch
    : isGuest
    ? (guestHotelFilter === 'All' ? 'All Branches' : guestHotelFilter)
    : lockedHotelBranch || selectedBranch;

  // Global Gallery for Users / Guests (shows every room across all registered hotels)
  // Manager & Reception remain strictly isolated to their own hotel.
  const hotelRooms = isGuest
    ? guestHotelFilter === 'All'
      ? rooms.filter(r => !r.branch || activeHotels.length === 0 || activeHotels.some(h => isSameHotel(h.name, r.branch)))
      : rooms.filter(r => isSameHotel(r.branch, guestHotelFilter))
    : isAdmin && (!effectiveBranch || effectiveBranch === 'All Branches')
    ? rooms
    : effectiveBranch
    ? rooms.filter(room => isSameHotel(room.branch, effectiveBranch))
    : [];

  // Filter rooms within the isolated hotel room pool
  let filtered = hotelRooms.filter(room => {
    const matchesSearch = 
      room.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      room.number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      room.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      room.amenities.some(a => a.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCat = selectedCategory === 'All' || room.category === selectedCategory;
    
    let matchesStatus = true;
    if (selectedStatus === 'available') {
      matchesStatus = room.status === 'available' && room.checkInStatus !== 'checked_in';
    } else if (selectedStatus === 'occupied') {
      matchesStatus = room.status === 'occupied' || room.checkInStatus === 'checked_in';
    } else if (selectedStatus === 'checked_in') {
      matchesStatus = room.checkInStatus === 'checked_in';
    }

    return matchesSearch && matchesCat && matchesStatus;
  });

  // Sort rooms
  if (sortOrder === 'lowest_price') {
    filtered = [...filtered].sort((a, b) => a.pricePerNight - b.pricePerNight);
  } else if (sortOrder === 'highest_price') {
    filtered = [...filtered].sort((a, b) => b.pricePerNight - a.pricePerNight);
  }

  // Build scoped hotel gallery showcase (10 distinct sample images per registered hotel + custom uploaded photos)
  const galleryBranches = useMemo(() => {
    const source = isGuest ? activeHotels : branches || [];
    if (isGuest) {
      return guestHotelFilter === 'All'
        ? source
        : source.filter(b => isSameHotel(b.name, guestHotelFilter));
    }
    if (isAdmin && (!effectiveBranch || effectiveBranch === 'All Branches')) {
      return source;
    }
    return effectiveBranch ? source.filter(b => isSameHotel(b.name, effectiveBranch)) : [];
  }, [isGuest, isAdmin, activeHotels, branches, guestHotelFilter, effectiveBranch]);

  const showcaseGallery = useMemo<HotelGalleryImage[]>(
    () => buildGlobalSampleGallery(galleryBranches, hotelRooms),
    [galleryBranches, hotelRooms]
  );

  const galleryCategories = useMemo(
    () => Array.from(new Set(showcaseGallery.map(item => item.category))),
    [showcaseGallery]
  );

  const filteredGallery = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return showcaseGallery.filter(item => {
      const matchesCat =
        selectedGalleryCategory === 'All' || item.category === selectedGalleryCategory;
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.branch.toLowerCase().includes(q) ||
        item.caption.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [showcaseGallery, selectedGalleryCategory, searchQuery]);

  const totalRoomPhotos = useMemo(
    () => hotelRooms.reduce((sum, r) => sum + (r.images?.length || 1), 0),
    [hotelRooms]
  );

  useEffect(() => {
    if (activeGalleryIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveGalleryIdx(null);
      else if (e.key === 'ArrowRight') {
        setActiveGalleryIdx(prev =>
          prev === null || filteredGallery.length === 0 ? null : (prev + 1) % filteredGallery.length
        );
      } else if (e.key === 'ArrowLeft') {
        setActiveGalleryIdx(prev =>
          prev === null || filteredGallery.length === 0
            ? null
            : (prev - 1 + filteredGallery.length) % filteredGallery.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeGalleryIdx, filteredGallery.length]);

  const activeGalleryPhoto =
    activeGalleryIdx !== null ? filteredGallery[activeGalleryIdx] || null : null;

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#1b231d] text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-[#2d3a30]">
        <div className="relative z-10 space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2c5530]/80 border border-[#3e7544] text-[#b7e3bd] text-xs font-bold uppercase tracking-wider">
            <Compass className="w-3.5 h-3.5 text-[#b7e3bd]" />
            <span>{isGuest && guestHotelFilter === 'All' ? 'All Registered Hotels (Global)' : effectiveBranch && effectiveBranch !== 'All Branches' ? effectiveBranch : 'All Registered Hotels'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f8f5f0]">
            {isGuest ? 'Global Room Gallery & 360° Tours' : effectiveBranch && effectiveBranch !== 'All Branches' ? 'Hotel Room Gallery & 360° Tours' : 'Global Room Gallery & 360° Tours'}
          </h1>
          <p className="text-xs sm:text-sm text-[#a19b8f] leading-relaxed">
            {isGuest
              ? 'Browse every room and photo across all registered hotels. When you book a room, your booking form goes directly to the hotel that owns it.'
              : isAdmin
              ? 'Read-only gallery preview across hotels. Image uploads are handled exclusively by Hotel Managers and Reception staff.'
              : isReception
              ? 'Rename rooms, set any price you want, and upload photos strictly to your assigned hotel database.'
              : 'Rename rooms, set custom pricing, and upload photos. All changes save strictly to your hotel database.'}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-bold text-[#cad8ce]">
            <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15">
              {galleryBranches.length} {galleryBranches.length === 1 ? 'Hotel' : 'Hotels'}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15">
              {hotelRooms.length} Rooms
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#2c5530]/60 border border-[#3e7544] text-[#b7e3bd]">
              {showcaseGallery.length} Showcase Photos • {totalRoomPhotos} Room Photos
            </span>
          </div>
        </div>

        {/* Action Buttons — strictly enforced per role */}
        {canUploadImages && (
          <div className="relative z-10 flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setUploadCategoryTarget(undefined);
                setShowUploadModal(true);
              }}
              className="px-4 py-2.5 rounded-2xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-xs shadow-md flex items-center gap-2 transition cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Room Photos</span>
            </button>
            {canViewUploadHistory && (
              <button
                onClick={() => setShowHistoryModal(true)}
                className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-[#ede8e0] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                title="View Upload History & Approval Logs"
              >
                <History className="w-4 h-4 text-[#cad8ce]" />
                <span className="hidden sm:inline">Upload History</span>
              </button>
            )}
            {canManageCategories && (
              <button
                onClick={() => setShowCategoriesModal(true)}
                className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-[#ede8e0] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                title="Manage Room Categories"
              >
                <Tags className="w-4 h-4 text-[#cad8ce]" />
                <span className="hidden sm:inline">Categories</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Success Notification */}
      {paymentSuccessToast && (
        <div className="p-4 rounded-2xl bg-[#2c5530] text-white text-xs font-bold flex items-center gap-2 shadow-lg animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-[#b7e3bd]" />
          <span>{paymentSuccessToast}</span>
        </div>
      )}

      {/* Gallery Filter & Search Control Panel */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a8a8a]" />
            <input
              type="text"
              placeholder="Search by room type, number, category, or amenities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] text-xs text-[#2c332d] dark:text-[#f8f5f0] placeholder-[#8a8a8a] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Toggle: Rooms vs Global Photo Showcase */}
            <div className="flex items-center gap-1 bg-[#f8f5f0] dark:bg-[#181f19] p-1 rounded-2xl border border-[#e2ddd4] dark:border-[#354337] text-xs font-medium">
              <button
                onClick={() => setViewMode('rooms')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === 'rooms'
                    ? 'bg-[#2c5530] text-white shadow-xs'
                    : 'text-[#5a6a5d] dark:text-[#cad8ce] hover:text-[#2c332d]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Rooms ({filtered.length})</span>
              </button>
              <button
                onClick={() => setViewMode('photos')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === 'photos'
                    ? 'bg-[#2c5530] text-white shadow-xs'
                    : 'text-[#5a6a5d] dark:text-[#cad8ce] hover:text-[#2c332d]'
                }`}
              >
                <Images className="w-3.5 h-3.5" />
                <span>Photos ({showcaseGallery.length})</span>
              </button>
            </div>

            {/* Global Gallery Hotel Filter (Guests only) */}
            {isGuest && (
              <div className="flex items-center gap-2 bg-[#f8f5f0] dark:bg-[#181f19] px-3 py-2 rounded-2xl border border-[#e2ddd4] dark:border-[#354337] text-xs font-medium">
                <Building2 className="w-4 h-4 text-[#15803d]" />
                <select
                  aria-label="Filter gallery by hotel"
                  value={guestHotelFilter}
                  onChange={e => setGuestHotelFilter(e.target.value)}
                  className="bg-transparent text-[#2c332d] dark:text-[#f8f5f0] text-xs font-bold focus:outline-none cursor-pointer"
                >
                  <option value="All" className="dark:bg-[#212922]">All Hotels ({activeHotels.length})</option>
                  {activeHotels.map(h => (
                    <option key={h.id} value={h.name} className="dark:bg-[#212922]">
                      {h.name} ({h.city})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Availability Filter (Rooms mode only) */}
            {viewMode === 'rooms' && (
              <div className="flex items-center gap-1 bg-[#f8f5f0] dark:bg-[#181f19] p-1 rounded-2xl border border-[#e2ddd4] dark:border-[#354337] text-xs font-medium">
                <span className="text-[#8a8a8a] px-2 text-[11px]">Live Status:</span>
                {(['All', 'available', 'occupied', 'checked_in'] as const).map(st => (
                  <button
                    key={st}
                    onClick={() => setSelectedStatus(st)}
                    className={`px-3 py-1 rounded-xl text-xs capitalize transition cursor-pointer ${
                      selectedStatus === st
                        ? 'bg-[#2c5530] text-white font-bold shadow-xs'
                        : 'text-[#5a6a5d] dark:text-[#cad8ce] hover:text-[#2c332d]'
                    }`}
                  >
                    {st === 'checked_in' ? 'Live In-House' : st}
                  </button>
                ))}
              </div>
            )}

            {/* Price Sorting Dropdown (Rooms mode only) */}
            {viewMode === 'rooms' && (
              <div className="flex items-center gap-2 bg-[#f8f5f0] dark:bg-[#181f19] px-3 py-2 rounded-2xl border border-[#e2ddd4] dark:border-[#354337] text-xs font-medium">
                <ArrowUpDown className="w-4 h-4 text-[#5a6a5d]" />
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as any)}
                  className="bg-transparent text-[#2c332d] dark:text-[#f8f5f0] text-xs font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="default" className="dark:bg-[#212922]">Default Sort</option>
                  <option value="lowest_price" className="dark:bg-[#212922]">Lowest Price First</option>
                  <option value="highest_price" className="dark:bg-[#212922]">Highest Price First</option>
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Category Tabs */}
        {viewMode === 'rooms' ? (
          <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pt-2 border-t border-[#ede8e0] dark:border-[#2b362d] pb-1">
            <button
              onClick={() => setSelectedCategory('All')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-[#2c5530] text-white shadow-xs'
                  : 'bg-[#f8f5f0] dark:bg-[#181f19] text-[#5a6a5d] dark:text-[#cad8ce]'
              }`}
            >
              All Categories ({hotelRooms.length})
            </button>
            {categories.map((cat) => {
              const count = hotelRooms.filter(r => r.category === cat).length;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#2c5530] text-white font-bold shadow-xs'
                      : 'bg-[#f8f5f0] dark:bg-[#181f19] text-[#5a6a5d] dark:text-[#cad8ce]'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pt-2 border-t border-[#ede8e0] dark:border-[#2b362d] pb-1">
            <button
              onClick={() => setSelectedGalleryCategory('All')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                selectedGalleryCategory === 'All'
                  ? 'bg-[#2c5530] text-white shadow-xs'
                  : 'bg-[#f8f5f0] dark:bg-[#181f19] text-[#5a6a5d] dark:text-[#cad8ce]'
              }`}
            >
              All Photos ({showcaseGallery.length})
            </button>
            {galleryCategories.map((cat) => {
              const count = showcaseGallery.filter(item => item.category === cat).length;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedGalleryCategory(cat)}
                  className={`px-4 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    selectedGalleryCategory === cat
                      ? 'bg-[#2c5530] text-white font-bold shadow-xs'
                      : 'bg-[#f8f5f0] dark:bg-[#181f19] text-[#5a6a5d] dark:text-[#cad8ce]'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Global Photo Showcase Grid */}
      {viewMode === 'photos' ? (
        filteredGallery.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] space-y-3">
            <ImageIcon className="w-12 h-12 mx-auto text-[#8a8a8a]" />
            <h3 className="text-base font-bold text-[#2c332d] dark:text-[#f8f5f0]">No gallery photos matched your criteria</h3>
            <p className="text-xs text-[#8a8a8a]">Try selecting another hotel or category filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredGallery.map((item, idx) => (
              <motion.button
                key={item.id}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.02, 0.24) }}
                onClick={() => setActiveGalleryIdx(idx)}
                className="group text-left rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col"
              >
                <div className="relative h-52 w-full overflow-hidden bg-black">
                  <img
                    src={item.imageUrl}
                    alt={`${item.title} — ${item.branch}`}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/20 text-white text-[10px] font-bold uppercase tracking-wider">
                      {item.category}
                    </span>
                    <span className="p-1.5 rounded-full bg-black/60 text-white/90 opacity-0 group-hover:opacity-100 transition">
                      <Eye className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3">
                    <h3 className="text-sm font-extrabold text-white leading-snug line-clamp-1">
                      {item.title}
                    </h3>
                    <span className="text-[11px] font-semibold text-[#b7e3bd] line-clamp-1">
                      {item.branch.split('(')[0].trim()}
                    </span>
                  </div>
                </div>
                <div className="p-3.5">
                  <p className="text-[11px] text-[#5a6a5d] dark:text-[#cad8ce] line-clamp-2 leading-relaxed">
                    {item.caption}
                  </p>
                </div>
              </motion.button>
            ))}
          </div>
        )
      ) : null}

      {/* Room Photo Cards Grid with Live Sync Indicators */}
      {viewMode === 'rooms' && (
        filtered.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] space-y-3">
          <ImageIcon className="w-12 h-12 mx-auto text-[#8a8a8a]" />
          <h3 className="text-base font-bold text-[#2c332d] dark:text-[#f8f5f0]">No rooms matched your criteria</h3>
          <p className="text-xs text-[#8a8a8a]">Try changing the branch or category filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((room) => {
            const displayCover = room.coverImage || (room.images && room.images[0]) || 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80';
            const photoCount = room.images ? room.images.length : 1;
            const isLiveCheckedIn = room.checkInStatus === 'checked_in';

            return (
              <motion.div
                key={room.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="group rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Photo Container */}
                  <div className="relative h-56 w-full overflow-hidden bg-black">
                    <img 
                      src={displayCover} 
                      alt={room.type} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/40" />

                    {/* TOP BADGES: CATEGORY & REAL LIVE INDICATOR */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                      <span className="px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/20 text-white text-[10px] font-bold uppercase tracking-wider">
                        {room.category}
                      </span>

                      {/* Real Live Indicator Badge */}
                      <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-md flex items-center gap-1.5 shadow-md ${
                        isLiveCheckedIn
                          ? 'bg-red-600/90 text-white border border-red-400 animate-pulse'
                          : room.status === 'available'
                          ? 'bg-[#2c5530]/90 text-[#b7e3bd] border border-[#3e7544]'
                          : 'bg-[#c97c5d]/90 text-white border border-amber-300'
                      }`}>
                        <span className={`w-2 h-2 rounded-full ${
                          isLiveCheckedIn ? 'bg-white animate-ping' : room.status === 'available' ? 'bg-[#b7e3bd]' : 'bg-white'
                        }`} />
                        {isLiveCheckedIn ? 'LIVE CHECKED-IN' : room.status === 'available' ? 'AVAILABLE' : 'RESERVED'}
                      </span>
                    </div>

                    {/* BOTTOM BADGES ON IMAGE */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs">
                      {/* Photo Count badge */}
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/20 text-[11px] font-semibold">
                        <ImageIcon className="w-3.5 h-3.5 text-[#b7e3bd]" />
                        <span>{photoCount} Photos</span>
                      </div>

                      {/* 360 Tour Badge */}
                      {room.tour360Url && (
                        <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2c5530]/90 backdrop-blur-md border border-[#3e7544] text-[10px] font-extrabold uppercase tracking-wider text-white shadow-lg">
                          <Compass className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '10s' }} />
                          <span>360° Virtual Tour</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Details Body */}
                  <div className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0] leading-snug">
                          {room.type}
                        </h3>
                        <p className="text-xs text-[#8a8a8a]">
                          Room #{room.number} • Floor {room.floor} • Capacity {room.capacity} Guests
                        </p>
                        <span className="text-[10px] text-[#2c5530] dark:text-[#b7e3bd] font-bold block mt-0.5">
                          🏢 {room.branch ? room.branch.split('(')[0] : 'Grand Victoria'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[#c97c5d] text-xs font-bold bg-[#c97c5d]/10 px-2 py-1 rounded-xl">
                        <Star className="w-3.5 h-3.5 fill-[#c97c5d]" />
                        <span>{room.rating}</span>
                      </div>
                    </div>

                    {/* Current occupant details if checked in */}
                    {room.currentGuestName && isLiveCheckedIn && (
                      <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs">
                        <span className="font-bold text-red-700 dark:text-red-300 block">Occupant: {room.currentGuestName}</span>
                        <span className="text-[10px] text-red-600 dark:text-red-400">Checked In: {room.checkInDate || 'Today'}</span>
                      </div>
                    )}

                    {/* Price Tag Row (Naira Default) */}
                    <div className="p-3.5 rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] border border-[#ede8e0] dark:border-[#334235] flex items-baseline justify-between">
                      <div>
                        <span className="text-[10px] text-[#8a8a8a] uppercase tracking-wider block font-semibold">Base Rate / Night</span>
                        <span className="text-xl font-extrabold text-[#2c5530] dark:text-[#b7e3bd]">
                          {formatCurrency(room.pricePerNight)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-[#c97c5d] block">
                          Weekend: {formatCurrency(room.weekendPrice || room.pricePerNight * 1.2)}
                        </span>
                      </div>
                    </div>

                    {/* Amenities chips */}
                    <div className="flex flex-wrap gap-1">
                      {room.amenities.slice(0, 3).map((a, i) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 rounded-lg bg-[#ede8e0] dark:bg-[#2e3b31] text-[#2c332d] dark:text-[#ede8e0] font-medium">
                          {a}
                        </span>
                      ))}
                      {room.amenities.length > 3 && (
                        <span className="text-[10px] px-2 py-0.5 rounded-lg bg-[#ede8e0] dark:bg-[#2e3b31] text-[#8a8a8a]">
                          +{room.amenities.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons according to Role */}
                <div className="p-5 pt-0 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setActiveLightboxRoom(room)}
                      className="py-2 px-3 rounded-xl bg-[#ede8e0] dark:bg-[#283229] hover:bg-[#e2ddd4] text-[#2c332d] dark:text-[#ede8e0] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Photos</span>
                    </button>

                    {room.tour360Url ? (
                      <button
                        onClick={() => setActive360TourRoom(room)}
                        className="py-2 px-3 rounded-xl bg-[#2c5530]/15 hover:bg-[#2c5530]/25 text-[#2c5530] dark:text-[#b7e3bd] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>360° Tour</span>
                      </button>
                    ) : (
                      <div />
                    )}
                  </div>

                  {/* Operational triggers strictly for Manager & Reception (NO Super Admin uploads) */}
                  {canOperateCheckInOut && (
                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#ede8e0] dark:border-[#2b362d]">
                      {!isLiveCheckedIn ? (
                        <button
                          onClick={() => liveCheckInRoom(room.id, 'VIP In-House Guest')}
                          className="py-2 px-3 rounded-xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                        >
                          <LogIn className="w-3.5 h-3.5" /> Live Check-In
                        </button>
                      ) : (
                        <button
                          onClick={() => liveCheckOutRoom(room.id)}
                          className="py-2 px-3 rounded-xl bg-[#c97c5d] hover:bg-[#b56b4d] text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                        >
                          <LogOut className="w-3.5 h-3.5" /> Live Check-Out
                        </button>
                      )}

                      {canUploadImages && (
                        <button
                          onClick={() => {
                            setUploadCategoryTarget(room.category);
                            setShowUploadModal(true);
                          }}
                          className="py-2 px-3 rounded-xl bg-[#ede8e0] dark:bg-[#283229] text-[#2c332d] dark:text-[#ede8e0] font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" /> Upload Image
                        </button>
                      )}

                      {canEditRooms && (
                        <button
                          onClick={() => setEditingRoom(room)}
                          className="col-span-2 py-2 px-3 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Rename, Edit Price & Photos</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Guest Booking Request trigger (sends 8-field form to owning hotel's Reception) */}
                  {isGuest && (
                    <button
                      onClick={() => {
                        if (onRequestGuestBooking) {
                          onRequestGuestBooking(room);
                        } else {
                          setGuestActionRoom(room);
                        }
                      }}
                      className="w-full py-2.5 px-4 rounded-2xl bg-[#15803d] hover:bg-[#166534] text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Book This Room ({formatCurrency(room.pricePerNight)}/night)</span>
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
        )
      )}

      {/* Full-Screen Global Photo Lightbox */}
      {activeGalleryPhoto && activeGalleryIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6"
          onClick={e => {
            if (e.target === e.currentTarget) setActiveGalleryIdx(null);
          }}
        >
          <div className="relative w-full max-w-5xl bg-[#111713] border border-[#2d3a30] rounded-3xl overflow-hidden shadow-2xl text-white">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-bold text-[#b7e3bd]">
                  <span>{activeGalleryIdx + 1} / {filteredGallery.length}</span>
                  <span>•</span>
                  <span className="truncate">{activeGalleryPhoto.branch}</span>
                </div>
                <h3 className="text-sm sm:text-base font-extrabold truncate">
                  {activeGalleryPhoto.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveGalleryIdx(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                aria-label="Close photo preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative bg-black flex items-center justify-center h-[52vh] sm:h-[62vh]">
              <img
                src={activeGalleryPhoto.imageUrl}
                alt={activeGalleryPhoto.title}
                className="max-h-full max-w-full object-contain"
              />
              {filteredGallery.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveGalleryIdx(
                        (activeGalleryIdx - 1 + filteredGallery.length) % filteredGallery.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-2xl bg-black/70 hover:bg-[#2c5530] border border-white/20 text-white transition cursor-pointer"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveGalleryIdx((activeGalleryIdx + 1) % filteredGallery.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-2xl bg-black/70 hover:bg-[#2c5530] border border-white/20 text-white transition cursor-pointer"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/10">
              <div className="space-y-1 min-w-0">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#2c5530]/60 text-[#b7e3bd] text-[10px] font-bold uppercase tracking-wider">
                  {activeGalleryPhoto.category}
                </span>
                <p className="text-xs text-[#cad8ce] leading-relaxed">
                  {activeGalleryPhoto.caption}
                </p>
              </div>
              {isGuest && (
                <button
                  type="button"
                  onClick={() => {
                    setGuestHotelFilter(activeGalleryPhoto.branch);
                    setActiveGalleryIdx(null);
                    setViewMode('rooms');
                  }}
                  className="shrink-0 px-4 py-2.5 rounded-2xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-bold transition cursor-pointer"
                >
                  View Hotel Rooms
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: GUEST 8-FIELD BOOKING REQUEST FORM */}
      <GuestBookingRequestModal
        room={guestActionRoom}
        onClose={() => setGuestActionRoom(null)}
        onSubmitted={(bookingId, owningHotel) => {
          setPaymentSuccessToast(`Booking Request ${bookingId} sent to ${owningHotel} Reception! Check My Reservations.`);
          setTimeout(() => setPaymentSuccessToast(null), 5000);
        }}
      />

      {/* MODALS */}
      {/* Lightbox Photo Viewer Modal */}
      {activeLightboxRoom && (
        <PhotoLightboxModal
          room={activeLightboxRoom}
          onClose={() => setActiveLightboxRoom(null)}
          onOpen360Tour={(r) => {
            setActiveLightboxRoom(null);
            setActive360TourRoom(r);
          }}
          onBookRoom={(r) => {
            setActiveLightboxRoom(null);
            if (onRequestGuestBooking) onRequestGuestBooking(r);
            else if (onBookRoom) onBookRoom(r);
            else setGuestActionRoom(r);
          }}
        />
      )}

      {/* 360 Virtual Tour Modal */}
      {active360TourRoom && (
        <Tour360ViewerModal
          room={active360TourRoom}
          onClose={() => setActive360TourRoom(null)}
          onBookRoom={(r) => {
            setActive360TourRoom(null);
            if (onRequestGuestBooking) onRequestGuestBooking(r);
            else if (onBookRoom) onBookRoom(r);
            else setGuestActionRoom(r);
          }}
        />
      )}

      {/* Upload Workflow Modal (Manager & Reception only — never Super Admin) */}
      {showUploadModal && canUploadImages && (
        <UploadRoomImagesModal
          preselectedCategory={uploadCategoryTarget}
          targetBranch={effectiveBranch && effectiveBranch !== 'All Branches' ? effectiveBranch : undefined}
          onClose={() => setShowUploadModal(false)}
        />
      )}

      {/* Upload History Modal (Manager only) */}
      {showHistoryModal && canViewUploadHistory && (
        <UploadHistoryModal
          onClose={() => setShowHistoryModal(false)}
        />
      )}

      {/* Manage Categories Modal (Manager only) */}
      {showCategoriesModal && canManageCategories && (
        <ManageCategoriesModal
          onClose={() => setShowCategoriesModal(false)}
        />
      )}

      {/* Edit Room Name, Price, Details & Photos Modal (Manager & Reception of owning hotel ONLY) */}
      {editingRoom && canEditRooms && (
        <EditRoomDetailsModal
          room={editingRoom}
          onClose={() => setEditingRoom(null)}
          onSaved={(updated) => {
            setPaymentSuccessToast(`Room #${updated.number} (${updated.type}) updated to ₦${updated.pricePerNight.toLocaleString()}/night. Synced live.`);
            setTimeout(() => setPaymentSuccessToast(null), 5000);
          }}
        />
      )}
    </div>
  );
};
