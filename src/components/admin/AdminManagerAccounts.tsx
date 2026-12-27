import React, { useMemo, useState } from 'react';
import {
  UserCog,
  UserPlus,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  Building2,
  Copy,
  Check,
  Download,
  History,
  Search,
  Lock,
  Ban,
  CheckCircle2,
  PauseCircle,
  X,
  Phone,
  Mail,
  AlertTriangle,
  Cloud,
  RefreshCw,
  Share2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { generateManagerUid } from '../../services/managerAuthService';
import { ManagerAccount, ManagerAccountStatus } from '../../types';

interface CredentialReveal {
  uid: string;
  fullName: string;
  branch: string;
  phone: string;
  email?: string;
  temporaryPassword: string;
  cloudSynced: boolean;
  mode: 'created' | 'reset';
}

export const AdminManagerAccounts: React.FC = () => {
  const {
    branches,
    managerAccounts,
    managerAuditLogs,
    createManagerAccount,
    setManagerAccountStatus,
    resetManagerPassword,
    reassignManagerBranch,
    triggerExport
  } = useApp();
  const { showToast } = useToast();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [credentialReveal, setCredentialReveal] = useState<CredentialReveal | null>(null);
  const [selectedHistoryUid, setSelectedHistoryUid] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<ManagerAccount | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ManagerAccountStatus>('all');
  const [branchFilter, setBranchFilter] = useState('All Branches');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    branch: branches[0]?.name || 'M2 Grand Victoria (Lagos Island)',
    status: 'active' as ManagerAccountStatus,
    notes: ''
  });
  const [isNewHotelMode, setIsNewHotelMode] = useState(false);
  const [previewUid, setPreviewUid] = useState<string>('');

  const regeneratePreviewUid = (branchName?: string) => {
    const targetBranch = branchName || form.branch;
    const existingUids = managerAccounts.map(m => m.uid);
    setPreviewUid(generateManagerUid(targetBranch, existingUids));
  };

  const openCreateModalWithUid = () => {
    regeneratePreviewUid(form.branch);
    setShowCreateModal(true);
  };

  const filteredManagers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return managerAccounts.filter(m => {
      const matchesStatus = statusFilter === 'all' || m.status === statusFilter;
      const matchesBranch = branchFilter === 'All Branches' || m.branch === branchFilter;
      const matchesQuery =
        !q ||
        m.uid.toLowerCase().includes(q) ||
        m.fullName.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        (m.email && m.email.toLowerCase().includes(q)) ||
        m.branch.toLowerCase().includes(q);
      return matchesStatus && matchesBranch && matchesQuery;
    });
  }, [managerAccounts, searchQuery, statusFilter, branchFilter]);

  const displayedAuditLogs = useMemo(() => {
    if (!selectedHistoryUid) return managerAuditLogs.slice(0, 40);
    return managerAuditLogs.filter(l => l.managerUid === selectedHistoryUid);
  }, [managerAuditLogs, selectedHistoryUid]);

  const activeCount = managerAccounts.filter(m => m.status === 'active').length;
  const suspendedCount = managerAccounts.filter(m => m.status === 'suspended').length;
  const revokedCount = managerAccounts.filter(m => m.status === 'revoked').length;
  const branchesCovered = new Set(managerAccounts.filter(m => m.status === 'active').map(m => m.branch)).size;

  const copyText = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      showToast('Copied to clipboard.', 'success');
      window.setTimeout(() => setCopiedField(prev => (prev === key ? null : prev)), 2000);
    } catch {
      showToast('Clipboard copy failed. Please copy manually.', 'error');
    }
  };

  const shareText = async (title: string, text: string, fallbackKey: string) => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text });
        return;
      } catch {
        // User cancelled or share unavailable — fallback to clipboard
      }
    }
    await copyText(text, fallbackKey);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const result = await createManagerAccount({
        fullName: form.fullName,
        phone: form.phone,
        email: form.email || undefined,
        branch: form.branch,
        status: form.status,
        notes: form.notes || undefined,
        preferredUid: previewUid || undefined
      });
      setPreviewUid('');
      setShowCreateModal(false);
      setCredentialReveal({
        uid: result.account.uid,
        fullName: result.account.fullName,
        branch: result.account.branch,
        phone: result.account.phone,
        email: result.account.email,
        temporaryPassword: result.temporaryPassword,
        cloudSynced: result.cloudSynced,
        mode: 'created'
      });
      setForm({
        fullName: '',
        phone: '',
        email: '',
        branch: branches[0]?.name || 'M2 Grand Victoria (Lagos Island)',
        status: 'active',
        notes: ''
      });
      setIsNewHotelMode(false);
      showToast(`Manager account ${result.account.uid} created & hotel linked in Hotels Management.`, 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to create Manager account.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (manager: ManagerAccount) => {
    try {
      const result = await resetManagerPassword(manager.uid);
      if (!result) return;
      setCredentialReveal({
        uid: result.account.uid,
        fullName: result.account.fullName,
        branch: result.account.branch,
        phone: result.account.phone,
        email: result.account.email,
        temporaryPassword: result.temporaryPassword,
        cloudSynced: result.cloudSynced,
        mode: 'reset'
      });
      showToast(`Password reset to ${result.temporaryPassword} for ${manager.uid}.`, 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Password reset failed.', 'error');
    }
  };

  const handleToggleSuspend = async (manager: ManagerAccount) => {
    try {
      const nextStatus: ManagerAccountStatus = manager.status === 'active' ? 'suspended' : 'active';
      await setManagerAccountStatus(manager.uid, nextStatus);
      showToast(
        `${manager.uid} ${nextStatus === 'active' ? 'activated' : 'suspended'}.`,
        nextStatus === 'active' ? 'success' : 'info'
      );
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Status update failed.', 'error');
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    try {
      await setManagerAccountStatus(revokeTarget.uid, 'revoked', 'Access permanently revoked by Super Admin.');
      showToast(`Access revoked for ${revokeTarget.uid}.`, 'info');
      setRevokeTarget(null);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to revoke account.', 'error');
    }
  };

  const handleDownloadSlip = (cred: CredentialReveal) => {
    const content = [
      '==============================================',
      'M2 HOTEL SERVICES — MANAGER ACCESS CREDENTIALS',
      '==============================================',
      `Manager Name      : ${cred.fullName}`,
      `Assigned Branch   : ${cred.branch}`,
      `Phone             : ${cred.phone}`,
      ...(cred.email ? [`Email             : ${cred.email}`] : []),
      `Role              : MANAGER`,
      `Manager UID       : ${cred.uid}`,
      `Default Password  : ${cred.temporaryPassword}`,
      '----------------------------------------------',
      'IMPORTANT SECURITY NOTICE:',
      '- Sign in directly with your Manager UID and password above.',
      '- You may update your password anytime inside Manager Settings.',
      '- Plaintext password is NOT stored in the database.',
      '=============================================='
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cred.uid}_credentials.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatDate = (iso?: string) => {
    if (!iso) return 'Never';
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6">
      {/* Executive Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-[#071a3a] via-[#0a2a5c] to-[#0f766e]/70 border border-[#38bdf8]/40 text-white shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#facc15]/20 border border-[#facc15]/50 text-[#fde68a] text-[11px] font-extrabold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Super Admin Exclusive Authority</span>
          </div>
          <h2 className="text-xl sm:text-3xl font-black tracking-tight flex items-center gap-2.5 min-w-0">
            <UserCog className="w-6 h-6 sm:w-7 sm:h-7 text-[#38bdf8] flex-shrink-0" />
            <span className="break-words">Manager Account Management</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#bae6fd] leading-relaxed">
            Provision branch Managers with unique M2-prefixed UIDs, default password <span className="font-mono font-bold">12345</span>, PBKDF2-SHA256 hashing, and full lifecycle audit logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => triggerExport('Manager Audit History', 'CSV', managerAuditLogs)}
            className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
          >
            <Download className="w-4 h-4" />
            <span>Export Audit CSV</span>
          </button>
          <button
            type="button"
            onClick={openCreateModalWithUid}
            className="px-5 py-2.5 rounded-2xl bg-[#facc15] hover:bg-[#eab308] text-[#1a1400] text-xs font-black flex items-center gap-2 shadow-lg cursor-pointer transition"
          >
            <KeyRound className="w-4 h-4" />
            <span>Generate Manager UID</span>
          </button>
        </div>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Managers</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{managerAccounts.length}</div>
          <span className="text-[11px] text-slate-500">Registered M2-MGR accounts</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#1e293b] border border-emerald-500/35 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Active</span>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{activeCount}</div>
          <span className="text-[11px] text-slate-500">{branchesCovered} branch(es) covered</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#1e293b] border border-amber-500/35 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Suspended</span>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">{suspendedCount}</div>
          <span className="text-[11px] text-slate-500">Temporarily blocked</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#1e293b] border border-rose-500/35 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">Revoked</span>
          <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">{revokedCount}</div>
          <span className="text-[11px] text-slate-500">Access permanently removed</span>
        </div>
      </div>

      {/* Filters & Accounts Directory */}
      <div className="p-4 sm:p-6 rounded-3xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by UID, name, phone, email, or branch..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <select
              value={branchFilter}
              onChange={e => setBranchFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer max-w-full min-w-0 flex-1 sm:flex-none"
            >
              <option value="All Branches">All Branches</option>
              {branches.map(b => (
                <option key={b.id} value={b.name}>{b.name}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as 'all' | ManagerAccountStatus)}
              className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer max-w-full flex-shrink-0"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="revoked">Revoked</option>
            </select>
          </div>
        </div>

        {filteredManagers.length === 0 ? (
          <div className="py-12 text-center space-y-3 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl">
            <UserCog className="w-10 h-10 mx-auto text-slate-400" />
            <div>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {managerAccounts.length === 0 ? 'No Manager accounts provisioned yet' : 'No matching Manager accounts'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Click &ldquo;Create Manager Account&rdquo; to generate a unique M2-MGR UID (default password: 12345).
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-3">Manager & UID</th>
                  <th className="py-3 px-3">Contact</th>
                  <th className="py-3 px-3">Assigned Branch</th>
                  <th className="py-3 px-3">Status & Security</th>
                  <th className="py-3 px-3">Last Login</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredManagers.map(m => (
                  <tr key={m.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                    <td className="py-3 px-3">
                      <div className="font-extrabold text-slate-900 dark:text-white">{m.fullName}</div>
                      <button
                        type="button"
                        onClick={() => copyText(m.uid, m.uid)}
                        className="inline-flex items-center gap-1 mt-0.5 font-mono text-[11px] font-bold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                        title="Copy Manager UID"
                      >
                        <span>{m.uid}</span>
                        {copiedField === m.uid ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </td>
                    <td className="py-3 px-3 space-y-0.5 text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3 h-3 opacity-70" />
                        <span>{m.phone}</span>
                      </div>
                      {m.email && (
                        <div className="flex items-center gap-1.5 text-[11px] opacity-80">
                          <Mail className="w-3 h-3 opacity-70" />
                          <span className="truncate max-w-[180px]">{m.email}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <select
                        value={m.branch}
                        disabled={m.status === 'revoked'}
                        onChange={e => reassignManagerBranch(m.uid, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold max-w-[200px] cursor-pointer disabled:opacity-50"
                        aria-label={`Assign branch for ${m.fullName}`}
                      >
                        {branches.map(b => (
                          <option key={b.id} value={b.name}>{b.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-3 space-y-1">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          m.status === 'active'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : m.status === 'suspended'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {m.status === 'active' && <CheckCircle2 className="w-3 h-3" />}
                        {m.status === 'suspended' && <PauseCircle className="w-3 h-3" />}
                        {m.status === 'revoked' && <Ban className="w-3 h-3" />}
                        {m.status}
                      </span>
                      {m.mustChangePassword && (
                        <div className="flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                          <Lock className="w-3 h-3" />
                          <span>First-login change required</span>
                        </div>
                      )}
                      <div className="text-[10px] text-slate-400 font-mono">PBKDF2-SHA256</div>
                    </td>
                    <td className="py-3 px-3 text-[11px] text-slate-500">
                      {formatDate(m.lastLoginAt)}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {m.status !== 'revoked' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleResetPassword(m)}
                              className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              title="Reset Manager Password"
                            >
                              <KeyRound className="w-3 h-3" />
                              <span>Reset</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleSuspend(m)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                                m.status === 'active'
                                  ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-700 dark:text-amber-300'
                                  : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {m.status === 'active' ? 'Suspend' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setRevokeTarget(m)}
                              className="px-2 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer"
                              title="Revoke Manager Access"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedHistoryUid(prev => (prev === m.uid ? null : m.uid))
                          }
                          className={`px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                            selectedHistoryUid === m.uid
                              ? 'bg-slate-900 text-white dark:bg-sky-500'
                              : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                          title="View Account Audit History"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manager Account Audit History */}
      <div className="p-4 sm:p-6 rounded-3xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 shadow-lg space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-sky-500" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Manager Account History & Audit Trail
              </h3>
              <p className="text-[11px] text-slate-500">
                {selectedHistoryUid
                  ? `Filtered to Manager UID: ${selectedHistoryUid}`
                  : 'All provisioning, credential resets, status updates, and login events.'}
              </p>
            </div>
          </div>
          {selectedHistoryUid && (
            <button
              type="button"
              onClick={() => setSelectedHistoryUid(null)}
              className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-bold cursor-pointer"
            >
              Show All Logs
            </button>
          )}
        </div>

        {displayedAuditLogs.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">No Manager audit events recorded yet.</p>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
            {displayedAuditLogs.map(log => (
              <div
                key={log.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 font-mono text-[10px] font-extrabold">
                      {log.action}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      {log.managerUid}
                    </span>
                    <span className="text-[11px] text-slate-500">• {log.branch}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-[11px]">{log.details}</p>
                </div>
                <div className="text-[10px] text-slate-400 whitespace-nowrap sm:text-right">
                  <div>{formatDate(log.timestamp)}</div>
                  <div>By {log.performedBy}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Manager Account Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-sky-500" />
                  <span>Create Manager Account</span>
                </h3>
                <p className="text-xs text-slate-500">
                  A unique M2-MGR UID will be generated automatically with default password <span className="font-mono font-bold">12345</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
              {/* Live Manager UID Generator */}
              <div className="p-3.5 rounded-2xl bg-[#041026] border border-[#38bdf8]/45 text-white space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    Live Manager UID Generator
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyText(previewUid, 'preview_uid')}
                      className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'preview_uid' ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => regeneratePreviewUid()}
                      className="px-2.5 py-1 rounded-lg bg-[#facc15] hover:bg-[#eab308] text-[#1a1400] text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      New UID
                    </button>
                  </div>
                </div>
                <div className="font-mono text-base sm:text-lg font-black tracking-wider text-amber-300 break-all">
                  {previewUid || 'Generating...'}
                </div>
                <p className="text-[10px] text-sky-200/80">
                  Unique branch-prefixed UID. Changing branch automatically regenerates the prefix.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Manager Full Name *
                </label>
                <input
                  required
                  type="text"
                  minLength={2}
                  maxLength={120}
                  value={form.fullName}
                  onChange={e => setForm(prev => ({ ...prev, fullName: e.target.value }))}
                  placeholder="e.g. Ibrahim Musa Bello"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Phone Number *
                  </label>
                  <input
                    required
                    type="tel"
                    minLength={5}
                    maxLength={32}
                    value={form.phone}
                    onChange={e => setForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="+234 803 000 0000"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    maxLength={180}
                    value={form.email}
                    onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="manager@m2hotels.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Assigned Hotel / Branch *
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewHotelMode(prev => {
                          const next = !prev;
                          setForm(f => ({ ...f, branch: next ? '' : (branches[0]?.name || '') }));
                          return next;
                        });
                      }}
                      className="text-[10px] font-bold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      {isNewHotelMode ? 'Pick Existing Hotel' : '+ Register New Hotel'}
                    </button>
                  </div>
                  {isNewHotelMode ? (
                    <input
                      type="text"
                      required
                      value={form.branch}
                      onChange={e => {
                        const nextBranch = e.target.value;
                        setForm(prev => ({ ...prev, branch: nextBranch }));
                        if (nextBranch.trim().length >= 3) regeneratePreviewUid(nextBranch);
                      }}
                      placeholder="e.g. M2 Royal Suites (Kano)"
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-sky-400 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  ) : (
                    <select
                      required
                      value={form.branch}
                      onChange={e => {
                        const nextBranch = e.target.value;
                        setForm(prev => ({ ...prev, branch: nextBranch }));
                        regeneratePreviewUid(nextBranch);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                    >
                      {branches.map(b => (
                        <option key={b.id} value={b.name}>{b.name}</option>
                      ))}
                    </select>
                  )}
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Initial Status
                  </label>
                  <select
                    value={form.status}
                    onChange={e => setForm(prev => ({ ...prev, status: e.target.value as ManagerAccountStatus }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Operational Notes (Optional)
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={form.notes}
                  onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Shift coverage or branch notes..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-[11px] text-sky-900 dark:text-sky-200 flex items-start gap-2">
                <Lock className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>
                  Role is strictly locked to <strong>MANAGER</strong>. Password is hashed with salted PBKDF2-SHA256 before saving — plaintext is shown only once.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? 'Generating...' : 'Generate UID & Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* One-Time Secure Credential Reveal Modal */}
      {credentialReveal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-[#071836] border-2 border-[#38bdf8]/70 text-white shadow-[0_0_50px_rgba(14,165,233,0.4)] p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-extrabold uppercase">
                  <ShieldCheck className="w-3 h-3" />
                  {credentialReveal.mode === 'created' ? 'Account Provisioned' : 'Password Regenerated'}
                </span>
                <h3 className="text-lg font-black mt-1">Secure Manager Credentials</h3>
                <p className="text-xs text-[#93c5fd]">
                  Deliver these credentials securely to <strong>{credentialReveal.fullName}</strong>.
                </p>
              </div>
              {credentialReveal.cloudSynced && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500/20 text-sky-300 text-[10px] font-bold">
                  <Cloud className="w-3 h-3" /> Synced
                </span>
              )}
            </div>

            <div className="space-y-2.5 p-4 rounded-2xl bg-[#041026] border border-[#1d4ed8]/60">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-sky-300 font-bold block">Manager UID</span>
                  <span className="font-mono text-base font-black text-white">{credentialReveal.uid}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(credentialReveal.uid, 'modal_uid')}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedField === 'modal_uid' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy
                </button>
              </div>

              <div className="border-t border-white/10 pt-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider text-amber-300 font-bold block">Default Password</span>
                  <span className="font-mono text-base font-black text-amber-300 break-all">{credentialReveal.temporaryPassword}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(credentialReveal.temporaryPassword, 'modal_pwd')}
                  className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#1a1400] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer flex-shrink-0"
                >
                  {copiedField === 'modal_pwd' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy
                </button>
              </div>

              <div className="border-t border-white/10 pt-2 flex items-center gap-2 text-[11px] text-sky-200">
                <Building2 className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Assigned Branch: <strong>{credentialReveal.branch}</strong></span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-[11px] text-amber-100 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <span>
                Sign in immediately with <strong>{credentialReveal.uid}</strong> and password <strong>{credentialReveal.temporaryPassword}</strong>. Stored securely as a PBKDF2-SHA256 hash — Managers can update it anytime in Settings.
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `M2 Hotel Services — Manager Login\nBranch: ${credentialReveal.branch}\nUID: ${credentialReveal.uid}\nPassword: ${credentialReveal.temporaryPassword}`,
                      'modal_all'
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedField === 'modal_all' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy Full Card
                </button>
                <button
                  type="button"
                  onClick={() =>
                    shareText(
                      `M2 Hotel Manager Login — ${credentialReveal.branch}`,
                      `M2 Hotel Services — Manager Login\nHotel: ${credentialReveal.branch}\nManager: ${credentialReveal.fullName}\nUID: ${credentialReveal.uid}\nPassword: ${credentialReveal.temporaryPassword}`,
                      'modal_share'
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Share
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSlip(credentialReveal)}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Slip
                </button>
              </div>
              <button
                type="button"
                onClick={() => setCredentialReveal(null)}
                className="px-5 py-2 rounded-xl bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#041026] text-xs font-black cursor-pointer"
              >
                I Have Saved It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke Confirmation Modal */}
      {revokeTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setRevokeTarget(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0f172a] border border-rose-500/40 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-2xl bg-rose-500/15 text-rose-600">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">Revoke Manager Access?</h3>
                <p className="text-xs text-slate-500 mt-1">
                  This permanently blocks <strong>{revokeTarget.fullName}</strong> ({revokeTarget.uid}) from signing in to <strong>{revokeTarget.branch}</strong>. All audit history will be preserved.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevokeTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRevoke}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Confirm Revoke
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
