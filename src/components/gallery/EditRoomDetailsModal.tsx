import React, { useState } from 'react';
import {
  X,
  Save,
  ImagePlus,
  Trash2,
  Star,
  Upload,
  DollarSign,
  BedDouble,
  CheckCircle2
} from 'lucide-react';
import { Room } from '../../types';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';

interface EditRoomDetailsModalProps {
  room: Room;
  onClose: () => void;
  onSaved?: (room: Room) => void;
}

const compressImageFileToDataUrl = (file: File, maxDim = 1000, quality = 0.78): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });

export const EditRoomDetailsModal: React.FC<EditRoomDetailsModalProps> = ({
  room,
  onClose,
  onSaved
}) => {
  const { categories, updateRoomDetails } = useApp();
  const { showToast } = useToast();

  const [type, setType] = useState(room.type);
  const [number, setNumber] = useState(room.number);
  const [category, setCategory] = useState(room.category);
  const [pricePerNight, setPricePerNight] = useState(String(room.pricePerNight));
  const [weekendPrice, setWeekendPrice] = useState(
    String(room.weekendPrice ?? Math.round(room.pricePerNight * 1.15))
  );
  const [holidayPrice, setHolidayPrice] = useState(
    String(room.holidayPrice ?? Math.round(room.pricePerNight * 1.3))
  );
  const [capacity, setCapacity] = useState(String(room.capacity));
  const [floor, setFloor] = useState(String(room.floor));
  const [status, setStatus] = useState<Room['status']>(room.status);
  const [description, setDescription] = useState(room.description || '');
  const [amenitiesText, setAmenitiesText] = useState((room.amenities || []).join(', '));
  const [images, setImages] = useState<string[]>(
    room.images && room.images.length > 0 ? room.images : room.coverImage ? [room.coverImage] : []
  );
  const [coverImage, setCoverImage] = useState<string>(
    room.coverImage || (room.images && room.images[0]) || ''
  );
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleAddImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('data:image/')) {
      showToast('Enter a valid https:// image URL or upload an image file.', 'error');
      return;
    }
    if (images.includes(trimmed)) {
      showToast('That photo is already attached to this room.', 'info');
      return;
    }
    const next = [...images, trimmed];
    setImages(next);
    if (!coverImage) setCoverImage(trimmed);
    setNewImageUrl('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of files.slice(0, 4)) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageFileToDataUrl(file);
        uploaded.push(dataUrl);
      }
      if (uploaded.length > 0) {
        setImages((prev) => [...prev, ...uploaded]);
        if (!coverImage) setCoverImage(uploaded[0]);
        showToast(`Added ${uploaded.length} photo${uploaded.length > 1 ? 's' : ''}.`, 'success');
      }
    } catch {
      showToast('Could not process selected image file.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveImage = (url: string) => {
    const next = images.filter((img) => img !== url);
    setImages(next);
    if (coverImage === url) {
      setCoverImage(next[0] || '');
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number(pricePerNight);
    if (!type.trim() || !number.trim()) {
      showToast('Room title and room number are required.', 'error');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      showToast('Enter a valid nightly price in NGN (0 or higher).', 'error');
      return;
    }
    const parsedWeekend = Number(weekendPrice);
    const parsedHoliday = Number(holidayPrice);
    const parsedCap = Math.max(1, Number(capacity) || 1);
    const parsedFloor = Math.max(1, Number(floor) || 1);
    const amenities = amenitiesText
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);

    const updates: Partial<Omit<Room, 'id' | 'branch'>> = {
      type: type.trim(),
      number: number.trim(),
      category,
      pricePerNight: Math.round(parsedPrice),
      weekendPrice:
        weekendPrice.trim() !== '' && Number.isFinite(parsedWeekend) && parsedWeekend >= 0
          ? Math.round(parsedWeekend)
          : Math.round(parsedPrice * 1.15),
      holidayPrice:
        holidayPrice.trim() !== '' && Number.isFinite(parsedHoliday) && parsedHoliday >= 0
          ? Math.round(parsedHoliday)
          : Math.round(parsedPrice * 1.3),
      capacity: parsedCap,
      floor: parsedFloor,
      status,
      description: description.trim(),
      amenities: amenities.length > 0 ? amenities : room.amenities,
      images: images.length > 0 ? images : room.images,
      coverImage: coverImage || images[0] || room.coverImage
    };

    updateRoomDetails(room.id, updates);
    showToast(`Saved live updates for Room #${number.trim()} (${type.trim()}).`, 'success');
    if (onSaved) onSaved({ ...room, ...updates });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSave}
        className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#1a221c] border border-[#e2ddd4] dark:border-[#354337] shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
      >
        {/* Header */}
        <div className="p-5 border-b border-[#ede8e0] dark:border-[#2c382f] flex items-center justify-between gap-3 bg-[#1b231d] text-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#2c5530] flex items-center justify-center flex-shrink-0">
              <BedDouble className="w-5 h-5 text-[#b7e3bd]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-base truncate">
                Rename Room #{room.number} • Price & Photos
              </h3>
              <p className="text-[11px] text-[#b7e3bd] truncate">
                {room.branch} — changes sync immediately to Manager, Reception & Guests
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto custom-scrollbar">
          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] font-bold text-[#5a6a5d] dark:text-[#cad8ce] uppercase">
                Room Name / Title
              </label>
              <input
                type="text"
                value={type}
                onChange={(e) => setType(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#121813] border border-[#e2ddd4] dark:border-[#354337] text-xs font-semibold text-[#2c332d] dark:text-white focus:outline-none focus:border-[#2c5530]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#5a6a5d] dark:text-[#cad8ce] uppercase">
                Room No.
              </label>
              <input
                type="text"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#121813] border border-[#e2ddd4] dark:border-[#354337] text-xs font-semibold text-[#2c332d] dark:text-white focus:outline-none focus:border-[#2c5530]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="col-span-2 sm:col-span-2 space-y-1">
              <label className="text-[11px] font-bold text-[#5a6a5d] dark:text-[#cad8ce] uppercase">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#121813] border border-[#e2ddd4] dark:border-[#354337] text-xs font-semibold text-[#2c332d] dark:text-white focus:outline-none"
              >
                {Array.from(new Set([room.category, ...categories])).map((cat) => (
                  <option key={cat} value={cat} className="dark:bg-[#1a221c]">
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#5a6a5d] dark:text-[#cad8ce] uppercase">
                Floor
              </label>
              <input
                type="number"
                min={1}
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#121813] border border-[#e2ddd4] dark:border-[#354337] text-xs font-semibold text-[#2c332d] dark:text-white focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#5a6a5d] dark:text-[#cad8ce] uppercase">
                Guests
              </label>
              <input
                type="number"
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#121813] border border-[#e2ddd4] dark:border-[#354337] text-xs font-semibold text-[#2c332d] dark:text-white focus:outline-none"
              />
            </div>
          </div>

          {/* Pricing Block */}
          <div className="p-4 rounded-2xl bg-[#f8f5f0] dark:bg-[#121813] border border-[#e2ddd4] dark:border-[#354337] space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#2c5530] dark:text-[#b7e3bd]">
              <DollarSign className="w-4 h-4" />
              <span>Room Pricing (NGN / Night)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#8a8a8a] uppercase">
                  Standard Rate (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={pricePerNight}
                  onChange={(e) => setPricePerNight(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1a221c] border border-[#e2ddd4] dark:border-[#354337] text-sm font-black text-[#2c5530] dark:text-[#b7e3bd] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#8a8a8a] uppercase">
                  Weekend Rate (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={weekendPrice}
                  onChange={(e) => setWeekendPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1a221c] border border-[#e2ddd4] dark:border-[#354337] text-sm font-bold text-[#2c332d] dark:text-white focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#8a8a8a] uppercase">
                  Holiday Rate (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={holidayPrice}
                  onChange={(e) => setHolidayPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1a221c] border border-[#e2ddd4] dark:border-[#354337] text-sm font-bold text-[#2c332d] dark:text-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Status & Description */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#5a6a5d] dark:text-[#cad8ce] uppercase">
                Availability Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as Room['status'])}
                className="w-full px-3 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#121813] border border-[#e2ddd4] dark:border-[#354337] text-xs font-bold text-[#2c332d] dark:text-white focus:outline-none"
              >
                <option value="available" className="dark:bg-[#1a221c]">Available</option>
                <option value="reserved" className="dark:bg-[#1a221c]">Reserved</option>
                <option value="occupied" className="dark:bg-[#1a221c]">Occupied</option>
                <option value="cleaning" className="dark:bg-[#1a221c]">Cleaning</option>
                <option value="maintenance" className="dark:bg-[#1a221c]">Maintenance</option>
              </select>
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] font-bold text-[#5a6a5d] dark:text-[#cad8ce] uppercase">
                Amenities (comma separated)
              </label>
              <input
                type="text"
                value={amenitiesText}
                onChange={(e) => setAmenitiesText(e.target.value)}
                placeholder="Free Wi-Fi, King Bed, Balcony, Smart TV"
                className="w-full px-3 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#121813] border border-[#e2ddd4] dark:border-[#354337] text-xs text-[#2c332d] dark:text-white focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[#5a6a5d] dark:text-[#cad8ce] uppercase">
              Room Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe suite comfort, views, and included perks..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#121813] border border-[#e2ddd4] dark:border-[#354337] text-xs text-[#2c332d] dark:text-white focus:outline-none resize-none"
            />
          </div>

          {/* Room Photos Manager */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[11px] font-bold text-[#5a6a5d] dark:text-[#cad8ce] uppercase flex items-center gap-1.5">
                <ImagePlus className="w-4 h-4 text-[#2c5530] dark:text-[#b7e3bd]" />
                <span>Room Photos ({images.length})</span>
              </label>

              <label className="px-3 py-1.5 rounded-xl bg-[#2c5530] hover:bg-[#234326] text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Processing...' : 'Upload Photo File'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Add Photo by URL */}
            <div className="flex gap-2">
              <input
                type="url"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="Paste https:// image URL to add another photo..."
                className="flex-1 px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#121813] border border-[#e2ddd4] dark:border-[#354337] text-xs text-[#2c332d] dark:text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-3.5 py-2 rounded-xl bg-[#ede8e0] dark:bg-[#2a362c] hover:bg-[#e2ddd4] text-[#2c332d] dark:text-white text-xs font-bold cursor-pointer"
              >
                Add URL
              </button>
            </div>

            {/* Photos Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {images.map((url, idx) => {
                const isCover = coverImage === url || (!coverImage && idx === 0);
                return (
                  <div
                    key={`${url.slice(0, 32)}-${idx}`}
                    className={`relative rounded-2xl overflow-hidden border-2 aspect-[4/3] bg-black group ${
                      isCover
                        ? 'border-[#2c5530] ring-2 ring-[#2c5530]/30'
                        : 'border-[#e2ddd4] dark:border-[#354337]'
                    }`}
                  >
                    <img src={url} alt={`Room photo ${idx + 1}`} className="w-full h-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/85 to-transparent flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => setCoverImage(url)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                          isCover
                            ? 'bg-[#2c5530] text-[#b7e3bd]'
                            : 'bg-black/60 text-white hover:bg-[#2c5530]'
                        }`}
                      >
                        {isCover ? <CheckCircle2 className="w-3 h-3" /> : <Star className="w-3 h-3" />}
                        <span>{isCover ? 'Cover' : 'Set Cover'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(url)}
                        className="p-1 rounded-lg bg-red-600/85 hover:bg-red-700 text-white cursor-pointer"
                        title="Remove photo"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-[#ede8e0] dark:border-[#2c382f] bg-[#f9f7f4] dark:bg-[#141a15] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-[#ede8e0] dark:bg-[#283229] text-[#2c332d] dark:text-[#ede8e0] text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#2c5530] hover:bg-[#234326] text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-md cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save & Sync Live</span>
          </button>
        </div>
      </form>
    </div>
  );
};
