import React, { useEffect, useRef, useState } from 'react';
import {
  ShieldCheck,
  Search,
  RefreshCw,
  Eye,
  CheckCircle2,
  XCircle,
  Settings,
  History,
  FileText,
  Bell,
  Plus,
  Loader2,
  Lock,
  X,
  Layers,
  Send,
  AlertTriangle,
} from 'lucide-react';
import { useUas } from '../../context/UasContext';
import { useApp } from '../../context/AppContext';
import { useFirebase } from '../../context/FirebaseContext';
import { useToast } from '../../context/ToastContext';
import { fetchAuthorizedReceiptBlobUrl } from '../../uas/client';
import { formatUtcDate } from '../../uas/dateEngine';
import { UasAppId, UasCurrencyCode, UasPaymentRequest } from '../../uas/types';
import { UasStatusBadge } from './UasStatusBadge';

type AdminSubTab = 'organizations' | 'payments' | 'config' | 'history' | 'audit' | 'notifications';

export const SuperAdminSubscriptionDashboard: React.FC = () => {
  const {
    adminOverview,
    needsSuperAdminGoogleAuth,
    isLoading,
    error,
    refreshAdminOverview,
    savePlanConfig,
    registerOrg,
    approvePayment,
    rejectPayment,
    renewOrgSubscription,
    markNotificationRead,
  } = useUas();
  const { branches } = useApp();
  const { signInWithGoogle } = useFirebase();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminSubTab>('payments');
  const [appFilter, setAppFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  // Receipt preview & verification modal
  const [previewReq, setPreviewReq] = useState<UasPaymentRequest | null>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState<string>('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [paymentVerified, setPaymentVerified] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);

  // Config editor state
  const [editingAppId, setEditingAppId] = useState<UasAppId>('m2_hotels');
  const [cfgPrice, setCfgPrice] = useState('');
  const [cfgCurrency, setCfgCurrency] = useState<UasCurrencyCode>('NGN');
  const [cfgBankName, setCfgBankName] = useState('');
  const [cfgAccountName, setCfgAccountName] = useState('');
  const [cfgAccountNumber, setCfgAccountNumber] = useState('');
  const [cfgBranchSwift, setCfgBranchSwift] = useState('');
  const [cfgInstructions, setCfgInstructions] = useState('');
  const [cfgEmail, setCfgEmail] = useState('');
  const [cfgPhone, setCfgPhone] = useState('');
  const [savedNotice, setSavedNotice] = useState<{
    appName: string;
    priceLabel: string;
    bankName: string;
    accountNumber: string;
    notifiedCount: number;
    savedAt: string;
  } | null>(null);
  const loadedCfgKeyRef = useRef<string | null>(null);

  // Register new org state
  const [showNewOrg, setShowNewOrg] = useState(false);
  const [newOrgApp, setNewOrgApp] = useState<UasAppId>('m2_hotels');
  const [newOrgId, setNewOrgId] = useState('');
  const [newOrgName, setNewOrgName] = useState('');

  useEffect(() => {
    if (!adminOverview) return;
    const cfg = adminOverview.configs.find((c) => c.appId === editingAppId);
    if (!cfg) return;
    const nextKey = `${editingAppId}:${cfg.updatedAt}`;
    if (loadedCfgKeyRef.current === nextKey) return;
    loadedCfgKeyRef.current = nextKey;
    setCfgPrice(String(cfg.annualPrice));
    setCfgCurrency(cfg.currency);
    setCfgBankName(cfg.bankDetails.bankName);
    setCfgAccountName(cfg.bankDetails.accountName);
    setCfgAccountNumber(cfg.bankDetails.accountNumber);
    setCfgBranchSwift(cfg.bankDetails.branchOrSwift || '');
    setCfgInstructions(cfg.bankDetails.paymentInstructions || '');
    setCfgEmail(cfg.supportContactEmail);
    setCfgPhone(cfg.supportContactPhone);
  }, [adminOverview, editingAppId]);

  useEffect(() => {
    return () => {
      if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
    };
  }, [previewBlobUrl]);

  const handleOpenPreview = async (req: UasPaymentRequest) => {
    if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
    setPreviewReq(req);
    setPreviewBlobUrl(null);
    setPaymentVerified(false);
    setRejectReason('');
    setShowRejectBox(false);
    setPreviewLoading(true);
    try {
      const { blobUrl, mimeType } = await fetchAuthorizedReceiptBlobUrl(req.receiptId);
      setPreviewBlobUrl(blobUrl);
      setPreviewMime(mimeType);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to preview receipt.', 'error');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleClosePreview = () => {
    if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
    setPreviewBlobUrl(null);
    setPreviewReq(null);
    setPaymentVerified(false);
    setShowRejectBox(false);
    setRejectReason('');
  };

  const handleApprove = async () => {
    if (!previewReq) return;
    if (!paymentVerified) {
      showToast('Confirm independent payment verification first.', 'error');
      return;
    }
    setActionBusy(true);
    try {
      await approvePayment(previewReq.id, true);
      showToast('Payment approved and annual subscription updated.', 'success');
      handleClosePreview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Approval failed.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleReject = async () => {
    if (!previewReq) return;
    if (rejectReason.trim().length < 3) {
      showToast('Enter a rejection reason (min 3 characters).', 'error');
      return;
    }
    setActionBusy(true);
    try {
      await rejectPayment(previewReq.id, rejectReason.trim());
      showToast('Payment request rejected.', 'success');
      handleClosePreview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Rejection failed.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(cfgPrice);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      showToast('Enter a valid annual subscription price greater than 0.', 'error');
      return;
    }
    if (!cfgBankName.trim() || !cfgAccountName.trim() || !cfgAccountNumber.trim()) {
      showToast('Bank name, account name, and account number are required.', 'error');
      return;
    }
    setActionBusy(true);
    setSavedNotice(null);
    try {
      const res = await savePlanConfig(editingAppId, {
        annualPrice: numericPrice,
        currency: cfgCurrency,
        bankDetails: {
          bankName: cfgBankName.trim(),
          accountName: cfgAccountName.trim(),
          accountNumber: cfgAccountNumber.trim(),
          branchOrSwift: cfgBranchSwift.trim(),
          paymentInstructions: cfgInstructions.trim(),
        },
        supportContactEmail: cfgEmail.trim(),
        supportContactPhone: cfgPhone.trim(),
      });
      loadedCfgKeyRef.current = `${editingAppId}:${res.config.updatedAt}`;
      const notified = res.notifiedCount ?? 0;
      const priceLabel = `${res.config.currency} ${res.config.annualPrice.toLocaleString()}`;
      setSavedNotice({
        appName: res.config.appName,
        priceLabel,
        bankName: res.config.bankDetails.bankName,
        accountNumber: res.config.bankDetails.accountNumber,
        notifiedCount: notified,
        savedAt: res.config.updatedAt,
      });
      showToast(
        `Saved & pushed ${res.config.appName} pricing/bank details to ${notified} organization${notified === 1 ? '' : 's'}.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRegisterOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionBusy(true);
    try {
      await registerOrg({
        appId: newOrgApp,
        orgId: newOrgId.trim(),
        orgName: newOrgName.trim(),
      });
      setNewOrgId('');
      setNewOrgName('');
      setShowNewOrg(false);
      showToast('Organization registered with 15-day registration period.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Registration failed.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRenewDirect = async (appId: UasAppId, orgId: string, orgName: string) => {
    setActionBusy(true);
    try {
      await renewOrgSubscription(appId, orgId, `Direct Super Admin renewal for ${orgName}`);
      showToast(`Renewed ${orgName} annual subscription.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Renewal failed.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSuperAdminSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      const profile = await signInWithGoogle();
      if (profile) {
        showToast(`Signed in as ${profile.email}`, 'success');
      } else {
        showToast('Sign-in cancelled. Complete Google sign-in to manage subscriptions.', 'info');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Google Sign-In failed.', 'error');
    } finally {
      setSigningIn(false);
    }
  };

  if (needsSuperAdminGoogleAuth) {
    return (
      <div className="p-8 rounded-3xl bg-[#11161d] border border-amber-500/40 max-w-xl mx-auto text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-black text-white">Verified Super Admin Required</h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          To protect annual pricing, bank transfer details, payment receipts, and subscription approvals, sign in with the verified Super Admin Google account.
        </p>
        <button
          type="button"
          disabled={signingIn}
          onClick={handleSuperAdminSignIn}
          className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-[#0b0f14] text-sm font-black transition inline-flex items-center justify-center gap-2"
        >
          {signingIn ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Waiting for Google Sign-In...
            </>
          ) : (
            'Sign In with Verified Google Account'
          )}
        </button>
      </div>
    );
  }

  if (isLoading && !adminOverview) {
    return (
      <div className="p-8 rounded-3xl bg-[#11161d] border border-slate-800 flex items-center justify-center gap-3 text-slate-300">
        <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
        <span className="text-sm font-semibold">Loading Universal Annual Subscription Console...</span>
      </div>
    );
  }

  if (!adminOverview) {
    return (
      <div className="p-6 rounded-3xl bg-[#11161d] border border-red-500/30 text-slate-200 space-y-3">
        <p className="text-sm font-bold text-red-400">Failed to load subscription console</p>
        <p className="text-xs text-slate-400">{error}</p>
        <button
          type="button"
          onClick={() => refreshAdminOverview()}
          className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  const pendingCount = adminOverview.paymentRequests.filter((r) => r.status === 'pending').length;
  const activeCount = adminOverview.subscriptions.filter(
    (s) => s.computed.status === 'active' || s.computed.status === 'expiring_soon'
  ).length;
  const restrictedCount = adminOverview.subscriptions.filter(
    (s) => s.computed.status === 'restricted'
  ).length;

  const filteredOrgs = adminOverview.subscriptions.filter((s) => {
    if (appFilter !== 'all' && s.appId !== appFilter) return false;
    if (statusFilter !== 'all' && s.computed.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        s.orgName.toLowerCase().includes(q) ||
        s.orgId.toLowerCase().includes(q) ||
        s.appName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-[#11161d] border border-slate-800 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>M2 Universal Annual Subscription Engine · Super Admin</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white">
              Global Subscription Control Center
            </h1>
            <p className="text-xs text-slate-400">
              One shared engine · 12 calendar months · Unlimited users · 15-day registration & 15-day grace · Manual bank approval
            </p>
          </div>

          <button
            type="button"
            onClick={() => refreshAdminOverview({ appId: appFilter, status: statusFilter, search })}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white inline-flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-[#0b0f14] border border-slate-800">
            <p className="text-[11px] font-bold uppercase text-slate-400">Organizations</p>
            <p className="text-2xl font-black text-white mt-1">
              {adminOverview.subscriptions.length}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#0b0f14] border border-emerald-500/30">
            <p className="text-[11px] font-bold uppercase text-emerald-400">Active</p>
            <p className="text-2xl font-black text-emerald-300 mt-1">{activeCount}</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#0b0f14] border border-amber-500/30">
            <p className="text-[11px] font-bold uppercase text-amber-400">Pending Requests</p>
            <p className="text-2xl font-black text-amber-300 mt-1">{pendingCount}</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#0b0f14] border border-red-500/30">
            <p className="text-[11px] font-bold uppercase text-red-400">Restricted</p>
            <p className="text-2xl font-black text-red-300 mt-1">{restrictedCount}</p>
          </div>
        </div>

        {/* Adapter Integration Status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {adminOverview.adapters.map((a) => (
            <div
              key={a.appId}
              className="p-3.5 rounded-2xl bg-[#0b0f14] border border-slate-800 flex items-start justify-between gap-2"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                  <Layers className="w-3.5 h-3.5 text-amber-400" />
                  <span>{a.appName}</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">{a.integrationNote}</p>
              </div>
              <UasStatusBadge
                tone={a.workspaceIntegrated ? 'green' : 'amber'}
                label={a.workspaceIntegrated ? 'Integrated' : 'Adapter Only'}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'payments', label: `Payment Requests (${pendingCount})`, icon: CheckCircle2 },
            { id: 'organizations', label: 'Organizations', icon: Search },
            { id: 'config', label: 'Pricing & Bank Details', icon: Settings },
            { id: 'history', label: 'Subscription History', icon: History },
            { id: 'audit', label: 'Audit Logs', icon: FileText },
            { id: 'notifications', label: 'Notifications', icon: Bell },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition border ${
                active
                  ? 'bg-amber-500 text-[#0b0f14] border-amber-400'
                  : 'bg-[#11161d] text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* PAYMENT REQUESTS QUEUE */}
      {tab === 'payments' && (
        <div className="p-6 rounded-3xl bg-[#11161d] border border-slate-800 space-y-4">
          <h2 className="text-base font-extrabold text-white">Manual Payment Requests</h2>
          {adminOverview.paymentRequests.length === 0 ? (
            <p className="text-xs text-slate-400">No payment requests submitted yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[740px]">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase text-[11px]">
                    <th className="py-2.5 pr-4">App / Org</th>
                    <th className="py-2.5 pr-4">Reference</th>
                    <th className="py-2.5 pr-4">Expected Fee</th>
                    <th className="py-2.5 pr-4">Payment Date</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {adminOverview.paymentRequests.map((req) => (
                    <tr key={req.id} className="text-slate-200">
                      <td className="py-3 pr-4">
                        <p className="font-bold text-white">{req.orgName}</p>
                        <p className="text-[11px] text-slate-400">{req.appName}</p>
                      </td>
                      <td className="py-3 pr-4 font-mono font-bold">{req.transactionReference}</td>
                      <td className="py-3 pr-4 font-bold text-amber-300">
                        {req.currency} {req.expectedAmount.toLocaleString()}
                      </td>
                      <td className="py-3 pr-4">{formatUtcDate(req.paymentDate)}</td>
                      <td className="py-3 pr-4">
                        <UasStatusBadge
                          tone={
                            req.status === 'approved'
                              ? 'green'
                              : req.status === 'pending'
                                ? 'amber'
                                : 'red'
                          }
                          label={req.status}
                        />
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenPreview(req)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold inline-flex items-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {req.status === 'pending' ? 'Review Receipt' : 'View'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ORGANIZATIONS TABLE */}
      {tab === 'organizations' && (
        <div className="p-6 rounded-3xl bg-[#11161d] border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-white">Organizations & Subscriptions</h2>
            <button
              type="button"
              onClick={() => setShowNewOrg((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0b0f14] text-xs font-black inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Register Organization
            </button>
          </div>

          {showNewOrg && (
            <form
              onSubmit={handleRegisterOrg}
              className="p-4 rounded-2xl bg-[#0b0f14] border border-slate-700 grid grid-cols-1 md:grid-cols-4 gap-3"
            >
              <select
                value={newOrgApp}
                onChange={(e) => setNewOrgApp(e.target.value as UasAppId)}
                className="px-3 py-2 rounded-xl bg-[#11161d] border border-slate-700 text-xs text-white"
              >
                <option value="m2_hotels">M2 Hotels</option>
                <option value="m2_schools">M2 Schools</option>
                <option value="m2_ledgerbook">M2 LedgerBook</option>
              </select>
              <input
                type="text"
                required
                value={newOrgId}
                onChange={(e) => setNewOrgId(e.target.value)}
                placeholder="Org ID (e.g. br-5)"
                className="px-3 py-2 rounded-xl bg-[#11161d] border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                required
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="Organization Name"
                className="px-3 py-2 rounded-xl bg-[#11161d] border border-slate-700 text-xs text-white"
              />
              <button
                type="submit"
                disabled={actionBusy}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0b0f14] text-xs font-black"
              >
                Add (15-Day Reg)
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search organization or app..."
              className="px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-xs text-white placeholder-slate-500"
            />
            <select
              value={appFilter}
              onChange={(e) => setAppFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-xs text-white"
            >
              <option value="all">All Applications</option>
              <option value="m2_hotels">M2 Hotels</option>
              <option value="m2_schools">M2 Schools</option>
              <option value="m2_ledgerbook">M2 LedgerBook</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-xs text-white"
            >
              <option value="all">All Statuses</option>
              <option value="registration_period">Registration Period</option>
              <option value="active">Active</option>
              <option value="expiring_soon">Expiring Soon</option>
              <option value="grace_period">Grace Period</option>
              <option value="restricted">Restricted</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase text-[11px]">
                  <th className="py-2.5 pr-4">Organization</th>
                  <th className="py-2.5 pr-4">Application</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Start / Reg Date</th>
                  <th className="py-2.5 pr-4">Expiry</th>
                  <th className="py-2.5 pr-4">Days Left</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredOrgs.map((sub) => (
                  <tr key={sub.id} className="text-slate-200">
                    <td className="py-3 pr-4">
                      <p className="font-bold text-white">{sub.orgName}</p>
                      <p className="text-[10px] text-slate-500 font-mono">{sub.orgId}</p>
                    </td>
                    <td className="py-3 pr-4">{sub.appName}</td>
                    <td className="py-3 pr-4">
                      <UasStatusBadge tone={sub.computed.badgeTone} label={sub.computed.statusLabel} />
                    </td>
                    <td className="py-3 pr-4">
                      {formatUtcDate(sub.startDate || sub.registeredAt)}
                    </td>
                    <td className="py-3 pr-4">
                      {sub.expiryDate
                        ? formatUtcDate(sub.expiryDate)
                        : `${formatUtcDate(sub.registrationPeriodEndsAt)} (Trial)`}
                    </td>
                    <td className="py-3 pr-4 font-bold">{sub.computed.daysRemaining}d</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => handleRenewDirect(sub.appId, sub.orgId, sub.orgName)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold"
                      >
                        {sub.expiryDate ? 'Renew +12m' : 'Activate 12m'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PRICING & BANK CONFIG */}
      {tab === 'config' && (() => {
        const activeCfg = adminOverview.configs.find((c) => c.appId === editingAppId);
        const isConfigured =
          Boolean(activeCfg?.bankDetails.bankName) &&
          !activeCfg?.bankDetails.bankName.toLowerCase().includes('configure bank name') &&
          Boolean(activeCfg?.bankDetails.accountNumber) &&
          !/^0+$/.test(activeCfg?.bankDetails.accountNumber || '');
        const orgsForSelectedApp = adminOverview.subscriptions.filter(
          (s) => s.appId === editingAppId
        ).length;
        const targetCount =
          editingAppId === 'm2_hotels'
            ? Math.max(orgsForSelectedApp, branches.length)
            : orgsForSelectedApp;

        return (
          <form
            onSubmit={handleSaveConfig}
            className="p-6 rounded-3xl bg-[#11161d] border border-slate-800 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-base font-extrabold text-white">
                  Configure Annual Price, Currency & Bank Details
                </h2>
                <p className="text-xs text-slate-400">
                  Saved configuration is pushed immediately to all {targetCount}{' '}
                  {editingAppId === 'm2_hotels' ? 'registered hotel' : 'organization'}
                  {targetCount === 1 ? '' : 's'} when they open or choose their plan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <UasStatusBadge
                  tone={isConfigured ? 'green' : 'amber'}
                  label={isConfigured ? 'Live & Active' : 'Needs Bank Setup'}
                />
                <select
                  value={editingAppId}
                  onChange={(e) => {
                    loadedCfgKeyRef.current = null;
                    setSavedNotice(null);
                    setEditingAppId(e.target.value as UasAppId);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#0b0f14] border border-slate-700 text-xs font-bold text-white"
                >
                  <option value="m2_hotels">M2 Hotels</option>
                  <option value="m2_schools">M2 Schools</option>
                  <option value="m2_ledgerbook">M2 LedgerBook</option>
                </select>
              </div>
            </div>

            {!isConfigured && (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>
                  Placeholder bank details are currently active. Enter your real Bank Name, Account Name, Account Number, and Annual Fee, then click <strong>Save &amp; Push to All Hotels</strong>.
                </span>
              </div>
            )}

            {savedNotice && (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/40 flex flex-wrap items-start justify-between gap-3 text-xs text-emerald-100">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-black text-emerald-300">
                      Saved &amp; Pushed to {savedNotice.notifiedCount}{' '}
                      {editingAppId === 'm2_hotels' ? 'Hotel' : 'Organization'}
                      {savedNotice.notifiedCount === 1 ? '' : 's'}
                    </p>
                    <p>
                      {savedNotice.appName}: <strong>{savedNotice.priceLabel}</strong> ·{' '}
                      {savedNotice.bankName} ({savedNotice.accountNumber})
                    </p>
                    <p className="text-[11px] text-emerald-300/80">
                      Saved at {formatUtcDate(savedNotice.savedAt)} — visible live when hotels select their plan.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSavedNotice(null)}
                  className="text-emerald-300 hover:text-white"
                  aria-label="Dismiss save confirmation"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Annual Price</label>
              <input
                type="number"
                required
                min={1}
                step="any"
                value={cfgPrice}
                onChange={(e) => setCfgPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Currency</label>
              <select
                value={cfgCurrency}
                onChange={(e) => setCfgCurrency(e.target.value as UasCurrencyCode)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-sm text-white"
              >
                <option value="NGN">NGN</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Bank Name</label>
              <input
                type="text"
                required
                value={cfgBankName}
                onChange={(e) => setCfgBankName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Account Name</label>
              <input
                type="text"
                required
                value={cfgAccountName}
                onChange={(e) => setCfgAccountName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Account Number</label>
              <input
                type="text"
                required
                value={cfgAccountNumber}
                onChange={(e) => setCfgAccountNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Branch / SWIFT (optional)</label>
              <input
                type="text"
                value={cfgBranchSwift}
                onChange={(e) => setCfgBranchSwift(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Support Email</label>
              <input
                type="email"
                value={cfgEmail}
                onChange={(e) => setCfgEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Support Phone</label>
              <input
                type="text"
                value={cfgPhone}
                onChange={(e) => setCfgPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-sm text-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">Payment Instructions</label>
            <textarea
              rows={2}
              value={cfgInstructions}
              onChange={(e) => setCfgInstructions(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-sm text-white resize-none"
            />
          </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <div className="text-[11px] text-slate-400">
                {activeCfg?.updatedAt && (
                  <span>
                    Last saved: <strong className="text-slate-200">{formatUtcDate(activeCfg.updatedAt)}</strong>
                  </span>
                )}
              </div>
              <button
                type="submit"
                disabled={actionBusy}
                className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-[#0b0f14] text-sm font-black inline-flex items-center gap-2 cursor-pointer"
              >
                {actionBusy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving &amp; Pushing...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Save &amp; Push to All {editingAppId === 'm2_hotels' ? 'Hotels' : 'Organizations'}
                  </>
                )}
              </button>
            </div>
          </form>
        );
      })()}

      {/* SUBSCRIPTION HISTORY */}
      {tab === 'history' && (
        <div className="p-6 rounded-3xl bg-[#11161d] border border-slate-800 space-y-3">
          <h2 className="text-base font-extrabold text-white">Subscription History</h2>
          <div className="space-y-2">
            {adminOverview.history.map((h) => (
              <div
                key={h.id}
                className="p-3.5 rounded-xl bg-[#0b0f14] border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <p className="font-bold text-white">
                    {h.action} · {h.orgName} ({h.appName})
                  </p>
                  <p className="text-slate-400">
                    {h.reason || '—'}
                    {h.renewalRule ? ` · Rule: ${h.renewalRule}` : ''}
                    {h.newExpiryDate ? ` · New Expiry: ${formatUtcDate(h.newExpiryDate)}` : ''}
                  </p>
                </div>
                <span className="text-[11px] text-slate-500">{formatUtcDate(h.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AUDIT LOGS */}
      {tab === 'audit' && (
        <div className="p-6 rounded-3xl bg-[#11161d] border border-slate-800 space-y-3">
          <h2 className="text-base font-extrabold text-white">Super Admin Audit Trail</h2>
          {adminOverview.auditLogs.length === 0 ? (
            <p className="text-xs text-slate-400">No audit entries recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {adminOverview.auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl bg-[#0b0f14] border border-slate-800 flex flex-wrap items-start justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-bold text-amber-300">{log.action}</p>
                    <p className="text-slate-200">{log.summary}</p>
                    <p className="text-[10px] text-slate-500">
                      Actor: {log.actorId} ({log.actorRole}) · App: {log.appId}
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-500">{formatUtcDate(log.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* NOTIFICATIONS */}
      {tab === 'notifications' && (
        <div className="p-6 rounded-3xl bg-[#11161d] border border-slate-800 space-y-3">
          <h2 className="text-base font-extrabold text-white">Lifecycle Notifications</h2>
          {adminOverview.notifications.length === 0 ? (
            <p className="text-xs text-slate-400">No notifications yet.</p>
          ) : (
            <div className="space-y-2">
              {adminOverview.notifications.map((n) => (
                <div
                  key={n.id}
                  className="p-3.5 rounded-xl bg-[#0b0f14] border border-slate-800 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-bold text-white">{n.title}</p>
                    <p className="text-slate-400">{n.message}</p>
                    <p className="text-[10px] text-slate-500">
                      Event: {n.event} · {formatUtcDate(n.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex-shrink-0"
                  >
                    Mark read
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* RECEIPT PREVIEW & VERIFICATION MODAL */}
      {previewReq && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#11161d] border border-slate-700 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-white">Verify Payment Receipt</h3>
                <p className="text-xs text-slate-400">
                  {previewReq.orgName} ({previewReq.appName}) · Ref: {previewReq.transactionReference}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClosePreview}
                className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-[#0b0f14] border border-slate-800">
                <p className="text-slate-400 text-[10px] uppercase">Expected Amount</p>
                <p className="font-black text-amber-300">
                  {previewReq.currency} {previewReq.expectedAmount.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#0b0f14] border border-slate-800">
                <p className="text-slate-400 text-[10px] uppercase">Payment Date</p>
                <p className="font-bold text-white">{formatUtcDate(previewReq.paymentDate)}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#0b0f14] border border-slate-800">
                <p className="text-slate-400 text-[10px] uppercase">Status</p>
                <p className="font-bold text-white uppercase">{previewReq.status}</p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#0b0f14] border border-slate-800 min-h-[220px] flex items-center justify-center overflow-hidden">
              {previewLoading ? (
                <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
              ) : previewBlobUrl ? (
                previewMime === 'application/pdf' ? (
                  <iframe
                    src={previewBlobUrl}
                    title="Payment Receipt PDF"
                    className="w-full h-[360px] border-0"
                  />
                ) : (
                  <img
                    src={previewBlobUrl}
                    alt="Payment Receipt Preview"
                    className="max-h-[420px] w-auto object-contain"
                  />
                )
              ) : (
                <p className="text-xs text-slate-400">Preview unavailable.</p>
              )}
            </div>

            {previewReq.status === 'pending' && (
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <label className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={paymentVerified}
                    onChange={(e) => setPaymentVerified(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-emerald-500"
                  />
                  <span>
                    I have independently verified this bank transfer arrived in our account for the exact annual fee.
                  </span>
                </label>

                {showRejectBox && (
                  <textarea
                    rows={2}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Enter mandatory rejection reason..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-red-500/40 text-xs text-white"
                  />
                )}

                <div className="flex flex-wrap items-center justify-end gap-2.5">
                  {!showRejectBox ? (
                    <button
                      type="button"
                      onClick={() => setShowRejectBox(true)}
                      className="px-4 py-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-300 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={handleReject}
                      className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black"
                    >
                      Confirm Rejection
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={actionBusy || !paymentVerified}
                    onClick={handleApprove}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-[#0b0f14] text-xs font-black inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Approve & Activate / Renew
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
