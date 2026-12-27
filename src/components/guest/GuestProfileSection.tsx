import React, { useState } from 'react';
import { 
  User, Crown, Phone, Mail, MapPin, ShieldCheck, 
  Sparkles, Save, CheckCircle2, Heart, BedDouble, Utensils, 
  Award, Star, Camera, Upload, Globe, Users 
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LanguagePreferenceCard } from '../common/LanguagePreferenceCard';

export const GuestProfileSection: React.FC = () => {
  const { currentUser, updateCurrentUser, bookings } = useApp();
  const actualStaysCount = (bookings || []).filter(
    b =>
      (currentUser.email && (b.guestEmail || '').toLowerCase() === currentUser.email.toLowerCase()) ||
      (currentUser.name && (b.guestName || '').toLowerCase() === currentUser.name.toLowerCase())
  ).length;

  // Form State
  const [name, setName] = useState(currentUser.name || '');
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [whatsapp, setWhatsapp] = useState(currentUser.whatsapp || currentUser.phone || '');
  const [email, setEmail] = useState(currentUser.email || '');
  const [avatar, setAvatar] = useState(currentUser.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80');
  const [nationalId, setNationalId] = useState(currentUser.nationalId || 'NIN-992837110');
  const [passportNumber, setPassportNumber] = useState(currentUser.passportNumber || 'US-A98471203');
  const [homeAddress, setHomeAddress] = useState(currentUser.homeAddress || '742 Evergreen Terrace, Suite 4B, New York, NY');
  const [country, setCountry] = useState(currentUser.country || 'United States');
  const [dietaryPreference, setDietaryPreference] = useState(currentUser.dietaryPreference || 'Gluten-free & Fresh fruit breakfast');
  const [roomPreference, setRoomPreference] = useState(currentUser.roomPreference || 'High floor, Quiet ocean view, Extra feather pillows');
  
  // Next of kin state
  const [nextOfKinName, setNextOfKinName] = useState(currentUser.nextOfKinName || 'Victoria Hayes');
  const [nextOfKinPhone, setNextOfKinPhone] = useState(currentUser.nextOfKinPhone || '+1 (555) 987-6543');
  const [nextOfKinAddress, setNextOfKinAddress] = useState(currentUser.nextOfKinAddress || '742 Evergreen Terrace, New York, NY');
  const [nextOfKinStatus, setNextOfKinStatus] = useState(currentUser.nextOfKinStatus || 'Architect / Partner');

  const [savedSuccessMsg, setSavedSuccessMsg] = useState<string | null>(null);

  // Avatar presets
  const avatarPresets = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80'
  ];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentUser({
      name,
      phone,
      whatsapp,
      email,
      avatar,
      nationalId,
      passportNumber,
      homeAddress,
      country,
      dietaryPreference,
      roomPreference,
      nextOfKinName,
      nextOfKinPhone,
      nextOfKinAddress,
      nextOfKinStatus
    });

    setSavedSuccessMsg('Your guest profile credentials and preferences have been updated successfully!');
    setTimeout(() => setSavedSuccessMsg(null), 3500);
  };

  const handleAvatarFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setAvatar(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      
      {/* Top VIP Good Customer Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#222b24] text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-[#334236] card-3d card-3d-forest">
        <div className="absolute top-0 right-0 w-72 h-72 bg-[#2c5530]/25 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex items-center gap-4">
          <div className="relative group">
            <img 
              src={avatar} 
              alt={name} 
              className="w-20 h-20 rounded-3xl object-cover border-2 border-[#b7e3bd] shadow-lg shadow-black/40"
            />
            <label className="absolute -bottom-1 -right-1 p-2 rounded-xl bg-[#5a6a5d] hover:bg-[#4a554c] text-white cursor-pointer shadow-md transition">
              <Camera className="w-3.5 h-3.5" />
              <input type="file" accept="image/*" onChange={handleAvatarFileUpload} className="hidden" />
            </label>
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#2c5530]/60 border border-[#3e7544] text-[#b7e3bd] text-xs font-bold uppercase tracking-wider mb-1 glow-badge">
              <Crown className="w-3.5 h-3.5 text-[#b7e3bd]" />
              <span>{currentUser.loyaltyTier || 'Diamond Club'} • VIP Member</span>
            </div>
            <h2 className="text-2xl font-bold text-[#f8f5f0]">{name || 'Guest User'}</h2>
            <p className="text-xs text-[#a19b8f]">
              {currentUser.email} • Member since {currentUser.memberSince || 'March 2024'} ({actualStaysCount} Stays)
            </p>
          </div>
        </div>

        {/* Loyalty Points & VIP Perks Badge */}
        <div className="relative z-10 p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-left md:text-right">
          <span className="text-[10px] uppercase font-bold text-[#cad8ce] block">Good Customer Club Rewards</span>
          <span className="text-2xl font-black text-[#f8f5f0] flex items-center md:justify-end gap-1.5">
            <Star className="w-5 h-5 fill-[#d89758] text-[#d89758]" />
            {currentUser.loyaltyPoints ?? 0} <span className="text-xs font-normal text-[#e2ddd4]">PTS</span>
          </span>
          <span className="text-[10px] text-[#b7e3bd] block font-semibold mt-0.5">
            ✓ Free Executive Breakfast & Late Checkout
          </span>
        </div>
      </div>

      {savedSuccessMsg && (
        <div className="p-4 rounded-2xl bg-emerald-600 text-white font-bold text-xs shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>{savedSuccessMsg}</span>
        </div>
      )}

      {/* Language Preference inside Guest Profile */}
      <LanguagePreferenceCard />

      {/* Main Profile Edit Form */}
      <form onSubmit={handleSaveProfile} className="space-y-6">
        
        {/* Profile Details & Contacts Card */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md space-y-5 card-3d">
          <div className="flex items-center gap-2 pb-3 border-b border-[#e2ddd4] dark:border-[#313d33]">
            <User className="w-4 h-4 text-[#5a6a5d] dark:text-[#cad8ce]" />
            <h3 className="font-bold text-sm text-[#2c332d] dark:text-[#f8f5f0]">
              Personal Credentials & Contact Information
            </h3>
          </div>

          {/* Preset Avatar Selection */}
          <div>
            <label className="block text-xs font-bold text-[#8a8a8a] dark:text-[#a19b8f] mb-2 uppercase tracking-wider">
              Select or Customize Profile Picture
            </label>
            <div className="flex flex-wrap items-center gap-3">
              {avatarPresets.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAvatar(preset)}
                  className={`w-12 h-12 rounded-2xl overflow-hidden border-2 transition cursor-pointer ${
                    avatar === preset ? 'border-[#5a6a5d] ring-2 ring-[#5a6a5d]/40 scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={preset} alt="" className="w-full h-full object-cover" />
                </button>
              ))}

              <label className="px-3.5 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs font-bold text-[#5a6a5d] dark:text-[#cad8ce] flex items-center gap-1.5 cursor-pointer hover:bg-[#ede8e0] dark:hover:bg-[#283229] transition btn-3d">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Custom Photo</span>
                <input type="file" accept="image/*" onChange={handleAvatarFileUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-[#8a8a8a] dark:text-[#a19b8f]">Full Legal Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#5a6a5d]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#8a8a8a] dark:text-[#a19b8f]">Email Address (Optional / Editable)</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#5a6a5d]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#8a8a8a] dark:text-[#a19b8f]">Active Phone Number *</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#5a6a5d]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#8a8a8a] dark:text-[#a19b8f]">Active WhatsApp Number</label>
              <input
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#5a6a5d]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#8a8a8a] dark:text-[#a19b8f]">National Identification Number (NIN)</label>
              <input
                type="text"
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#5a6a5d]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#8a8a8a] dark:text-[#a19b8f]">Passport / Travel Document ID</label>
              <input
                type="text"
                value={passportNumber}
                onChange={(e) => setPassportNumber(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#5a6a5d]"
              />
            </div>

            <div className="space-y-1 md:col-span-2">
              <label className="font-bold text-[#8a8a8a] dark:text-[#a19b8f]">Home Address</label>
              <input
                type="text"
                value={homeAddress}
                onChange={(e) => setHomeAddress(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#5a6a5d]"
              />
            </div>
          </div>
        </div>

        {/* Stay & Room Preferences Card */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md space-y-4 card-3d">
          <div className="flex items-center gap-2 pb-3 border-b border-[#e2ddd4] dark:border-[#313d33]">
            <Heart className="w-4 h-4 text-[#c97c5d]" />
            <h3 className="font-bold text-sm text-[#2c332d] dark:text-[#f8f5f0]">
              VIP Stay & Hospitality Preferences
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-[#8a8a8a] dark:text-[#a19b8f] flex items-center gap-1.5">
                <BedDouble className="w-3.5 h-3.5 text-[#5a6a5d]" />
                Room & Suite Preference
              </label>
              <input
                type="text"
                value={roomPreference}
                onChange={(e) => setRoomPreference(e.target.value)}
                placeholder="e.g. High floor, Extra pillows, Sea view"
                className="w-full px-4 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#5a6a5d]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#8a8a8a] dark:text-[#a19b8f] flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5 text-[#c97c5d]" />
                Dietary & Dining Requirements
              </label>
              <input
                type="text"
                value={dietaryPreference}
                onChange={(e) => setDietaryPreference(e.target.value)}
                placeholder="e.g. Gluten-free, Vegan, Halal, Kosher"
                className="w-full px-4 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#5a6a5d]"
              />
            </div>
          </div>
        </div>

        {/* Next of Kin / Emergency Contact Card */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md space-y-4 card-3d">
          <div className="flex items-center gap-2 pb-3 border-b border-[#e2ddd4] dark:border-[#313d33]">
            <Users className="w-4 h-4 text-[#5a6a5d]" />
            <h3 className="font-bold text-sm text-[#2c332d] dark:text-[#f8f5f0]">
              Next of Kin / Emergency Contact Details
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-[#8a8a8a] dark:text-[#a19b8f]">Next of Kin Full Name</label>
              <input
                type="text"
                value={nextOfKinName}
                onChange={(e) => setNextOfKinName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#5a6a5d]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#8a8a8a] dark:text-[#a19b8f]">Next of Kin Phone Number</label>
              <input
                type="text"
                value={nextOfKinPhone}
                onChange={(e) => setNextOfKinPhone(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#5a6a5d]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#8a8a8a] dark:text-[#a19b8f]">Next of Kin Address</label>
              <input
                type="text"
                value={nextOfKinAddress}
                onChange={(e) => setNextOfKinAddress(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#5a6a5d]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#8a8a8a] dark:text-[#a19b8f]">Next of Kin Occupation / Status</label>
              <input
                type="text"
                value={nextOfKinStatus}
                onChange={(e) => setNextOfKinStatus(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#5a6a5d]"
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-3.5 rounded-2xl bg-[#5a6a5d] hover:bg-[#4a554c] text-white font-bold text-xs shadow-lg flex items-center gap-2 transition cursor-pointer btn-3d glow-sage-btn"
          >
            <Save className="w-4 h-4" />
            <span>Save Profile & VIP Customer Details</span>
          </button>
        </div>

      </form>
    </div>
  );
};
