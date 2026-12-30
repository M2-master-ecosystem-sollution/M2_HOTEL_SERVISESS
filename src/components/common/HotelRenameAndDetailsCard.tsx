import React, { useEffect, useMemo, useState } from 'react';
import { Building2, CheckCircle2, MapPin, Phone, Save } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { isSameHotel } from '../../utils/hotelIsolation';

export const HotelRenameAndDetailsCard: React.FC = () => {
  const { branches, lockedHotelBranch, activePortal, currentRole, updateBranch } = useApp();
  const { language } = useLanguage();
  const { showToast } = useToast();

  const canEditHotel =
    activePortal === 'manager' ||
    activePortal === 'reception' ||
    currentRole === 'manager' ||
    currentRole === 'reception';

  const ownedHotel = useMemo(
    () => branches.find(b => isSameHotel(b.name, lockedHotelBranch)) || null,
    [branches, lockedHotelBranch]
  );

  const [name, setName] = useState(ownedHotel?.name || '');
  const [city, setCity] = useState(ownedHotel?.city || '');
  const [address, setAddress] = useState(ownedHotel?.address || '');
  const [phone, setPhone] = useState(ownedHotel?.phone || '');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!ownedHotel) return;
    setName(ownedHotel.name);
    setCity(ownedHotel.city);
    setAddress(ownedHotel.address);
    setPhone(ownedHotel.phone);
  }, [ownedHotel?.id, ownedHotel?.name, ownedHotel?.city, ownedHotel?.address, ownedHotel?.phone]);

  if (!canEditHotel || !ownedHotel) {
    return null;
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      showToast(
        language === 'ha'
          ? 'Da fatan za a shigar da ingantaccen sunan otal.'
          : 'Please enter a valid hotel name.',
        'error'
      );
      return;
    }

    const duplicate = branches.some(
      b => b.id !== ownedHotel.id && b.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      showToast(
        language === 'ha'
          ? 'Akwai wani otal da irin wannan suna riga. Zaɓi wani suna daban.'
          : 'Another registered hotel already uses that name. Choose a different name.',
        'error'
      );
      return;
    }

    updateBranch(ownedHotel.id, {
      name: cleanName,
      city: city.trim() || ownedHotel.city,
      address: address.trim() || ownedHotel.address,
      phone: phone.trim() || ownedHotel.phone
    });

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3500);
    showToast(
      language === 'ha'
        ? `An sabunta sunan otal zuwa "${cleanName}" a dukkan ɗakuna da bayanan ku.`
        : `Hotel renamed to "${cleanName}" across all your rooms, records, and guest view.`,
      'success'
    );
  };

  return (
    <form
      onSubmit={handleSave}
      className="p-6 rounded-3xl bg-white dark:bg-[#1e261f] border border-[#e2ddd4] dark:border-[#313d33] shadow-lg space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#ede8e0] dark:border-[#2e3b31] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-[#2c5530] text-[#b7e3bd] flex items-center justify-center flex-shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-[#2c332d] dark:text-white">
              {language === 'ha' ? 'Sunan Otal & Bayanan Hulɗa' : 'Hotel Name & Identity'}
            </h3>
            <p className="text-[11px] text-[#6f746f] dark:text-[#a8b3aa]">
              {language === 'ha'
                ? 'Manager da Reception kaɗai za su iya sauya sunan otal ɗin su. Duk ɗakuna da hotuna za su sabunta kai tsaye.'
                : 'Manager & Reception can rename their own hotel anytime. Rooms, galleries, bookings, and receipts update automatically.'}
            </p>
          </div>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold flex-shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {language === 'ha' ? 'An adana!' : 'Saved!'}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="md:col-span-2 space-y-1">
          <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da]">
            {language === 'ha' ? 'Sunan Otal *' : 'Hotel Name *'}
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. Royal Palace Suites (Kano)"
            className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#e2ddd4] dark:border-[#354337] font-bold text-[#2c332d] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2c5530]"
          />
        </div>

        <div className="space-y-1">
          <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da] flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#2c5530] dark:text-[#b7e3bd]" />
            <span>{language === 'ha' ? 'Gari / Yanki' : 'City / Area'}</span>
          </label>
          <input
            type="text"
            value={city}
            onChange={e => setCity(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#e2ddd4] dark:border-[#354337] text-[#2c332d] dark:text-white focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da] flex items-center gap-1">
            <Phone className="w-3.5 h-3.5 text-[#2c5530] dark:text-[#b7e3bd]" />
            <span>{language === 'ha' ? 'Lambar Waya' : 'Hotel Phone'}</span>
          </label>
          <input
            type="tel"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#e2ddd4] dark:border-[#354337] text-[#2c332d] dark:text-white focus:outline-none"
          />
        </div>

        <div className="md:col-span-2 space-y-1">
          <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da]">
            {language === 'ha' ? 'Adireshin Otal' : 'Street Address'}
          </label>
          <input
            type="text"
            value={address}
            onChange={e => setAddress(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#141a15] border border-[#e2ddd4] dark:border-[#354337] text-[#2c332d] dark:text-white focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2 border-t border-[#ede8e0] dark:border-[#2e3b31]">
        <button
          type="submit"
          className="px-5 py-2.5 rounded-2xl bg-[#2c5530] hover:bg-[#234326] text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-md cursor-pointer transition"
        >
          <Save className="w-4 h-4" />
          <span>{language === 'ha' ? 'Ajiye Sunan Otal' : 'Save Hotel Name & Details'}</span>
        </button>
      </div>
    </form>
  );
};
