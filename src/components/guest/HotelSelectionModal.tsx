import React, { useState, useEffect, useMemo } from 'react';
import { Building2, MapPin, Phone, Star, CheckCircle2, ArrowRight, X, BedDouble } from 'lucide-react';
import { HotelBranch } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { useBackHandler } from '../../hooks/useBackNavigation';

interface HotelSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  branches: HotelBranch[];
  roomCounts?: Record<string, number>;
  currentSelection?: string;
  activityLabel?: string;
  onConfirm: (hotelName: string) => void;
}

/**
 * Mandatory Registered Hotel picker modal for unauthenticated/walk-in Guest Users.
 * Lets users browse freely without registering, and prompts them to pick a specific
 * registered hotel branch before performing any booking, dining, spa, payment, or chat action.
 */
export const HotelSelectionModal: React.FC<HotelSelectionModalProps> = ({
  isOpen,
  onClose,
  branches,
  roomCounts = {},
  currentSelection,
  activityLabel,
  onConfirm
}) => {
  const { language } = useLanguage();
  useBackHandler(isOpen, onClose, 'guest-hotel-picker');

  const activeHotels = useMemo(
    () => (branches || []).filter(b => b.status === 'active'),
    [branches]
  );

  const [chosenHotel, setChosenHotel] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    const validCurrent = activeHotels.some(h => h.name === currentSelection);
    setChosenHotel(validCurrent && currentSelection ? currentSelection : '');
  }, [isOpen, currentSelection, activeHotels]);

  if (!isOpen) return null;

  const selectedHotelObj = activeHotels.find(h => h.name === chosenHotel) || null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chosenHotel || !activeHotels.some(h => h.name === chosenHotel)) {
      setErrorMsg(
        language === 'ha'
          ? 'Don Allah zaɓi sunan otal ɗin da aka yi wa rajista daga jerin.'
          : 'Please select a registered hotel from the dropdown list.'
      );
      return;
    }
    onConfirm(chosenHotel);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-white dark:bg-[#1a221c] border border-[#e2ddd4] dark:border-[#334436] shadow-2xl p-5 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#ede8e0] dark:border-[#2c3a2f] pb-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#15803d] text-white flex items-center justify-center flex-shrink-0 shadow-md">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="inline-block px-2 py-0.5 rounded-md bg-[#15803d]/12 text-[#15803d] dark:text-[#86efac] text-[10px] font-extrabold uppercase tracking-wider mb-1">
                {activityLabel || (language === 'ha' ? 'Ayyukan Otal' : 'Hotel Activity')}
              </span>
              <h2 className="text-lg font-extrabold text-[#1f2922] dark:text-[#f8f5f0] leading-tight">
                {language === 'ha' ? 'Wane Otal Kuke So?' : 'Which Hotel Would You Like?'}
              </h2>
              <p className="text-xs text-[#6f746f] dark:text-[#a8b3aa] mt-1 leading-relaxed">
                {language === 'ha'
                  ? 'Zaɓi ɗaya daga cikin otal ɗin da aka yi wa rajista don a tura buƙatarku, booking, ko oda kai tsaye zuwa gare su.'
                  : 'Choose a registered hotel from the dropdown so your booking, order, or request is sent directly to that hotel.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close hotel selector"
            className="p-2 rounded-xl bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 text-[#3d3d3d] dark:text-white cursor-pointer flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Registered Hotels Dropdown */}
          <div className="space-y-1.5">
            <label
              htmlFor="guest-registered-hotel-select"
              className="block text-xs font-extrabold uppercase tracking-wider text-[#2c332d] dark:text-[#d7e5d9]"
            >
              {language === 'ha' ? 'Sunayen Otal masu Rajista *' : 'Registered Hotels *'}
            </label>
            <select
              id="guest-registered-hotel-select"
              value={chosenHotel}
              onChange={e => {
                setChosenHotel(e.target.value);
                setErrorMsg(null);
              }}
              className="w-full px-3.5 py-3 rounded-2xl bg-[#f8f5f0] dark:bg-[#121814] border-2 border-[#d4cec3] dark:border-[#354638] focus:border-[#15803d] dark:focus:border-[#4ade80] text-sm font-bold text-[#1f2922] dark:text-white focus:outline-none cursor-pointer"
              required
            >
              <option value="">
                {language === 'ha' ? '-- Zaɓi sunan otal --' : '-- Select a registered hotel --'}
              </option>
              {activeHotels.map(hotel => (
                <option key={hotel.id} value={hotel.name}>
                  {hotel.name} — {hotel.city}
                </option>
              ))}
            </select>
            {activeHotels.length === 0 && (
              <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold">
                {language === 'ha'
                  ? 'Babu otal mai aiki da aka yi wa rajista tukuna.'
                  : 'No active registered hotels are available yet.'}
              </p>
            )}
            {errorMsg && (
              <p className="text-xs text-red-600 dark:text-red-400 font-semibold">{errorMsg}</p>
            )}
          </div>

          {/* Preview Card of Chosen Hotel */}
          {selectedHotelObj && (
            <div className="p-4 rounded-2xl bg-[#f0fdf4] dark:bg-[#13291b] border border-[#86efac]/60 dark:border-[#166534] space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[#15803d] dark:text-[#86efac] text-[10px] font-extrabold uppercase tracking-wider">
                    <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{language === 'ha' ? 'Otal ɗin da aka zaɓa' : 'Selected Hotel'}</span>
                  </div>
                  <h3 className="text-sm font-black text-[#14532d] dark:text-white mt-0.5 break-words">
                    {selectedHotelObj.name}
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-400/20 text-amber-700 dark:text-amber-300 text-[11px] font-bold flex-shrink-0">
                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                  {selectedHotelObj.rating.toFixed(1)}
                </span>
              </div>

              <div className="space-y-1 text-xs text-[#1f3d29] dark:text-[#cde8d4]">
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#15803d] dark:text-[#4ade80] flex-shrink-0" />
                  <span>{selectedHotelObj.address}, {selectedHotelObj.city}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#15803d] dark:text-[#4ade80] flex-shrink-0" />
                  <span>{selectedHotelObj.phone}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <BedDouble className="w-3.5 h-3.5 text-[#15803d] dark:text-[#4ade80] flex-shrink-0" />
                  <span>
                    {roomCounts[selectedHotelObj.name] ?? 0} {language === 'ha' ? 'ɗakuna' : 'rooms available'}
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 rounded-2xl bg-[#ede8e0] dark:bg-[#27332a] hover:bg-[#e2ddd4] dark:hover:bg-[#314035] text-[#2c332d] dark:text-[#ede8e0] text-xs font-bold cursor-pointer transition"
            >
              {language === 'ha' ? 'Soke' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={activeHotels.length === 0}
              className="flex-1 py-3 px-4 rounded-2xl bg-[#15803d] hover:bg-[#166534] disabled:opacity-50 text-white text-xs font-extrabold shadow-lg flex items-center justify-center gap-2 cursor-pointer transition"
            >
              <span>
                {language === 'ha' ? 'Ci gaba zuwa Wannan Otal' : 'Continue to Selected Hotel'}
              </span>
              <ArrowRight className="w-4 h-4 flex-shrink-0" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
