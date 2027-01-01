import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCcw, 
  BedDouble, Star, 
  Trash2, Image as ImageIcon, Compass, Clock, Layers, Users, MapPin, Edit3, Check, Sparkles 
} from 'lucide-react';
import { Room } from '../../types';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { isSameHotel } from '../../utils/hotelIsolation';

interface PhotoLightboxModalProps {
  room: Room | null;
  initialPhotoIdx?: number;
  onClose: () => void;
  onOpen360Tour?: (room: Room) => void;
  onBookRoom?: (room: Room) => void;
}

export const PhotoLightboxModal: React.FC<PhotoLightboxModalProps> = ({ 
  room, 
  initialPhotoIdx = 0, 
  onClose, 
  onOpen360Tour, 
  onBookRoom 
}) => {
  const { currentRole, activePortal, lockedHotelBranch, formatCurrency, deleteRoomImage, updateRoomMediaAndPricing } = useApp();
  const { showToast } = useToast();
  const [photoIndex, setPhotoIndex] = useState<number>(initialPhotoIdx);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [isEditingDetails, setIsEditingDetails] = useState<boolean>(false);

  // Edit states for Manager & Reception
  const [editPrice, setEditPrice] = useState<number>(room?.pricePerNight || 0);
  const [editWeekendPrice, setEditWeekendPrice] = useState<number>(room?.weekendPrice || 0);
  const [editHolidayPrice, setEditHolidayPrice] = useState<number>(room?.holidayPrice || 0);
  const [editDesc, setEditDesc] = useState<string>(room?.description || '');

  useEffect(() => {
    if (!room) return;
    setPhotoIndex(initialPhotoIdx);
    setEditPrice(room.pricePerNight || 0);
    setEditWeekendPrice(room.weekendPrice || 0);
    setEditHolidayPrice(room.holidayPrice || 0);
    setEditDesc(room.description || '');
    setIsEditingDetails(false);
  }, [room?.id, initialPhotoIdx]);

  if (!room) return null;

  const imagesList = room.images && room.images.length > 0 
    ? room.images 
    : [room.coverImage || 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80'];

  const currentPhoto = imagesList[photoIndex] || imagesList[0];
  const isCover = room.coverImage === currentPhoto;

  const handlePrev = () => {
    setZoomScale(1);
    setPhotoIndex((prev) => (prev - 1 + imagesList.length) % imagesList.length);
  };

  const handleNext = () => {
    setZoomScale(1);
    setPhotoIndex((prev) => (prev + 1) % imagesList.length);
  };

  const handleZoomIn = () => {
    setZoomScale((prev) => Math.min(2.5, prev + 0.3));
  };

  const handleZoomOut = () => {
    setZoomScale((prev) => Math.max(1, prev - 0.3));
  };

  const handleSetCover = () => {
    updateRoomMediaAndPricing({
      roomId: room.id,
      category: room.category,
      pricePerNight: room.pricePerNight,
      images: room.images,
      coverImage: currentPhoto
    });
  };

  const handleDeleteCurrentPhoto = () => {
    if (imagesList.length <= 1) {
      showToast('A room must keep at least one image.', 'error');
      return;
    }
    deleteRoomImage(room.id, currentPhoto);
    setPhotoIndex(0);
  };

  const handleSaveDetailsEdit = () => {
    updateRoomMediaAndPricing({
      roomId: room.id,
      category: room.category,
      pricePerNight: Math.max(0, Number(editPrice) || 0),
      weekendPrice: Math.max(0, Number(editWeekendPrice) || 0),
      holidayPrice: Math.max(0, Number(editHolidayPrice) || 0),
      images: room.images,
      description: editDesc,
      branch: room.branch
    });
    setIsEditingDetails(false);
    showToast('Room pricing and details saved live.', 'success');
  };

  const isStaffOrAdmin =
    (activePortal === 'manager' || activePortal === 'reception' || currentRole === 'manager' || currentRole === 'reception') &&
    isSameHotel(room.branch, lockedHotelBranch);

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/90 backdrop-blur-2xl overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-6xl max-h-[92vh] h-[88vh] bg-[#0c0418] border border-purple-500/30 rounded-3xl overflow-hidden flex flex-col lg:flex-row shadow-2xl text-white select-none my-auto"
        >
          {/* Main Photo Viewing Area (Left) */}
          <div className="relative flex-1 bg-black flex flex-col justify-between overflow-hidden">
            {/* Top Toolbar overlay */}
            <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between p-3 sm:p-4 bg-gradient-to-b from-black/80 via-black/40 to-transparent">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 border border-white/15 text-xs font-semibold backdrop-blur-md">
                <ImageIcon className="w-4 h-4 text-purple-400" />
                <span>Photo {photoIndex + 1} of {imagesList.length}</span>
                {isCover && (
                  <span className="ml-2 text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 hidden sm:inline-block">
                    Cover Image
                  </span>
                )}
              </div>

              {/* Zoom & View Controls */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={handleZoomIn}
                  className="p-2 rounded-xl bg-black/60 hover:bg-white/20 border border-white/15 text-white transition cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={handleZoomOut}
                  className="p-2 rounded-xl bg-black/60 hover:bg-white/20 border border-white/15 text-white transition cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setZoomScale(1)}
                  className="p-2 rounded-xl bg-black/60 hover:bg-white/20 border border-white/15 text-white transition cursor-pointer"
                  title="Reset Zoom"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={onClose}
                  className="lg:hidden px-2.5 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                  title="Exit Lightbox"
                >
                  <X className="w-4 h-4" />
                  <span>Exit</span>
                </button>
              </div>
            </div>

            {/* Photo Viewing Stage */}
            <div className="relative flex-1 flex items-center justify-center p-4 overflow-hidden">
              <motion.img 
                key={currentPhoto}
                src={currentPhoto}
                alt={room.type}
                animate={{ scale: zoomScale }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="max-h-full max-w-full object-contain rounded-xl shadow-2xl transition-all duration-200"
              />

              {/* Prev / Next Arrows */}
              <button
                onClick={handlePrev}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-2xl bg-black/60 hover:bg-purple-600 border border-white/20 text-white shadow-xl transition active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                onClick={handleNext}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-2xl bg-black/60 hover:bg-purple-600 border border-white/20 text-white shadow-xl transition active:scale-95 cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>

            {/* Thumbnail Carousel Bar */}
            <div className="p-3 bg-black/80 backdrop-blur-md border-t border-white/10 flex items-center gap-3 overflow-x-auto custom-scrollbar">
              {imagesList.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setZoomScale(1);
                    setPhotoIndex(idx);
                  }}
                  className={`relative flex-shrink-0 w-16 h-12 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    photoIndex === idx ? 'border-purple-400 scale-105 ring-2 ring-purple-500/50' : 'border-white/20 opacity-50 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Room Details Side Panel (Right) */}
          <div className="w-full lg:w-96 bg-[#0f041a] border-l border-purple-500/20 p-6 flex flex-col justify-between overflow-y-auto custom-scrollbar">
            <div>
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-purple-500/20">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-400/30">
                    {room.category}
                  </span>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                    room.status === 'available' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}>
                    {room.status}
                  </span>
                </div>
                <button 
                  onClick={onClose}
                  className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-xs font-bold transition cursor-pointer"
                  title="Exit Lightbox"
                  aria-label="Exit Lightbox"
                >
                  <X className="w-4 h-4" />
                  <span>Exit</span>
                </button>
              </div>

              {/* Room Name & Specs */}
              <div className="mt-4 space-y-3">
                <h2 className="text-xl font-bold text-white">{room.type}</h2>
                
                <div className="grid grid-cols-2 gap-2 text-xs text-white/70 font-medium">
                  <div className="flex items-center gap-2 bg-white/5 p-2 rounded-xl border border-white/10">
                    <MapPin className="w-4 h-4 text-purple-400" />
                    <span>Room #{room.number}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/5 p-2 rounded-xl border border-white/10">
                    <Layers className="w-4 h-4 text-purple-400" />
                    <span>Floor {room.floor}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/5 p-2 rounded-xl border border-white/10">
                    <Users className="w-4 h-4 text-purple-400" />
                    <span>{room.capacity} Guests Max</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/5 p-2 rounded-xl border border-white/10">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <span>{room.rating} Rating</span>
                  </div>
                </div>

                {/* Price Breakdown Badge */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-900/40 via-indigo-900/30 to-black border border-purple-500/30 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-purple-200">Price per Night:</span>
                    <span className="text-2xl font-black text-white">{formatCurrency(room.pricePerNight)}</span>
                  </div>
                  {room.weekendPrice !== undefined && (
                    <div className="flex justify-between text-xs text-white/70">
                      <span>Weekend Price:</span>
                      <span className="font-semibold text-amber-300">{formatCurrency(room.weekendPrice)}</span>
                    </div>
                  )}
                  {room.holidayPrice !== undefined && (
                    <div className="flex justify-between text-xs text-white/70">
                      <span>Holiday Price:</span>
                      <span className="font-semibold text-pink-300">{formatCurrency(room.holidayPrice)}</span>
                    </div>
                  )}
                </div>

                {/* Description */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white/60 uppercase tracking-wider">Description</span>
                    {isStaffOrAdmin && !isEditingDetails && (
                      <button 
                        onClick={() => setIsEditingDetails(true)}
                        className="text-xs text-purple-300 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit Details
                      </button>
                    )}
                  </div>
                  {isEditingDetails ? (
                    <div className="space-y-3 bg-white/5 p-3 rounded-2xl border border-purple-500/30">
                      <div>
                        <label className="text-[10px] text-white/60 font-semibold">Nightly Price (₦)</label>
                        <input 
                          type="number" 
                          min={0}
                          step="any"
                          value={editPrice}
                          onChange={(e) => setEditPrice(Number(e.target.value))}
                          className="w-full px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-xs text-white"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] text-white/60 font-semibold">Weekend (₦)</label>
                          <input 
                            type="number" 
                            min={0}
                            step="any"
                            value={editWeekendPrice}
                            onChange={(e) => setEditWeekendPrice(Number(e.target.value))}
                            className="w-full px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-white/60 font-semibold">Holiday (₦)</label>
                          <input 
                            type="number" 
                            min={0}
                            step="any"
                            value={editHolidayPrice}
                            onChange={(e) => setEditHolidayPrice(Number(e.target.value))}
                            className="w-full px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-xs text-white"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] text-white/60 font-semibold">Description</label>
                        <textarea
                          rows={3}
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-xs text-white"
                        />
                      </div>
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => setIsEditingDetails(false)}
                          className="px-3 py-1 rounded-xl bg-white/10 text-xs text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleSaveDetailsEdit}
                          className="px-3 py-1 rounded-xl bg-purple-600 text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Save Changes
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-white/80 leading-relaxed bg-white/5 p-3 rounded-2xl border border-white/10">
                      {room.description}
                    </p>
                  )}
                </div>

                {/* Amenities Chips */}
                <div>
                  <span className="text-xs font-bold text-white/60 uppercase tracking-wider block mb-2">Amenities</span>
                  <div className="flex flex-wrap gap-1.5">
                    {room.amenities.map((a, i) => (
                      <span key={i} className="text-[11px] px-2.5 py-1 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-200">
                        {a}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Last Updated info */}
                <div className="flex items-center gap-1.5 text-[10px] text-white/40 pt-2 border-t border-white/10">
                  <Clock className="w-3 h-3 text-purple-400" />
                  <span>Last Updated: {room.lastUpdated || '2026-07-22'}</span>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="mt-6 pt-4 border-t border-purple-500/20 space-y-2">
              {/* 360 Tour Launcher */}
              {onOpen360Tour && (
                <button
                  onClick={() => onOpen360Tour(room)}
                  className="w-full py-2.5 px-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-purple-400/30 text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-purple-300 animate-pulse" />
                  <span>Interactive 360° Virtual Room Tour</span>
                </button>
              )}

              {/* Book Room Button for Guest */}
              {currentRole === 'guest' && onBookRoom && (
                <button
                  onClick={() => onBookRoom(room)}
                  className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-extrabold text-xs shadow-lg shadow-purple-900/40 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <BedDouble className="w-4 h-4" />
                  <span>Reserve Room Now ({formatCurrency(room.pricePerNight)}/night)</span>
                </button>
              )}

              {/* Staff / Admin Image Management Controls */}
              {isStaffOrAdmin && (
                <div className="pt-2 border-t border-white/10 space-y-2">
                  <div className="flex gap-2">
                    {!isCover && (
                      <button
                        onClick={handleSetCover}
                        className="flex-1 py-2 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Set as Cover Photo
                      </button>
                    )}
                    <button
                      onClick={handleDeleteCurrentPhoto}
                      className="py-2 px-3 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-300 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                      title="Delete this photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Photo</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-white/10 flex justify-end">
                <button
                  onClick={onClose}
                  className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Exit Details</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
