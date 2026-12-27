import React, { useState } from 'react';
import { 
  Building2, CheckCircle2, XCircle, Plus, Trash2, Edit3, 
  ShieldCheck, Phone, Mail, Check,
  KeyRound, Copy, Share2, Search, RefreshCw, AlertTriangle, X, UserPlus, Download
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { getBranchLiveCounts } from '../../utils/hotelMetrics';
import { HotelBranch, ManagerAccount, ManagerAccountStatus } from '../../types';

interface SharedCredentialState {
  hotelName: string;
  managerName: string;
  uid: string;
  phone: string;
  email?: string;
  status: ManagerAccountStatus;
  temporaryPassword?: string;
  mode: 'created' | 'reset' | 'share_existing';
}

export const AdminHotelsManagement: React.FC = () => {
  const { 
    branches, toggleBranchStatus, addBranch, updateBranch, deleteBranch,
    managerAccounts, createManagerAccount, resetManagerPassword, updateManagerAccount,
    rooms, bookings, receptionAccounts, staff
  } = useApp();
  const { showToast } = useToast();

  const [branchSearchQuery, setBranchSearchQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showAddBranchModal, setShowAddBranchModal] = useState(false);
  const [createManagerWithBranch, setCreateManagerWithBranch] = useState(true);
  const [branchManagerPhone, setBranchManagerPhone] = useState('+234 801 234 5678');
  const [branchManagerEmail, setBranchManagerEmail] = useState('');
  const [sharedCredential, setSharedCredential] = useState<SharedCredentialState | null>(null);
  const [editingHotelBranch, setEditingHotelBranch] = useState<HotelBranch | null>(null);
  const [editingManager, setEditingManager] = useState<ManagerAccount | null>(null);
  const [editHotelForm, setEditHotelForm] = useState({
    name: '',
    city: '',
    address: '',
    phone: '',
    totalRooms: 0,
    managerName: '',
    managerPhone: '',
    managerEmail: '',
    managerStatus: 'active' as ManagerAccountStatus,
    managerNotes: '',
    managerBranch: ''
  });
  const [provisioningBranch, setProvisioningBranch] = useState<HotelBranch | null>(null);
  const [deletingBranch, setDeletingBranch] = useState<HotelBranch | null>(null);
  const [deleteLinkedAccounts, setDeleteLinkedAccounts] = useState(true);
  const [provisionForm, setProvisionForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    notes: ''
  });
  const [isBusy, setIsBusy] = useState(false);



  // New branch form state
  const [branchForm, setBranchForm] = useState({
    name: '',
    city: 'Lagos / Lekki Phase 1',
    location: 'Lekki Phase 1, Lagos, Nigeria',
    address: 'Admiralty Way, Lekki Phase 1, Lagos',
    phone: '+234 801 234 5678',
    totalRooms: 0,
    occupiedRooms: 0,
    occupancyRate: 0,
    revenueToday: 0,
    managerName: 'Olumide Bakare',
    status: 'active' as const,
    totalStaff: 0,
    receptionAdminsCount: 0,
    roomServicesCount: 0
  });

  const copyValue = async (text: string, key: string, label = 'Copied to clipboard.') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast(label, 'success');
      window.setTimeout(() => setCopiedKey(prev => (prev === key ? null : prev)), 2000);
    } catch {
      showToast('Copy failed. Please select and copy manually.', 'error');
    }
  };

  const buildLoginPacket = (cred: SharedCredentialState) => {
    const lines = [
      'M2 HOTEL SERVICES — MANAGER LOGIN DETAILS',
      `Hotel: ${cred.hotelName}`,
      `Manager: ${cred.managerName}`,
      `Manager UID: ${cred.uid}`,
      `Phone: ${cred.phone}`,
      ...(cred.email ? [`Email: ${cred.email}`] : []),
      `Status: ${cred.status.toUpperCase()}`,
      ...(cred.temporaryPassword
        ? [`Password: ${cred.temporaryPassword}`, '(Default role password — ready to sign in immediately.)']
        : ['Password: Default 12345 (or custom password if changed by manager).']),
      `Portal: ${typeof window !== 'undefined' ? window.location.origin : ''}`
    ];
    return lines.join('\n');
  };

  const handleShareCredential = async (cred: SharedCredentialState) => {
    setSharedCredential(cred);
    const text = buildLoginPacket(cred);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Manager Login — ${cred.hotelName}`,
          text
        });
      } catch {
        // user dismissed share sheet — modal remains open for manual copy/share
      }
    }
  };

  const handleDownloadCredSlip = (cred: SharedCredentialState) => {
    const blob = new Blob([buildLoginPacket(cred)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cred.uid}_hotel_login.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Downloaded login slip.', 'success');
  };

  const getManagersForBranch = (branchName: string) =>
    managerAccounts.filter(m => m.branch.toLowerCase() === branchName.toLowerCase());

  const filteredBranches = branches.filter(b => {
    const q = branchSearchQuery.trim().toLowerCase();
    if (!q) return true;
    const mgrs = getManagersForBranch(b.name);
    const mgrHay = mgrs.map(m => `${m.fullName} ${m.uid} ${m.phone} ${m.email || ''}`).join(' ').toLowerCase();
    return `${b.name} ${b.city} ${b.address} ${b.managerName} ${b.phone} ${mgrHay}`.toLowerCase().includes(q);
  });

  const openEditHotelModal = (branch: HotelBranch, manager?: ManagerAccount) => {
    setEditingHotelBranch(branch);
    setEditingManager(manager || null);
    setEditHotelForm({
      name: branch.name,
      city: branch.city,
      address: branch.address,
      phone: branch.phone,
      totalRooms: branch.totalRooms,
      managerName: manager?.fullName || branch.managerName,
      managerPhone: manager?.phone || branch.phone,
      managerEmail: manager?.email || '',
      managerStatus: manager?.status || 'active',
      managerNotes: manager?.notes || '',
      managerBranch: manager?.branch || branch.name
    });
  };

  const handleSaveHotelAndManager = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHotelBranch || isBusy) return;
    setIsBusy(true);
    try {
      const nextHotelName = editHotelForm.name.trim() || editingHotelBranch.name;
      updateBranch(editingHotelBranch.id, {
        name: nextHotelName,
        city: editHotelForm.city.trim() || editingHotelBranch.city,
        address: editHotelForm.address.trim() || editingHotelBranch.address,
        phone: editHotelForm.phone.trim() || editingHotelBranch.phone,
        totalRooms: Number(editHotelForm.totalRooms) || 0,
        managerName: editHotelForm.managerName.trim() || editingHotelBranch.managerName
      });

      if (editingManager) {
        const targetBranch =
          editHotelForm.managerBranch && editHotelForm.managerBranch !== editingHotelBranch.name
            ? editHotelForm.managerBranch
            : nextHotelName;
        await updateManagerAccount(editingManager.uid, {
          fullName: editHotelForm.managerName,
          phone: editHotelForm.managerPhone,
          email: editHotelForm.managerEmail,
          notes: editHotelForm.managerNotes,
          status: editHotelForm.managerStatus,
          branch: targetBranch
        });
      }

      showToast(`Updated ${nextHotelName}${editingManager ? ' & manager login details' : ''}.`, 'success');
      setEditingHotelBranch(null);
      setEditingManager(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleResetHotelManagerPassword = async (branch: HotelBranch, manager: ManagerAccount) => {
    setIsBusy(true);
    try {
      const res = await resetManagerPassword(manager.uid);
      if (!res) return;
      setSharedCredential({
        hotelName: branch.name,
        managerName: res.account.fullName,
        uid: res.account.uid,
        phone: res.account.phone,
        email: res.account.email,
        status: res.account.status,
        temporaryPassword: res.temporaryPassword,
        mode: 'reset'
      });
      showToast(`Password reset to ${res.temporaryPassword} for ${res.account.uid}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Password reset failed.', 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const openProvisionManagerModal = (branch: HotelBranch) => {
    setProvisioningBranch(branch);
    setProvisionForm({
      fullName: branch.managerName || '',
      phone: branch.phone || '',
      email: '',
      notes: ''
    });
  };

  const handleProvisionManagerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provisioningBranch || isBusy) return;
    setIsBusy(true);
    try {
      const res = await createManagerAccount({
        fullName: provisionForm.fullName,
        phone: provisionForm.phone,
        email: provisionForm.email || undefined,
        branch: provisioningBranch.name,
        notes: provisionForm.notes || undefined,
        status: 'active'
      });
      setSharedCredential({
        hotelName: provisioningBranch.name,
        managerName: res.account.fullName,
        uid: res.account.uid,
        phone: res.account.phone,
        email: res.account.email,
        status: res.account.status,
        temporaryPassword: res.temporaryPassword,
        mode: 'created'
      });
      setProvisioningBranch(null);
      showToast(`Generated Manager UID ${res.account.uid} for ${provisioningBranch.name}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create manager login.', 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleAddBranchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchForm.name.trim() || isBusy) return;
    setIsBusy(true);
    try {
      addBranch(branchForm);
      if (createManagerWithBranch && branchForm.managerName.trim() && branchManagerPhone.trim()) {
        const res = await createManagerAccount({
          fullName: branchForm.managerName.trim(),
          phone: branchManagerPhone.trim(),
          email: branchManagerEmail.trim() || undefined,
          branch: branchForm.name.trim(),
          status: 'active'
        });
        setSharedCredential({
          hotelName: branchForm.name.trim(),
          managerName: res.account.fullName,
          uid: res.account.uid,
          phone: res.account.phone,
          email: res.account.email,
          status: res.account.status,
          temporaryPassword: res.temporaryPassword,
          mode: 'created'
        });
        showToast(`Hotel registered with Manager UID ${res.account.uid}.`, 'success');
      } else {
        showToast(`Registered hotel "${branchForm.name.trim()}".`, 'success');
      }
      setShowAddBranchModal(false);
      setBranchManagerEmail('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Hotel registration failed.', 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmDeleteHotel = async () => {
    if (!deletingBranch || isBusy) return;
    setIsBusy(true);
    try {
      const hotelName = deletingBranch.name;
      const res = await deleteBranch(deletingBranch.id, deleteLinkedAccounts);
      setDeletingBranch(null);
      showToast(
        res.cloudDeleted
          ? `Deleted "${hotelName}" from the app and Firestore database.`
          : `Deleted "${hotelName}" from the app and local database.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete hotel.', 'error');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#1b231d] text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-[#2d3a30]">
        <div className="relative z-10 space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2c5530]/80 border border-[#3e7544] text-[#b7e3bd] text-xs font-bold uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5 text-[#b7e3bd]" />
            <span>Registered Hotels & Manager Provisioning</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f8f5f0]">
            Registered Hotels Management
          </h1>
          <p className="text-xs sm:text-sm text-[#a19b8f] leading-relaxed">
            Register and activate hotel branches, manage linked Manager UID login details, or remove inactive hotels. Staff list and payroll belong to the Manager role, and room service belongs to the Reception role.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowAddBranchModal(true)}
            className="px-4 py-2.5 rounded-2xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-xs shadow-md flex items-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Register New Hotel</span>
          </button>
        </div>
      </div>

      {/* REGISTERED HOTELS & MANAGER LOGIN DETAILS */}
      <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#8a8a8a] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={branchSearchQuery}
                onChange={e => setBranchSearchQuery(e.target.value)}
                placeholder="Search hotel, city, manager name, UID, phone..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs focus:outline-none focus:ring-2 focus:ring-[#2c5530]"
              />
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold text-[#6c756d] dark:text-[#b5b0a6]">
              <span>{filteredBranches.length} Hotel(s)</span>
              <span>•</span>
              <span className="text-[#0f766e] dark:text-teal-300">{managerAccounts.length} Manager Login(s)</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredBranches.map(b => {
              const branchManagers = getManagersForBranch(b.name);
              const primaryManager = branchManagers[0];

              return (
                <div
                  key={b.id}
                  className={`p-5 rounded-3xl border-2 transition-all flex flex-col justify-between gap-4 ${
                    b.status === 'active'
                      ? 'bg-white dark:bg-[#212922] border-[#2c5530]/35 shadow-md'
                      : 'bg-[#f9f7f4] dark:bg-[#1a211c] border-red-500/35 opacity-85'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0] leading-snug">{b.name}</h3>
                        <p className="text-[11px] text-[#8a8a8a]">{b.city}</p>
                      </div>
                      <button
                        onClick={() => toggleBranchStatus(b.id)}
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold cursor-pointer transition whitespace-nowrap flex-shrink-0 ${
                          b.status === 'active'
                            ? 'bg-[#2c5530]/15 text-[#2c5530] dark:text-[#b7e3bd] hover:bg-[#2c5530]/25'
                            : 'bg-red-500/15 text-red-600 dark:text-red-400 hover:bg-red-500/25'
                        }`}
                      >
                        {b.status === 'active' ? 'Active' : 'Deactivated'}
                      </button>
                    </div>

                    <div className="space-y-1 text-xs text-[#5a6a5d] dark:text-[#cad8ce]">
                      <p><span className="font-semibold text-[#2c332d] dark:text-[#ede8e0]">Address:</span> {b.address}</p>
                      <p><span className="font-semibold text-[#2c332d] dark:text-[#ede8e0]">Hotel Phone:</span> {b.phone}</p>
                    </div>

                    {/* Linked Manager Login Details Box */}
                    <div className="p-3.5 rounded-2xl bg-[#0f766e]/8 dark:bg-[#0f766e]/15 border border-[#0f766e]/30 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#0f766e] dark:text-teal-300">
                          <KeyRound className="w-3.5 h-3.5" /> Manager Login Details
                        </span>
                        {primaryManager && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                              primaryManager.status === 'active'
                                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : primaryManager.status === 'suspended'
                                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                                : 'bg-red-500/20 text-red-700 dark:text-red-300'
                            }`}
                          >
                            {primaryManager.status}
                          </span>
                        )}
                      </div>

                      {branchManagers.length > 0 ? (
                        <div className="space-y-2.5">
                          {branchManagers.map(mgr => {
                            const credObj: SharedCredentialState = {
                              hotelName: b.name,
                              managerName: mgr.fullName,
                              uid: mgr.uid,
                              phone: mgr.phone,
                              email: mgr.email,
                              status: mgr.status,
                              mode: 'share_existing'
                            };
                            return (
                              <div key={mgr.uid} className="space-y-1.5 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-extrabold text-[#2c332d] dark:text-white truncate">{mgr.fullName}</span>
                                  <button
                                    type="button"
                                    onClick={() => openEditHotelModal(b, mgr)}
                                    className="text-[10px] font-bold text-[#0f766e] dark:text-teal-300 hover:underline flex items-center gap-1 cursor-pointer flex-shrink-0"
                                  >
                                    <Edit3 className="w-3 h-3" /> Edit
                                  </button>
                                </div>

                                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#1a211c] border border-[#0f766e]/25">
                                  <div className="min-w-0">
                                    <span className="text-[9px] font-bold uppercase text-[#8a8a8a] block leading-none">Manager UID</span>
                                    <span className="font-mono font-black text-xs text-[#0f766e] dark:text-teal-300 truncate block">{mgr.uid}</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => copyValue(mgr.uid, `uid-${mgr.uid}`, `Copied UID ${mgr.uid}`)}
                                    className="p-1.5 rounded-lg bg-[#0f766e]/10 hover:bg-[#0f766e]/20 text-[#0f766e] dark:text-teal-300 cursor-pointer flex-shrink-0"
                                    title="Copy Manager UID"
                                  >
                                    {copiedKey === `uid-${mgr.uid}` ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                  </button>
                                </div>

                                <div className="text-[11px] text-[#4d564e] dark:text-[#cad8ce] space-y-0.5">
                                  <p className="flex items-center gap-1.5 truncate"><Phone className="w-3 h-3 flex-shrink-0" /> {mgr.phone}</p>
                                  {mgr.email && <p className="flex items-center gap-1.5 truncate"><Mail className="w-3 h-3 flex-shrink-0" /> {mgr.email}</p>}
                                  <p className="text-[10px] text-[#8a8a8a]">
                                    Password: {mgr.mustChangePassword ? 'Temporary (reset to set 12345)' : 'Default 12345 / Active (PBKDF2 hashed)'}
                                  </p>
                                </div>

                                <div className="grid grid-cols-3 gap-1.5 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => copyValue(buildLoginPacket(credObj), `pkt-${mgr.uid}`, 'Copied manager login details.')}
                                    className="py-1.5 px-2 rounded-xl bg-white dark:bg-[#1a211c] hover:bg-[#ede8e0] dark:hover:bg-[#2a352c] border border-[#e2ddd4] dark:border-[#354337] text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                  >
                                    {copiedKey === `pkt-${mgr.uid}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                    Copy
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleShareCredential(credObj)}
                                    className="py-1.5 px-2 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                  >
                                    <Share2 className="w-3 h-3" /> Share
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleResetHotelManagerPassword(b, mgr)}
                                    className="py-1.5 px-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                  >
                                    <RefreshCw className="w-3 h-3" /> Reset PW
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="space-y-2 text-xs">
                          <p className="text-[11px] text-[#5a6a5d] dark:text-[#cad8ce]">
                            Listed Manager: <strong>{b.managerName || 'Not assigned'}</strong> — no UID login generated yet.
                          </p>
                          <button
                            type="button"
                            onClick={() => openProvisionManagerModal(b)}
                            className="w-full py-2 px-3 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <UserPlus className="w-3.5 h-3.5" /> Generate Manager Login UID
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#ede8e0] dark:border-[#2b362d] text-xs">
                    <div className="flex items-center gap-5">
                      {(() => {
                        const live = getBranchLiveCounts(b.name, { rooms, staff, bookings });
                        return (
                          <>
                            <div>
                              <span className="text-[10px] text-[#8a8a8a] block">Live Rooms</span>
                              <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">{live.totalRooms} Rooms</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-[#8a8a8a] block">Live Staff</span>
                              <span className="font-bold text-[#2c5530] dark:text-[#b7e3bd]">{live.totalStaff}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-[#8a8a8a] block">Checked In</span>
                              <span className="font-bold text-[#c97c5d]">{live.checkedInRooms}</span>
                            </div>
                          </>
                        );
                      })()}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteLinkedAccounts(true);
                          setDeletingBranch(b);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-600 text-red-600 hover:text-white border border-red-500/30 font-bold text-[11px] flex items-center gap-1 cursor-pointer transition"
                      >
                        <Trash2 className="w-3 h-3" /> Delete Hotel
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditHotelModal(b, primaryManager)}
                        className="px-3 py-1.5 rounded-xl bg-[#ede8e0] dark:bg-[#2a352c] hover:bg-[#e2ddd4] text-[#2c332d] dark:text-[#f8f5f0] font-bold text-[11px] flex items-center gap-1 cursor-pointer transition"
                      >
                        <Edit3 className="w-3 h-3" /> Update Hotel
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
      </div>

      {/* MODAL: ADD BRANCH */}
      {showAddBranchModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#ede8e0] dark:border-[#2b362d] pb-3">
              <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">Activate New Hotel Branch</h3>
              <button onClick={() => setShowAddBranchModal(false)} className="text-[#8a8a8a] hover:text-black dark:hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddBranchSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Branch Name</label>
                <input
                  type="text"
                  required
                  value={branchForm.name}
                  onChange={e => setBranchForm({ ...branchForm, name: e.target.value })}
                  placeholder="e.g. M2 Royal Suites (Calabar)"
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">City / State</label>
                  <input
                    type="text"
                    required
                    value={branchForm.city}
                    onChange={e => setBranchForm({ ...branchForm, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Total Rooms</label>
                  <input
                    type="number"
                    required
                    value={branchForm.totalRooms}
                    onChange={e => setBranchForm({ ...branchForm, totalRooms: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Full Physical Address</label>
                <input
                  type="text"
                  required
                  value={branchForm.address}
                  onChange={e => setBranchForm({ ...branchForm, address: e.target.value })}
                  placeholder="Plot 5, Marian Road, Calabar"
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">General Manager Name</label>
                <input
                  type="text"
                  required
                  value={branchForm.managerName}
                  onChange={e => setBranchForm({ ...branchForm, managerName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                />
              </div>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#0f766e]/10 border border-[#0f766e]/30 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createManagerWithBranch}
                  onChange={e => setCreateManagerWithBranch(e.target.checked)}
                  className="rounded"
                />
                <span className="font-bold text-[#0f766e] dark:text-teal-300">
                  Also generate Manager Login UID (Password: 12345)
                </span>
              </label>

              {createManagerWithBranch && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Manager Phone</label>
                    <input
                      type="text"
                      required
                      value={branchManagerPhone}
                      onChange={e => setBranchManagerPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Manager Email</label>
                    <input
                      type="email"
                      value={branchManagerEmail}
                      onChange={e => setBranchManagerEmail(e.target.value)}
                      placeholder="optional"
                      className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isBusy}
                className="w-full py-2.5 rounded-2xl bg-[#2c5530] text-white font-bold text-xs cursor-pointer shadow-md mt-2"
              >
                {isBusy ? 'Provisioning...' : 'Provision & Activate Hotel'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT HOTEL & MANAGER LOGIN DETAILS */}
      {editingHotelBranch && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-white dark:bg-[#212922] border-2 border-[#0f766e] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#ede8e0] dark:border-[#2b362d] pb-3">
              <div>
                <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
                  Update Hotel & Manager Login
                </h3>
                {editingManager && (
                  <p className="text-[11px] font-mono text-[#0f766e] dark:text-teal-300 font-bold">{editingManager.uid}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingHotelBranch(null);
                  setEditingManager(null);
                }}
                className="p-1.5 rounded-xl bg-[#f8f5f0] dark:bg-[#2a352c] text-[#8a8a8a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveHotelAndManager} className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-[#f8f5f0] dark:bg-[#1a211c] space-y-2.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-[#2c5530] dark:text-[#b7e3bd]">Hotel Details</p>
                <div>
                  <label className="block font-bold mb-1">Hotel Name</label>
                  <input
                    type="text"
                    required
                    value={editHotelForm.name}
                    onChange={e => setEditHotelForm({ ...editHotelForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold mb-1">City / State</label>
                    <input
                      type="text"
                      required
                      value={editHotelForm.city}
                      onChange={e => setEditHotelForm({ ...editHotelForm, city: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Total Rooms</label>
                    <input
                      type="number"
                      required
                      value={editHotelForm.totalRooms}
                      onChange={e => setEditHotelForm({ ...editHotelForm, totalRooms: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold mb-1">Hotel Phone</label>
                    <input
                      type="text"
                      required
                      value={editHotelForm.phone}
                      onChange={e => setEditHotelForm({ ...editHotelForm, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Address</label>
                    <input
                      type="text"
                      required
                      value={editHotelForm.address}
                      onChange={e => setEditHotelForm({ ...editHotelForm, address: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337]"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#0f766e]/10 border border-[#0f766e]/30 space-y-2.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-[#0f766e] dark:text-teal-300">
                  {editingManager ? `Manager Account (${editingManager.uid})` : 'Assigned Manager Name'}
                </p>
                <div>
                  <label className="block font-bold mb-1">Manager Full Name</label>
                  <input
                    type="text"
                    required
                    value={editHotelForm.managerName}
                    onChange={e => setEditHotelForm({ ...editHotelForm, managerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
                {editingManager && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold mb-1">Manager Phone</label>
                        <input
                          type="text"
                          required
                          value={editHotelForm.managerPhone}
                          onChange={e => setEditHotelForm({ ...editHotelForm, managerPhone: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337]"
                        />
                      </div>
                      <div>
                        <label className="block font-bold mb-1">Manager Email</label>
                        <input
                          type="email"
                          value={editHotelForm.managerEmail}
                          onChange={e => setEditHotelForm({ ...editHotelForm, managerEmail: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337]"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold mb-1">Login Status</label>
                        <select
                          value={editHotelForm.managerStatus}
                          onChange={e => setEditHotelForm({ ...editHotelForm, managerStatus: e.target.value as ManagerAccountStatus })}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] font-bold"
                        >
                          <option value="active">Active</option>
                          <option value="suspended">Suspended</option>
                          <option value="revoked">Revoked</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold mb-1">Reassign Hotel</label>
                        <select
                          value={editHotelForm.managerBranch}
                          onChange={e => setEditHotelForm({ ...editHotelForm, managerBranch: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] font-semibold"
                        >
                          {branches.map(br => (
                            <option key={br.id} value={br.name}>{br.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Notes</label>
                      <input
                        type="text"
                        value={editHotelForm.managerNotes}
                        onChange={e => setEditHotelForm({ ...editHotelForm, managerNotes: e.target.value })}
                        placeholder="Optional notes"
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337]"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingHotelBranch(null);
                    setEditingManager(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#ede8e0] dark:bg-[#2a352c] font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isBusy}
                  className="px-5 py-2 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white font-black cursor-pointer"
                >
                  {isBusy ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PROVISION MANAGER FOR EXISTING HOTEL */}
      {provisioningBranch && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#212922] border-2 border-[#0f766e] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#ede8e0] dark:border-[#2b362d] pb-3">
              <div>
                <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">Generate Manager Login</h3>
                <p className="text-[11px] text-[#0f766e] dark:text-teal-300 font-bold">{provisioningBranch.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setProvisioningBranch(null)}
                className="p-1.5 rounded-xl bg-[#f8f5f0] dark:bg-[#2a352c] text-[#8a8a8a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleProvisionManagerSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Manager Full Name *</label>
                <input
                  type="text"
                  required
                  value={provisionForm.fullName}
                  onChange={e => setProvisionForm({ ...provisionForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={provisionForm.phone}
                  onChange={e => setProvisionForm({ ...provisionForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Email (Optional)</label>
                <input
                  type="email"
                  value={provisionForm.email}
                  onChange={e => setProvisionForm({ ...provisionForm, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                />
              </div>
              <button
                type="submit"
                disabled={isBusy}
                className="w-full py-2.5 rounded-2xl bg-[#0f766e] hover:bg-[#115e59] text-white font-black cursor-pointer"
              >
                {isBusy ? 'Generating...' : 'Generate UID & Password'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: COPY & SHARE MANAGER LOGIN CREDENTIALS */}
      {sharedCredential && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#0b1f1d] text-white border-2 border-[#0f766e] shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#facc15] text-[#1a1400] text-[10px] font-black uppercase">
                  <KeyRound className="w-3 h-3" />
                  {sharedCredential.mode === 'created'
                    ? 'New Manager Login Created'
                    : sharedCredential.mode === 'reset'
                    ? 'Password Reset'
                    : 'Share Manager Login'}
                </span>
                <h3 className="text-lg font-black mt-2">{sharedCredential.hotelName}</h3>
                <p className="text-xs text-teal-200">{sharedCredential.managerName}</p>
              </div>
              <button
                type="button"
                onClick={() => setSharedCredential(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-black/35 border border-white/15 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase text-teal-300 font-bold block">Manager UID</span>
                  <span className="font-mono font-black text-base tracking-wide">{sharedCredential.uid}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue(sharedCredential.uid, 'modal-uid', 'Copied Manager UID.')}
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'modal-uid' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy
                </button>
              </div>

              {sharedCredential.temporaryPassword && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase text-amber-300 font-bold block">Default Password</span>
                    <span className="font-mono font-black text-sm text-amber-200 break-all">{sharedCredential.temporaryPassword}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyValue(sharedCredential.temporaryPassword!, 'modal-pw', 'Copied password.')}
                    className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#1a1400] text-[11px] font-black flex items-center gap-1 cursor-pointer flex-shrink-0"
                  >
                    {copiedKey === 'modal-pw' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    Copy
                  </button>
                </div>
              )}

              <div className="pt-2 border-t border-white/10 text-[11px] text-teal-100/90 space-y-0.5">
                <p>Phone: <strong>{sharedCredential.phone}</strong></p>
                {sharedCredential.email && <p>Email: <strong>{sharedCredential.email}</strong></p>}
              </div>
            </div>

            {sharedCredential.temporaryPassword && (
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-[11px] text-amber-100 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>Sign in directly using the Manager UID above and password <strong>{sharedCredential.temporaryPassword}</strong> (stored securely as a PBKDF2-SHA256 hash).</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => copyValue(buildLoginPacket(sharedCredential), 'modal-all', 'Copied full login details.')}
                className="py-2.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedKey === 'modal-all' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                Copy All Details
              </button>
              <button
                type="button"
                onClick={() => handleDownloadCredSlip(sharedCredential)}
                className="py-2.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download Slip
              </button>
              <a
                href={`https://wa.me/${sharedCredential.phone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(buildLoginPacket(sharedCredential))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#1fb858] text-[#052e16] text-xs font-black flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" />
                WhatsApp
              </a>
              <a
                href={`mailto:${sharedCredential.email || ''}?subject=${encodeURIComponent(`M2 Manager Login — ${sharedCredential.hotelName}`)}&body=${encodeURIComponent(buildLoginPacket(sharedCredential))}`}
                className="py-2.5 px-3 rounded-xl bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#041026] text-xs font-black flex items-center justify-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5" />
                Email
              </a>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRM PERMANENT HOTEL DELETE */}
      {deletingBranch && (() => {
        const lower = deletingBranch.name.trim().toLowerCase();
        const mgrCount = managerAccounts.filter(m => m.branch.trim().toLowerCase() === lower).length;
        const recCount = receptionAccounts.filter(r => r.branch.trim().toLowerCase() === lower).length;
        const roomCount = rooms.filter(r => r.branch.trim().toLowerCase() === lower).length;
        const bookingCount = bookings.filter(bk => bk.branch.trim().toLowerCase() === lower).length;

        return (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1f1717] border-2 border-red-500/50 shadow-2xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-red-500/15 text-red-600 dark:text-red-400">
                    <Trash2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-[#2c332d] dark:text-white">Delete Hotel Permanently?</h3>
                    <p className="text-xs font-bold text-red-600 dark:text-red-400">{deletingBranch.name}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeletingBranch(null)}
                  className="p-1.5 rounded-xl bg-[#f8f5f0] dark:bg-white/10 text-[#8a8a8a] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/25 text-xs text-[#3b1c1c] dark:text-red-100 space-y-1.5">
                <p>This action removes the hotel from the app, wipes its isolated database partition, and deletes its Firestore database records:</p>
                <ul className="list-disc list-inside text-[11px] font-semibold space-y-0.5 pt-1">
                  <li>{roomCount} Room record(s)</li>
                  <li>{bookingCount} Booking record(s)</li>
                  <li>{mgrCount} Manager login UID(s)</li>
                  <li>{recCount} Reception login UID(s)</li>
                </ul>
              </div>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#f8f5f0] dark:bg-white/5 border border-[#e2ddd4] dark:border-white/10 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={deleteLinkedAccounts}
                  onChange={e => setDeleteLinkedAccounts(e.target.checked)}
                />
                <span className="font-semibold text-[#2c332d] dark:text-[#ede8e0]">
                  Also delete linked Manager & Reception login accounts
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setDeletingBranch(null)}
                  className="px-4 py-2 rounded-xl bg-[#ede8e0] dark:bg-white/10 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleConfirmDeleteHotel}
                  className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {isBusy ? 'Deleting...' : 'Delete Permanently'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
