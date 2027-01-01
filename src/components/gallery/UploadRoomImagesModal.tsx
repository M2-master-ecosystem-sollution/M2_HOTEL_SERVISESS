import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Check, ChevronRight, ChevronLeft, Upload, Image as ImageIcon, 
  Sparkles, DollarSign, Layers, Plus, Trash2, Compass, CheckCircle2,
  FolderOpen
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';

interface UploadRoomImagesModalProps {
  onClose: () => void;
  preselectedCategory?: string;
  targetBranch?: string;
}

export const UploadRoomImagesModal: React.FC<UploadRoomImagesModalProps> = ({ 
  onClose, 
  preselectedCategory,
  targetBranch
}) => {
  const {
    categories, updateRoomMediaAndPricing, rooms, branches,
    activePortal, currentRole, lockedHotelBranch, selectedBranch
  } = useApp();
  const { showToast } = useToast();
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isAdmin = activePortal === 'super_admin' || currentRole === 'admin';
  const isReceptionImageOnly = false;
  const defaultBranch =
    targetBranch ||
    lockedHotelBranch ||
    (selectedBranch && selectedBranch !== 'All Branches' ? selectedBranch : branches[0]?.name || '');
  const [adminTargetBranch, setAdminTargetBranch] = useState<string>(defaultBranch);
  const activeTargetBranch = isAdmin ? adminTargetBranch : lockedHotelBranch || defaultBranch;
  const hotelRooms = activeTargetBranch
    ? rooms.filter(r => r.branch === activeTargetBranch)
    : rooms;

  // Step 1: Category Selection
  const [selectedCategory, setSelectedCategory] = useState<string>(
    preselectedCategory || categories[0] || 'Standard Room'
  );

  // Step 2: Pricing Selection
  const existingRoomForCat = hotelRooms.find(r => r.category === selectedCategory);
  const [pricePerNight, setPricePerNight] = useState<number>(existingRoomForCat?.pricePerNight || 250);
  const [weekendPrice, setWeekendPrice] = useState<number>(existingRoomForCat?.weekendPrice || 300);
  const [holidayPrice, setHolidayPrice] = useState<number>(existingRoomForCat?.holidayPrice || 380);

  // Step 3: Images & 360 Tour
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>(
    existingRoomForCat?.images.length ? existingRoomForCat.images : [
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80'
    ]
  );
  const [coverPhoto, setCoverPhoto] = useState<string>(
    existingRoomForCat?.coverImage || uploadedPhotos[0] || ''
  );
  const [tour360Url, setTour360Url] = useState<string>(
    existingRoomForCat?.tour360Url || 'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1600&q=80'
  );
  const [customPhotoInput, setCustomPhotoInput] = useState<string>('');
  const [roomDescription, setRoomDescription] = useState<string>(
    existingRoomForCat?.description || `Exquisite ${selectedCategory} equipped with luxury amenities, ergonomic comfort, and high-speed services.`
  );

  // Presets list for quick photo selection
  const luxuryPhotoPresets = [
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80'
  ];

  const handleAddPresetPhoto = (url: string) => {
    if (uploadedPhotos.length >= 20) {
      showToast('Maximum limit of 20 photos reached.', 'error');
      return;
    }
    if (!uploadedPhotos.includes(url)) {
      const next = [...uploadedPhotos, url];
      setUploadedPhotos(next);
      if (!coverPhoto) setCoverPhoto(url);
    }
  };

  const handleAddCustomPhoto = () => {
    if (!customPhotoInput.trim()) return;
    if (uploadedPhotos.length >= 20) {
      showToast('Maximum limit of 20 photos reached.', 'error');
      return;
    }
    const next = [...uploadedPhotos, customPhotoInput.trim()];
    setUploadedPhotos(next);
    if (!coverPhoto) setCoverPhoto(customPhotoInput.trim());
    setCustomPhotoInput('');
  };

  const handleRemovePhoto = (url: string) => {
    const next = uploadedPhotos.filter(p => p !== url);
    setUploadedPhotos(next);
    if (coverPhoto === url) {
      setCoverPhoto(next[0] || '');
    }
  };

  const handleDeviceFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file: File) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          if (ev.target?.result) {
            const dataUrl = ev.target.result as string;
            setUploadedPhotos(prev => {
              if (prev.length >= 20 || prev.includes(dataUrl)) return prev;
              const next = [...prev, dataUrl];
              if (!coverPhoto) setCoverPhoto(dataUrl);
              return next;
            });
          }
        };
        reader.readAsDataURL(file);
      }
    });
  };

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAdmin) return;
    if (uploadedPhotos.length === 0) {
      return;
    }
    const existing = hotelRooms.find(r => r.category === selectedCategory);
    updateRoomMediaAndPricing({
      category: selectedCategory,
      branch: activeTargetBranch,
      pricePerNight: isReceptionImageOnly ? (existing?.pricePerNight || Number(pricePerNight)) : Number(pricePerNight),
      weekendPrice: isReceptionImageOnly ? existing?.weekendPrice : (weekendPrice ? Number(weekendPrice) : undefined),
      holidayPrice: isReceptionImageOnly ? existing?.holidayPrice : (holidayPrice ? Number(holidayPrice) : undefined),
      images: uploadedPhotos,
      coverImage: coverPhoto || uploadedPhotos[0],
      tour360Url: isReceptionImageOnly ? existing?.tour360Url : (tour360Url.trim() || undefined),
      tour360Type: 'panorama',
      description: isReceptionImageOnly ? (existing?.description || roomDescription) : roomDescription
    });
    onClose();
  };

  if (isAdmin) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
        <div className="max-w-md w-full rounded-3xl bg-[#161922] border border-red-500/40 p-6 text-center text-white space-y-4 shadow-2xl">
          <h3 className="text-lg font-extrabold text-red-400">Image Upload Disabled for Super Admin</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Super Admin accounts do not upload room images. Please use a Hotel Manager or Reception Staff account to upload room photos.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-2xl overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div 
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.94 }}
          className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto custom-scrollbar bg-[#0e041a] border border-purple-500/30 rounded-3xl p-5 sm:p-8 shadow-2xl text-white my-auto"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between pb-4 border-b border-purple-500/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/30">
                <Upload className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-white">Upload Room Images Workflow</h3>
                <p className="text-xs text-purple-200/70">Multi-step image upload & pricing management</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              title="Exit Upload Workflow"
              aria-label="Exit Upload Workflow"
            >
              <X className="w-4 h-4" />
              <span>Exit</span>
            </button>
          </div>

          {/* Stepper Progress Indicator */}
          <div className={`grid gap-2 my-6 ${isReceptionImageOnly ? 'grid-cols-3' : 'grid-cols-4'}`}>
            {(isReceptionImageOnly
              ? [
                  { step: 1, label: '1. Room Category' },
                  { step: 3, label: '2. Room Photos' },
                  { step: 4, label: '3. Upload & Save' }
                ]
              : [
                  { step: 1, label: '1. Category' },
                  { step: 2, label: '2. Pricing' },
                  { step: 3, label: '3. Photos & 360' },
                  { step: 4, label: '4. Save' }
                ]
            ).map((s) => (
              <div 
                key={s.step}
                onClick={() => {
                  if (s.step < currentStep) setCurrentStep(s.step as any);
                }}
                className={`p-2.5 rounded-2xl text-center border transition-all cursor-pointer ${
                  currentStep === s.step 
                    ? 'bg-purple-600 border-purple-400 text-white font-bold shadow-lg shadow-purple-600/30' 
                    : currentStep > s.step 
                    ? 'bg-purple-950/40 border-purple-500/30 text-purple-300 font-semibold' 
                    : 'bg-white/5 border-white/10 text-white/40'
                }`}
              >
                <span className="text-xs">{s.label}</span>
              </div>
            ))}
          </div>

          <form onSubmit={handleFinalSubmit} className="space-y-6">
            {/* STEP 1: SELECT ROOM CATEGORY */}
            {currentStep === 1 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-purple-300">
                  <Layers className="w-4 h-4" />
                  <span>Step 1: Choose Room Category</span>
                </div>
                <div className="p-3 rounded-2xl bg-purple-950/50 border border-purple-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-purple-200">
                    Target Hotel Database:
                  </span>
                  {isAdmin ? (
                    <select
                      value={adminTargetBranch}
                      onChange={e => setAdminTargetBranch(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs font-bold focus:outline-none"
                    >
                      {branches.map(b => (
                        <option key={b.id} value={b.name} className="bg-[#0e041a] text-white">
                          {b.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold">
                      {activeTargetBranch} (Locked)
                    </span>
                  )}
                </div>
                <p className="text-xs text-white/60">
                  Select the exact room or hall category you are managing photos for:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {categories.map((cat) => (
                    <div
                      key={cat}
                      onClick={() => {
                        setSelectedCategory(cat);
                        const r = hotelRooms.find(room => room.category === cat);
                        if (r) {
                          setPricePerNight(r.pricePerNight);
                          setWeekendPrice(r.weekendPrice || r.pricePerNight * 1.2);
                          setHolidayPrice(r.holidayPrice || r.pricePerNight * 1.5);
                          setRoomDescription(r.description);
                          if (r.images.length) setUploadedPhotos(r.images);
                          if (r.coverImage) setCoverPhoto(r.coverImage);
                          if (r.tour360Url) setTour360Url(r.tour360Url);
                        }
                      }}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                        selectedCategory === cat 
                          ? 'bg-gradient-to-r from-purple-900/60 to-indigo-900/60 border-purple-400 ring-2 ring-purple-500/50 text-white font-bold shadow-lg' 
                          : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      <span className="text-xs font-semibold">{cat}</span>
                      {selectedCategory === cat && <CheckCircle2 className="w-4 h-4 text-purple-400" />}
                    </div>
                  ))}
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(isReceptionImageOnly ? 3 : 2)}
                    className="px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-purple-900/40 cursor-pointer"
                  >
                    <span>{isReceptionImageOnly ? 'Proceed to Upload Photos' : 'Proceed to Enter Price'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 2: ENTER PRICE */}
            {currentStep === 2 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-purple-300">
                  <DollarSign className="w-4 h-4" />
                  <span>Step 2: Pricing Setup for {selectedCategory}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                    <label className="block text-xs font-bold text-purple-200 mb-1">Price per Night ($)</label>
                    <input 
                      type="number" 
                      required
                      min={10}
                      value={pricePerNight}
                      onChange={(e) => setPricePerNight(Number(e.target.value))}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                    />
                    <p className="text-[10px] text-white/50 mt-1">Standard rate per night</p>
                  </div>

                  <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                    <label className="block text-xs font-bold text-amber-300 mb-1">Weekend Price ($ optional)</label>
                    <input 
                      type="number" 
                      min={10}
                      value={weekendPrice}
                      onChange={(e) => setWeekendPrice(Number(e.target.value))}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                    <p className="text-[10px] text-white/50 mt-1">Friday - Sunday rate</p>
                  </div>

                  <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                    <label className="block text-xs font-bold text-pink-300 mb-1">Holiday Price ($ optional)</label>
                    <input 
                      type="number" 
                      min={10}
                      value={holidayPrice}
                      onChange={(e) => setHolidayPrice(Number(e.target.value))}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                    />
                    <p className="text-[10px] text-white/50 mt-1">Peak seasonal rate</p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-1">Room Description</label>
                  <textarea 
                    rows={3}
                    value={roomDescription}
                    onChange={(e) => setRoomDescription(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-xs text-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>

                <div className="pt-4 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="px-5 py-2.5 rounded-2xl bg-white/10 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    className="px-6 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-purple-900/40 cursor-pointer"
                  >
                    <span>Proceed to Upload Images</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 3: UPLOAD IMAGES & 360 TOUR */}
            {currentStep === 3 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-purple-300">
                    <ImageIcon className="w-4 h-4" />
                    <span>Step 3: Upload Photos (Up to 20) & 360° Tour</span>
                  </div>
                  <span className="text-xs font-bold text-purple-200 bg-purple-500/20 px-3 py-1 rounded-full border border-purple-400/30">
                    {uploadedPhotos.length}/20 Selected
                  </span>
                </div>

                {/* Preset Luxury Photos Picker */}
                <div>
                  <span className="text-xs font-bold text-white/70 uppercase tracking-wider block mb-2">
                    Quick Pick Luxury Presets (Click to add)
                  </span>
                  <div className="grid grid-cols-5 sm:grid-cols-9 gap-2">
                    {luxuryPhotoPresets.map((presetUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleAddPresetPhoto(presetUrl)}
                        className={`relative h-14 rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                          uploadedPhotos.includes(presetUrl) ? 'border-purple-400 ring-2 ring-purple-500 scale-95 opacity-60' : 'border-white/20 hover:border-white/60'
                        }`}
                      >
                        <img src={presetUrl} alt="" className="w-full h-full object-cover" />
                        {uploadedPhotos.includes(presetUrl) && (
                          <div className="absolute inset-0 bg-purple-900/60 flex items-center justify-center">
                            <Check className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Photo URL or Local Device Upload */}
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleDeviceFileUpload}
                      multiple
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4" />
                      <span>Upload Photos From Device</span>
                    </button>

                    <div className="flex flex-1 gap-2">
                      <input
                        type="url"
                        placeholder="Or paste image URL (https://...)"
                        value={customPhotoInput}
                        onChange={(e) => setCustomPhotoInput(e.target.value)}
                        className="flex-1 px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-400"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomPhoto}
                        className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Add URL
                      </button>
                    </div>
                  </div>
                </div>

                {/* Currently Uploaded Grid & Cover Selector */}
                {uploadedPhotos.length > 0 && (
                  <div>
                    <span className="text-xs font-bold text-white/70 uppercase tracking-wider block mb-2">
                      Selected Photos (Click badge to set Cover Photo)
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-48 overflow-y-auto custom-scrollbar p-1">
                      {uploadedPhotos.map((imgUrl, i) => (
                        <div key={i} className="relative group rounded-2xl overflow-hidden border border-white/20 bg-black h-24">
                          <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                          
                          <div className="absolute top-1.5 left-1.5">
                            <button
                              type="button"
                              onClick={() => setCoverPhoto(imgUrl)}
                              className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border backdrop-blur-md cursor-pointer ${
                                coverPhoto === imgUrl 
                                  ? 'bg-amber-500 text-black border-amber-300' 
                                  : 'bg-black/60 text-white/80 border-white/20 hover:bg-amber-500/80 hover:text-black'
                              }`}
                            >
                              {coverPhoto === imgUrl ? '★ Cover' : 'Set Cover'}
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(imgUrl)}
                            className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-red-600/80 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 360 Panorama Tour Link Input */}
                <div className="p-4 rounded-2xl bg-white/5 border border-purple-500/30 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
                    <Compass className="w-4 h-4" />
                    <span>360° Virtual Tour Panorama URL</span>
                  </div>
                  <input
                    type="url"
                    value={tour360Url}
                    onChange={(e) => setTour360Url(e.target.value)}
                    placeholder="https://images.unsplash.com/photo-..."
                    className="w-full px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                  <p className="text-[10px] text-white/50">
                    Panorama photo URL allowing guests to rotate and explore the room in 360°
                  </p>
                </div>

                <div className="pt-4 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(isReceptionImageOnly ? 1 : 2)}
                    className="px-5 py-2.5 rounded-2xl bg-white/10 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(4)}
                    className="px-6 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-purple-900/40 cursor-pointer"
                  >
                    <span>Proceed to Review & Save</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 4: REVIEW & SAVE */}
            {currentStep === 4 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Step 4: Review Summary & Publish</span>
                </div>

                <div className="p-4 rounded-2xl bg-white/5 border border-white/15 space-y-3 text-xs">
                  <div className="flex justify-between border-b border-white/10 pb-2">
                    <span className="text-white/60">Hotel Database:</span>
                    <span className="font-bold text-emerald-300">{activeTargetBranch}</span>
                  </div>
                  <div className="flex justify-between border-b border-white/10 pb-2">
                    <span className="text-white/60">Category:</span>
                    <span className="font-bold text-purple-300">{selectedCategory}</span>
                  </div>
                  <div className="flex justify-between border-b border-white/10 pb-2">
                    <span className="text-white/60">Nightly Rate:</span>
                    <span className="font-bold text-white">${pricePerNight} / night</span>
                  </div>
                  <div className="flex justify-between border-b border-white/10 pb-2">
                    <span className="text-white/60">Weekend / Holiday:</span>
                    <span className="font-semibold text-amber-300">${weekendPrice} / ${holidayPrice}</span>
                  </div>
                  <div className="flex justify-between border-b border-white/10 pb-2">
                    <span className="text-white/60">Photos Count:</span>
                    <span className="font-bold text-emerald-300">{uploadedPhotos.length} Photos</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/60">360° Tour Status:</span>
                    <span className="font-semibold text-purple-300">{tour360Url ? 'Enabled' : 'None'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-purple-900/30 border border-purple-500/30 text-[11px] text-purple-200 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300 flex-shrink-0" />
                  <span>These room images will immediately update across Guest, Reception, and Admin terminals!</span>
                </div>

                <div className="pt-4 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    className="px-5 py-2.5 rounded-2xl bg-white/10 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Back
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-xl shadow-emerald-900/40 flex items-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Save & Publish Room Images</span>
                  </button>
                </div>
              </motion.div>
            )}
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
