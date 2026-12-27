import React, { useState } from 'react';
import { 
  BedDouble, DollarSign, Image as ImageIcon, Edit3, 
  Check, Plus, Trash2, Eye, Compass, Star, Upload, Save, X
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Room } from '../../types';

export const AdminRoomMaster: React.FC = () => {
  const { rooms, updateRoomMediaAndPricing, addRoom, deleteRoom, formatCurrency, selectedBranch } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Edit form state
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editWeekendPrice, setEditWeekendPrice] = useState<number>(0);
  const [editHolidayPrice, setEditHolidayPrice] = useState<number>(0);
  const [editCoverImage, setEditCoverImage] = useState<string>('');
  const [editTour360Url, setEditTour360Url] = useState<string>('');
  const [editDescription, setEditDescription] = useState<string>('');
  const [editAmenities, setEditAmenities] = useState<string[]>([]);
  const [newAmenityInput, setNewAmenityInput] = useState<string>('');
  const [editImages, setEditImages] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState<string>('');

  // Add room form state
  const [addForm, setAddForm] = useState({
    number: '',
    type: '',
    category: 'Deluxe Room',
    branch: 'M2 Grand Victoria (Lagos Island)',
    pricePerNight: 350000,
    weekendPrice: 420000,
    holidayPrice: 500000,
    capacity: 2,
    floor: 2,
    coverImage: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80',
    tour360Url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=2000&q=80',
    description: 'Ultra-luxurious suite featuring handcrafted mahogany furnishings, marble en-suite bathroom, and panoramic city vistas.',
    amenities: ['King Bed', 'Marble Bath', 'Fast WiFi', 'Smart TV', 'Balcony']
  });

  const handleStartEdit = (room: Room) => {
    setEditingRoom(room);
    setEditPrice(room.pricePerNight);
    setEditWeekendPrice(room.weekendPrice || Math.round(room.pricePerNight * 1.2));
    setEditHolidayPrice(room.holidayPrice || Math.round(room.pricePerNight * 1.4));
    setEditCoverImage(room.coverImage || room.images[0]);
    setEditTour360Url(room.tour360Url || '');
    setEditDescription(room.description || '');
    setEditAmenities([...room.amenities]);
    setEditImages([...room.images]);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;

    updateRoomMediaAndPricing({
      roomId: editingRoom.id,
      category: editingRoom.category,
      pricePerNight: Number(editPrice),
      images: editImages.length > 0 ? editImages : editingRoom.images,
      coverImage: editCoverImage,
      tour360Url: editTour360Url
    });

    setEditingRoom(null);
  };

  const handleAddAmenity = () => {
    if (!newAmenityInput.trim()) return;
    if (!editAmenities.includes(newAmenityInput.trim())) {
      setEditAmenities([...editAmenities, newAmenityInput.trim()]);
    }
    setNewAmenityInput('');
  };

  const handleRemoveAmenity = (item: string) => {
    setEditAmenities(editAmenities.filter(a => a !== item));
  };

  const handleAddImageToGallery = () => {
    if (!newImageUrl.trim()) return;
    setEditImages([...editImages, newImageUrl.trim()]);
    setNewImageUrl('');
  };

  const handleRemoveImageFromGallery = (idx: number) => {
    setEditImages(editImages.filter((_, i) => i !== idx));
  };

  const handleAddRoomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addRoom({
      number: addForm.number,
      type: addForm.type,
      category: addForm.category,
      branch: addForm.branch,
      pricePerNight: Number(addForm.pricePerNight),
      weekendPrice: Number(addForm.weekendPrice),
      holidayPrice: Number(addForm.holidayPrice),
      capacity: Number(addForm.capacity),
      floor: Number(addForm.floor),
      status: 'available',
      coverImage: addForm.coverImage,
      tour360Url: addForm.tour360Url,
      images: [addForm.coverImage, 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80'],
      amenities: addForm.amenities,
      description: addForm.description,
      isPaid: false
    });
    setShowAddModal(false);
  };

  const filteredRooms = rooms.filter(r => {
    const matchesSearch = r.number.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesBranch = selectedBranch === 'All Branches' || r.branch === selectedBranch;
    return matchesSearch && matchesBranch;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#1b231d] text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-[#2d3a30]">
        <div className="relative z-10 space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2c5530]/80 border border-[#3e7544] text-[#b7e3bd] text-xs font-bold uppercase tracking-wider">
            <BedDouble className="w-3.5 h-3.5 text-[#b7e3bd]" />
            <span>Room Master Editor</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f8f5f0]">
            Rooms Master (Pricing, Photos & Media)
          </h1>
          <p className="text-xs sm:text-sm text-[#a19b8f] leading-relaxed">
            Update room night rates (Base, Weekend, Holiday in ₦ Naira), edit primary cover photos, manage gallery photo albums, and attach 360° virtual tour URLs.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="relative z-10 px-4 py-2.5 rounded-2xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-xs shadow-md flex items-center gap-2 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Room</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] flex items-center justify-between gap-4">
        <input
          type="text"
          placeholder="Search rooms by number, type, or category..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full max-w-md px-4 py-2 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] text-xs"
        />
        <div className="text-xs text-[#8a8a8a] font-semibold">
          Showing {filteredRooms.length} Rooms ({selectedBranch})
        </div>
      </div>

      {/* Rooms Master Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRooms.map(room => (
          <div key={room.id} className="rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm overflow-hidden flex flex-col justify-between">
            <div>
              {/* Cover Image */}
              <div className="relative h-48 w-full bg-black">
                <img
                  src={room.coverImage || room.images[0]}
                  alt={room.type}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-xl text-[10px] font-bold text-white uppercase">
                  Room #{room.number}
                </div>
                <div className="absolute top-3 right-3 bg-[#2c5530]/90 backdrop-blur-md px-2.5 py-1 rounded-xl text-[10px] font-extrabold text-white">
                  {room.branch ? room.branch.split('(')[0] : 'Grand Victoria'}
                </div>
              </div>

              {/* Body */}
              <div className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">{room.type}</h3>
                    <p className="text-xs text-[#8a8a8a]">{room.category} • Capacity: {room.capacity} Guests</p>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-extrabold text-[#2c5530] dark:text-[#b7e3bd] block">
                      {formatCurrency(room.pricePerNight)}
                    </span>
                    <span className="text-[10px] text-[#8a8a8a]">per night</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-[#8a8a8a] block">Weekend Rate</span>
                    <span className="font-bold text-[#c97c5d]">{formatCurrency(room.weekendPrice || room.pricePerNight * 1.2)}</span>
                  </div>
                  <div>
                    <span className="text-[#8a8a8a] block">Holiday Rate</span>
                    <span className="font-bold text-[#c97c5d]">{formatCurrency(room.holidayPrice || room.pricePerNight * 1.4)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#8a8a8a]">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{room.images.length} Photos in Gallery</span>
                  {room.tour360Url && <span className="text-[#2c5530] dark:text-[#b7e3bd] font-bold">• 360° Active</span>}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="p-5 pt-0 flex items-center justify-between gap-2 border-t border-[#ede8e0] dark:border-[#2b362d] mt-2 pt-3">
              <button
                onClick={() => handleStartEdit(room)}
                className="flex-1 py-2 rounded-xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Pricing & Photos
              </button>
              <button
                onClick={() => deleteRoom(room.id)}
                className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 cursor-pointer"
                title="Delete Room"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* MODAL: EDIT PRICING & PHOTOS */}
      {editingRoom && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#ede8e0] dark:border-[#2b362d] pb-3">
              <div>
                <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
                  Edit Room #{editingRoom.number} ({editingRoom.type})
                </h3>
                <p className="text-xs text-[#8a8a8a]">Manage rates, cover photo, gallery pictures, and 360° URL</p>
              </div>
              <button onClick={() => setEditingRoom(null)} className="text-[#8a8a8a] hover:text-black dark:hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              {/* Pricing Grid */}
              <div className="p-4 rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] space-y-3">
                <h4 className="font-extrabold text-xs text-[#2c5530] dark:text-[#b7e3bd] uppercase">Room Pricing Schedule (₦ NGN)</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Base Price / Night (₦)</label>
                    <input
                      type="number"
                      required
                      value={editPrice}
                      onChange={e => setEditPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Weekend Surge (₦)</label>
                    <input
                      type="number"
                      value={editWeekendPrice}
                      onChange={e => setEditWeekendPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Holiday Surge (₦)</label>
                    <input
                      type="number"
                      value={editHolidayPrice}
                      onChange={e => setEditHolidayPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                    />
                  </div>
                </div>
              </div>

              {/* Cover Photo URL */}
              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Cover Photo URL</label>
                <input
                  type="text"
                  required
                  value={editCoverImage}
                  onChange={e => setEditCoverImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                />
                {editCoverImage && (
                  <img src={editCoverImage} alt="Cover Preview" className="w-full h-32 object-cover rounded-xl mt-2 border" />
                )}
              </div>

              {/* 360 Virtual Tour Panorama URL */}
              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">360° Virtual Tour Panorama URL</label>
                <input
                  type="text"
                  value={editTour360Url}
                  onChange={e => setEditTour360Url(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                />
              </div>

              {/* Additional Gallery Photos */}
              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Additional Gallery Photos ({editImages.length})</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newImageUrl}
                    onChange={e => setNewImageUrl(e.target.value)}
                    placeholder="Enter image URL to add..."
                    className="flex-1 px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageToGallery}
                    className="px-4 py-2 rounded-xl bg-[#5a6a5d] text-white font-bold cursor-pointer"
                  >
                    Add Image
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {editImages.map((img, idx) => (
                    <div key={idx} className="relative group rounded-xl overflow-hidden h-16 bg-black">
                      <img src={img} alt={`Gallery ${idx}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemoveImageFromGallery(idx)}
                        className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#ede8e0] dark:border-[#2b362d]">
                <button
                  type="button"
                  onClick={() => setEditingRoom(null)}
                  className="px-4 py-2 rounded-xl bg-[#ede8e0] text-[#2c332d] font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-[#2c5530] text-white font-bold shadow-md cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD ROOM */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#ede8e0] dark:border-[#2b362d] pb-3">
              <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">Create New Room Unit</h3>
              <button onClick={() => setShowAddModal(false)} className="text-[#8a8a8a] hover:text-black dark:hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddRoomSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Room Number</label>
                  <input
                    type="text"
                    required
                    value={addForm.number}
                    onChange={e => setAddForm({ ...addForm, number: e.target.value })}
                    placeholder="e.g. 402"
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Room Title / Type</label>
                  <input
                    type="text"
                    required
                    value={addForm.type}
                    onChange={e => setAddForm({ ...addForm, type: e.target.value })}
                    placeholder="e.g. Royal Penthouse Suite"
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Category</label>
                  <select
                    value={addForm.category}
                    onChange={e => setAddForm({ ...addForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  >
                    <option value="Deluxe Room">Deluxe Room</option>
                    <option value="Executive Suite">Executive Suite</option>
                    <option value="Presidential Suite">Presidential Suite</option>
                    <option value="Standard Room">Standard Room</option>
                    <option value="Banquet Hall">Banquet Hall</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Hotel Branch</label>
                  <input
                    type="text"
                    value={addForm.branch}
                    onChange={e => setAddForm({ ...addForm, branch: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Base Price (₦)</label>
                  <input
                    type="number"
                    required
                    value={addForm.pricePerNight}
                    onChange={e => setAddForm({ ...addForm, pricePerNight: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Capacity</label>
                  <input
                    type="number"
                    value={addForm.capacity}
                    onChange={e => setAddForm({ ...addForm, capacity: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Floor</label>
                  <input
                    type="number"
                    value={addForm.floor}
                    onChange={e => setAddForm({ ...addForm, floor: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Cover Photo URL</label>
                <input
                  type="text"
                  required
                  value={addForm.coverImage}
                  onChange={e => setAddForm({ ...addForm, coverImage: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-2xl bg-[#2c5530] text-white font-bold text-xs cursor-pointer shadow-md mt-2"
              >
                Provision Room Unit
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
