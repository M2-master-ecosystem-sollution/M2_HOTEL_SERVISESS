import React, { useMemo, useState, useRef } from 'react';
import {
  User, Phone, Mail, MapPin, Shield, CheckCircle2,
  Camera, Heart, Landmark, CreditCard, MessageCircle, Lock
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { LanguagePreferenceCard } from '../common/LanguagePreferenceCard';
import { HotelRenameAndDetailsCard } from '../common/HotelRenameAndDetailsCard';

const NIGERIAN_BANKS = [
  'Access Bank',
  'Zenith Bank',
  'GTBank (Guaranty Trust)',
  'First Bank of Nigeria',
  'UBA (United Bank for Africa)',
  'Fidelity Bank',
  'FCMB',
  'Union Bank',
  'Stanbic IBTC Bank',
  'Sterling Bank',
  'Wema Bank',
  'Polaris Bank',
  'Keystone Bank',
  'Ecobank Nigeria',
  'Jaiz Bank',
  'TAJBank',
  'OPay',
  'PalmPay',
  'Moniepoint MFB',
  'Kuda Bank'
];

export const ReceptionSettingsSection: React.FC = () => {
  const {
    currentUser,
    updateCurrentUser,
    authenticatedReception,
    staff,
    branches,
    selectedBranch,
    updateStaffMember,
    addStaffMember
  } = useApp();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const staffBranch =
    authenticatedReception?.branch ||
    (selectedBranch !== 'All Branches' ? selectedBranch : branches[0]?.name || 'M2 Grand Victoria (Lagos Island)');

  // Locate linked StaffMember record so profile upgrades sync directly to Manager's payroll table
  const linkedStaff = useMemo(() => {
    if (authenticatedReception?.staffMemberId) {
      const byId = staff.find(s => s.id === authenticatedReception.staffMemberId);
      if (byId) return byId;
    }
    if (authenticatedReception?.uid) {
      const byUid = staff.find(s => s.id === authenticatedReception.uid || s.receptionUid === authenticatedReception.uid);
      if (byUid) return byUid;
    }
    const emailLower = (authenticatedReception?.email || currentUser.email || '').toLowerCase();
    if (emailLower) {
      const byEmail = staff.find(s => s.email.toLowerCase() === emailLower && s.branch === staffBranch);
      if (byEmail) return byEmail;
    }
    const nameLower = (authenticatedReception?.fullName || currentUser.name || '').toLowerCase();
    if (nameLower) {
      const byName = staff.find(s => s.name.toLowerCase() === nameLower && s.branch === staffBranch);
      if (byName) return byName;
    }
    return null;
  }, [staff, authenticatedReception, currentUser.email, currentUser.name, staffBranch]);

  const [formData, setFormData] = useState({
    name: linkedStaff?.name || authenticatedReception?.fullName || currentUser.name || '',
    phone: linkedStaff?.phone || authenticatedReception?.phone || currentUser.phone || '',
    whatsapp: linkedStaff?.whatsapp || currentUser.whatsapp || linkedStaff?.phone || authenticatedReception?.phone || currentUser.phone || '',
    email: linkedStaff?.email || authenticatedReception?.email || currentUser.email || '',
    nin: linkedStaff?.nin || currentUser.nin || '',
    bvn: linkedStaff?.bvn || currentUser.bvn || '',
    accountNumber: linkedStaff?.accountNumber || currentUser.accountNumber || '',
    bankName: linkedStaff?.bankName || currentUser.bankName || '',
    address: linkedStaff?.address || currentUser.homeAddress || '',
    nextOfKinName: linkedStaff?.nextOfKinName || currentUser.nextOfKinName || '',
    nextOfKinPhone: linkedStaff?.nextOfKinPhone || currentUser.nextOfKinPhone || '',
    avatar: linkedStaff?.avatar || currentUser.avatar || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80'
  });

  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = ev => {
      if (ev.target?.result) {
        setFormData(prev => ({ ...prev, avatar: ev.target!.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const clean = {
      name: formData.name.trim(),
      phone: formData.phone.trim(),
      whatsapp: formData.whatsapp.trim(),
      email: formData.email.trim(),
      nin: formData.nin.trim(),
      bvn: formData.bvn.trim(),
      accountNumber: formData.accountNumber.trim(),
      bankName: formData.bankName.trim(),
      address: formData.address.trim(),
      nextOfKinName: formData.nextOfKinName.trim(),
      nextOfKinPhone: formData.nextOfKinPhone.trim(),
      avatar: formData.avatar
    };

    // Update current signed-in user profile
    updateCurrentUser({
      name: clean.name,
      phone: clean.phone,
      whatsapp: clean.whatsapp,
      email: clean.email,
      nin: clean.nin,
      bvn: clean.bvn,
      accountNumber: clean.accountNumber,
      bankName: clean.bankName,
      accountName: clean.name,
      homeAddress: clean.address,
      nextOfKinName: clean.nextOfKinName,
      nextOfKinPhone: clean.nextOfKinPhone,
      avatar: clean.avatar
    });

    // Sync straight into the hotel's Staff Directory so Manager sees it in Staff Salary & Payroll
    if (linkedStaff) {
      updateStaffMember(linkedStaff.id, {
        name: clean.name,
        phone: clean.phone,
        whatsapp: clean.whatsapp,
        email: clean.email,
        nin: clean.nin,
        bvn: clean.bvn,
        accountNumber: clean.accountNumber,
        bankName: clean.bankName,
        accountName: clean.name,
        address: clean.address,
        nextOfKinName: clean.nextOfKinName,
        nextOfKinPhone: clean.nextOfKinPhone,
        avatar: clean.avatar,
        ...(authenticatedReception?.uid ? { receptionUid: authenticatedReception.uid } : {})
      });
    } else {
      addStaffMember({
        name: clean.name,
        role: 'Reception Officer',
        category: 'Receptionist',
        branch: staffBranch,
        email: clean.email,
        phone: clean.phone,
        whatsapp: clean.whatsapp,
        address: clean.address,
        nextOfKinName: clean.nextOfKinName,
        nextOfKinPhone: clean.nextOfKinPhone,
        receptionUid: authenticatedReception?.uid,
        status: 'on_duty',
        rating: 4.8,
        accountNumber: clean.accountNumber,
        bankName: clean.bankName,
        accountName: clean.name,
        bvn: clean.bvn,
        nin: clean.nin,
        avatar: clean.avatar,
        monthlySalary: 180000,
        payrollStatus: 'pending'
      });
    }

    setSavedSuccess(true);
    showToast('Profile upgraded and synced to your Manager payroll directory.', 'success');
    setTimeout(() => setSavedSuccess(false), 4000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Banner */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-[#1d4ed8] text-white flex-shrink-0">
              <Shield className="w-4 h-4" />
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-[#2c332d] dark:text-[#f8f5f0]">
              Staff Profile Upgrade
            </h2>
          </div>
          <p className="text-xs text-[#8a8a8a]">
            Update your official identity, bank account details, and next of kin so your hotel Manager can prepare accurate salary schedules.
          </p>
        </div>

        <div className="px-3 py-1.5 rounded-xl bg-[#1d4ed8]/12 border border-[#1d4ed8]/30 text-xs font-bold text-[#1d4ed8] dark:text-[#93c5fd] flex items-center gap-1.5 flex-shrink-0">
          <Lock className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="truncate max-w-[200px]">{staffBranch}</span>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-600 text-white text-xs font-bold shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>Staff profile saved and synced directly to your hotel Manager’s payroll table.</span>
        </div>
      )}

      {/* Profile Header Card */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-[#0f2557] to-[#1d4ed8] text-white border border-[#38bdf8]/30 shadow-xl flex flex-col sm:flex-row items-center gap-5">
        <div className="relative flex-shrink-0">
          <img
            src={formData.avatar}
            alt={formData.name || 'Staff Member'}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-white/80 shadow-lg"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute -bottom-2 -right-2 p-2 rounded-xl bg-white text-[#1d4ed8] hover:bg-blue-50 shadow-md transition cursor-pointer"
            title="Upload Photo"
            aria-label="Upload Photo"
          >
            <Camera className="w-4 h-4" />
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleAvatarUpload}
            className="hidden"
            accept="image/*"
          />
        </div>

        <div className="text-center sm:text-left min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <h3 className="text-xl font-extrabold truncate">{formData.name || 'Staff Officer'}</h3>
            <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-bold uppercase tracking-wider">
              {authenticatedReception?.uid || linkedStaff?.category || 'Reception'}
            </span>
          </div>
          <p className="text-xs text-blue-100 truncate">
            {formData.email || 'No email'} • {formData.phone || 'No phone'}
          </p>
          <p className="text-[11px] text-blue-200 font-mono truncate">
            {formData.bankName ? `${formData.bankName} — ${formData.accountNumber || 'No Account No.'}` : 'Add your Bank & Account Number below'}
          </p>
        </div>
      </div>

      {/* Hotel Name & Identity (Manager & Reception can rename their own hotel) */}
      <HotelRenameAndDetailsCard />

      {/* Language Preference inside Staff Profile */}
      <LanguagePreferenceCard />

      {/* Strict 11-Field Staff Profile Form */}
      <form
        onSubmit={handleSubmit}
        className="p-5 sm:p-7 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md space-y-6"
      >
        {/* 1. Personal & Contact Details */}
        <div className="space-y-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#6e746f] dark:text-[#a8b8aa] flex items-center gap-2">
            <User className="w-4 h-4 text-[#1d4ed8]" />
            <span>Personal & Contact Information</span>
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="md:col-span-2">
              <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da] mb-1">
                Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#8a8a8a] absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter full official name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da] mb-1">
                Phone Number *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#8a8a8a] absolute left-3.5 top-2.5" />
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+234 803 000 0000"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da] mb-1">
                WhatsApp Number *
              </label>
              <div className="relative">
                <MessageCircle className="w-4 h-4 text-emerald-600 absolute left-3.5 top-2.5" />
                <input
                  type="tel"
                  required
                  value={formData.whatsapp}
                  onChange={e => setFormData({ ...formData, whatsapp: e.target.value })}
                  placeholder="+234 803 000 0000"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da] mb-1">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8a8a8a] absolute left-3.5 top-2.5" />
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  placeholder="staff@m2hotels.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da] mb-1">
                Home Address *
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#8a8a8a] absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  required
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Street, Area, City, State"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2. Identity & Bank Account Details */}
        <div className="pt-4 border-t border-[#e2ddd4] dark:border-[#313d33] space-y-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#6e746f] dark:text-[#a8b8aa] flex items-center gap-2">
            <Landmark className="w-4 h-4 text-emerald-600" />
            <span>Identity & Salary Bank Account</span>
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da] mb-1">
                NIN (National Identification Number) *
              </label>
              <input
                type="text"
                required
                value={formData.nin}
                onChange={e => setFormData({ ...formData, nin: e.target.value })}
                placeholder="11-digit NIN"
                className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] font-mono text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da] mb-1">
                BVN (Bank Verification Number) *
              </label>
              <input
                type="text"
                required
                value={formData.bvn}
                onChange={e => setFormData({ ...formData, bvn: e.target.value })}
                placeholder="11-digit BVN"
                className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] font-mono text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da] mb-1">
                Account Number *
              </label>
              <div className="relative">
                <CreditCard className="w-4 h-4 text-[#8a8a8a] absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  required
                  value={formData.accountNumber}
                  onChange={e => setFormData({ ...formData, accountNumber: e.target.value })}
                  placeholder="10-digit NUBAN account number"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] font-mono text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da] mb-1">
                Bank Name *
              </label>
              <input
                list="m2-nigerian-banks"
                type="text"
                required
                value={formData.bankName}
                onChange={e => setFormData({ ...formData, bankName: e.target.value })}
                placeholder="Select or type bank name"
                className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]"
              />
              <datalist id="m2-nigerian-banks">
                {NIGERIAN_BANKS.map(bank => (
                  <option key={bank} value={bank} />
                ))}
              </datalist>
            </div>
          </div>
        </div>

        {/* 3. Next of Kin Details */}
        <div className="pt-4 border-t border-[#e2ddd4] dark:border-[#313d33] space-y-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#6e746f] dark:text-[#a8b8aa] flex items-center gap-2">
            <Heart className="w-4 h-4 text-[#c97c5d]" />
            <span>Next of Kin</span>
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da] mb-1">
                Next of Kin Name *
              </label>
              <input
                type="text"
                required
                value={formData.nextOfKinName}
                onChange={e => setFormData({ ...formData, nextOfKinName: e.target.value })}
                placeholder="Full name of next of kin"
                className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#3a423c] dark:text-[#d9e5da] mb-1">
                Next of Kin Phone Number *
              </label>
              <input
                type="tel"
                required
                value={formData.nextOfKinPhone}
                onChange={e => setFormData({ ...formData, nextOfKinPhone: e.target.value })}
                placeholder="+234 803 000 0000"
                className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]"
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="pt-4 border-t border-[#e2ddd4] dark:border-[#313d33] flex justify-end">
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-extrabold text-xs shadow-lg transition cursor-pointer flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Save & Sync Staff Profile</span>
          </button>
        </div>
      </form>
    </div>
  );
};
