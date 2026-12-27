import React, { useMemo, useState } from 'react';
import {
  ConciergeBell,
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
  RefreshCw
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { generateReceptionUid } from '../../services/managerAuthService';
import { ReceptionAccount, ReceptionAccountStatus } from '../../types';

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

export const ManagerReceptionAccounts: React.FC = () => {
  const {
    branches,
    staff,
    authenticatedManager,
    selectedBranch,
    receptionAccounts,
    receptionAuditLogs,
    createReceptionAccount,
    setReceptionAccountStatus,
    resetReceptionPassword,
    triggerExport
  } = useApp();
  const { showToast } = useToast();

  // Strict Single-Hotel Isolation: Manager sees and provisions Reception staff ONLY for their own hotel
  const defaultBranchForForm =
    authenticatedManager?.branch ||
    (selectedBranch !== 'All Branches' ? selectedBranch : branches[0]?.name || 'M2 Grand Victoria (Lagos Island)');
  const scopedBranch = defaultBranchForForm;
  const isBranchLocked = true;

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [credentialReveal, setCredentialReveal] = useState<CredentialReveal | null>(null);
  const [selectedHistoryUid, setSelectedHistoryUid] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<ReceptionAccount | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ReceptionAccountStatus>('all');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    branch: defaultBranchForForm,
    status: 'active' as ReceptionAccountStatus,
    staffMemberId: '',
    notes: ''
  });
  const [previewUid, setPreviewUid] = useState('');

  // Branch-scoped existing Reception staff for quick-linking
  const branchReceptionStaff = useMemo(() => {
    return staff.filter(
      s =>
        s.branch === scopedBranch &&
        (s.category === 'Receptionist' || s.role.toLowerCase().includes('reception'))
    );
  }, [staff, scopedBranch]);

  // Scoped Reception accounts strictly locked to manager's own hotel
  const scopedAccounts = useMemo(() => {
    return receptionAccounts.filter(r => r.branch === scopedBranch);
  }, [receptionAccounts, scopedBranch]);

  const scopedAuditLogs = useMemo(() => {
    const base = receptionAuditLogs.filter(l => l.branch === scopedBranch);
    if (!selectedHistoryUid) return base.slice(0, 40);
    return base.filter(l => l.receptionUid === selectedHistoryUid);
  }, [receptionAuditLogs, scopedBranch, selectedHistoryUid]);

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedAccounts.filter(r => {
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      const matchesQuery =
        !q ||
        r.uid.toLowerCase().includes(q) ||
        r.fullName.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        (r.email && r.email.toLowerCase().includes(q)) ||
        r.branch.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [scopedAccounts, searchQuery, statusFilter]);

  const activeCount = scopedAccounts.filter(r => r.status === 'active').length;
  const suspendedCount = scopedAccounts.filter(r => r.status === 'suspended').length;
  const revokedCount = scopedAccounts.filter(r => r.status === 'revoked').length;

  const regeneratePreviewUid = (branchName?: string) => {
    const targetBranch = authenticatedManager?.branch || branchName || form.branch || defaultBranchForForm;
    const existingUids = receptionAccounts.map(r => r.uid);
    setPreviewUid(generateReceptionUid(targetBranch, existingUids));
  };

  const openCreateModal = () => {
    const branchToUse = defaultBranchForForm;
    setForm(prev => ({ ...prev, branch: branchToUse }));
    regeneratePreviewUid(branchToUse);
    setShowCreateModal(true);
  };

  const handlePickExistingStaff = (staffId: string) => {
    if (!staffId) {
      setForm(prev => ({ ...prev, staffMemberId: '' }));
      return;
    }
    const found = branchReceptionStaff.find(s => s.id === staffId);
    if (!found) return;
    setForm(prev => ({
      ...prev,
      staffMemberId: found.id,
      fullName: found.name,
      phone: found.phone,
      email: found.email || '',
      branch: authenticatedManager?.branch || found.branch
    }));
    regeneratePreviewUid(authenticatedManager?.branch || found.branch);
  };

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

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const targetBranch = authenticatedManager?.branch || form.branch;
      const result = await createReceptionAccount({
        fullName: form.fullName,
        phone: form.phone,
        email: form.email || undefined,
        branch: targetBranch,
        status: form.status,
        notes: form.notes || undefined,
        staffMemberId: form.staffMemberId || undefined,
        preferredUid: previewUid || undefined
      });
      setShowCreateModal(false);
      setPreviewUid('');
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
        branch: defaultBranchForForm,
        status: 'active',
        staffMemberId: '',
        notes: ''
      });
      showToast(`Reception UID ${result.account.uid} generated.`, 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to create Reception account.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (account: ReceptionAccount) => {
    try {
      const result = await resetReceptionPassword(account.uid);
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
      showToast(`Password reset to ${result.temporaryPassword} for ${account.uid}.`, 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Password reset failed.', 'error');
    }
  };

  const handleToggleSuspend = async (account: ReceptionAccount) => {
    try {
      const nextStatus: ReceptionAccountStatus = account.status === 'active' ? 'suspended' : 'active';
      await setReceptionAccountStatus(account.uid, nextStatus);
      showToast(
        `${account.uid} ${nextStatus === 'active' ? 'activated' : 'suspended'}.`,
        nextStatus === 'active' ? 'success' : 'info'
      );
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Status update failed.', 'error');
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    try {
      await setReceptionAccountStatus(revokeTarget.uid, 'revoked', 'Access revoked by Branch Manager.');
      showToast(`Access revoked for ${revokeTarget.uid}.`, 'info');
      setRevokeTarget(null);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to revoke account.', 'error');
    }
  };

  const handleDownloadSlip = (cred: CredentialReveal) => {
    const content = [
      '================================================',
      'M2 HOTEL SERVICES — RECEPTION ACCESS CREDENTIALS',
      '================================================',
      `Staff Name        : ${cred.fullName}`,
      `Assigned Branch   : ${cred.branch}`,
      `Phone             : ${cred.phone}`,
      ...(cred.email ? [`Email             : ${cred.email}`] : []),
      `Role              : RECEPTION`,
      `Reception UID     : ${cred.uid}`,
      `Default Password  : ${cred.temporaryPassword}`,
      '------------------------------------------------',
      'IMPORTANT SECURITY NOTICE:',
      '- Sign in directly with your Reception UID and password above.',
      '- Never share this password over unsecured channels.',
      '- Plaintext password is NOT stored in the database.',
      '================================================'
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
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#061835] via-[#0c3b7a] to-[#0f766e]/85 border border-[#38bdf8]/45 text-white shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#38bdf8]/20 border border-[#38bdf8]/50 text-[#bae6fd] text-[10px] font-extrabold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Branch Manager Authority</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/25 text-white text-[10px] font-bold">
              {isBranchLocked ? <Lock className="w-3 h-3 text-amber-300" /> : <Building2 className="w-3 h-3 text-[#67e8f9]" />}
              <span>{scopedBranch}</span>
            </span>
          </div>
          <h2 className="text-xl sm:text-3xl font-black tracking-tight flex items-center gap-2.5 min-w-0">
            <ConciergeBell className="w-6 h-6 sm:w-7 sm:h-7 text-[#38bdf8] flex-shrink-0" />
            <span className="break-words">Reception Staff UID Generator</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#cffafe] leading-relaxed">
            Generate unique <span className="font-mono font-bold">M2-REC</span> login UIDs with default password <span className="font-mono font-bold">12345</span> for your branch&rsquo;s Reception desk staff. Secured with salted PBKDF2-SHA256 hashing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => triggerExport(`Reception-UID-Audit-${scopedBranch}`, 'CSV', scopedAuditLogs)}
            className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
          >
            <Download className="w-4 h-4" />
            <span>Export Audit CSV</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-5 py-2.5 rounded-2xl bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#041026] text-xs font-black flex items-center gap-2 shadow-lg cursor-pointer transition"
          >
            <KeyRound className="w-4 h-4" />
            <span>Generate Reception UID</span>
          </button>
        </div>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0b1f3b]/85 border border-slate-200 dark:border-cyan-500/25 shadow-sm min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Total Staff UIDs</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{scopedAccounts.length}</div>
          <span className="text-[11px] text-slate-500 dark:text-slate-300 truncate block">M2-REC branch logins</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0b1f3b]/85 border border-emerald-500/35 shadow-sm min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Active</span>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{activeCount}</div>
          <span className="text-[11px] text-slate-500 dark:text-slate-300 truncate block">Authorized on front desk</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0b1f3b]/85 border border-amber-500/35 shadow-sm min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Suspended</span>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">{suspendedCount}</div>
          <span className="text-[11px] text-slate-500 dark:text-slate-300 truncate block">Temporarily paused</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0b1f3b]/85 border border-rose-500/35 shadow-sm min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">Revoked</span>
          <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">{revokedCount}</div>
          <span className="text-[11px] text-slate-500 dark:text-slate-300 truncate block">Access permanently removed</span>
        </div>
      </div>

      {/* Filters & Reception Accounts Table */}
      <div className="p-4 sm:p-6 rounded-3xl bg-white dark:bg-[#0b1f3b]/90 border border-slate-200 dark:border-cyan-500/25 shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by M2-REC UID, name, phone, or email..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'all' | ReceptionAccountStatus)}
            className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="revoked">Revoked</option>
          </select>
        </div>

        {filteredAccounts.length === 0 ? (
          <div className="py-12 text-center space-y-3 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl">
            <ConciergeBell className="w-10 h-10 mx-auto text-slate-400" />
            <div>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {scopedAccounts.length === 0
                  ? 'No Reception staff login UIDs generated yet'
                  : 'No matching Reception accounts'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Click &ldquo;Generate Reception UID&rdquo; to issue secure login credentials for your front desk staff.
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[720px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-3">Staff & UID</th>
                  <th className="py-3 px-3">Contact</th>
                  <th className="py-3 px-3">Branch</th>
                  <th className="py-3 px-3">Status & Security</th>
                  <th className="py-3 px-3">Last Login</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {filteredAccounts.map(acc => (
                  <tr key={acc.uid} className="hover:bg-slate-50 dark:hover:bg-white/5 transition">
                    <td className="py-3 px-3">
                      <div className="font-extrabold text-slate-900 dark:text-white">{acc.fullName}</div>
                      <button
                        type="button"
                        onClick={() => copyText(acc.uid, acc.uid)}
                        className="inline-flex items-center gap-1 mt-0.5 font-mono text-[11px] font-bold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                        title="Copy Reception UID"
                      >
                        <span>{acc.uid}</span>
                        {copiedField === acc.uid ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </td>
                    <td className="py-3 px-3 space-y-0.5 text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3 h-3 opacity-70" />
                        <span>{acc.phone}</span>
                      </div>
                      {acc.email && (
                        <div className="flex items-center gap-1.5 text-[11px] opacity-80">
                          <Mail className="w-3 h-3 opacity-70" />
                          <span className="truncate max-w-[180px]">{acc.email}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      {acc.branch}
                    </td>
                    <td className="py-3 px-3 space-y-1">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          acc.status === 'active'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : acc.status === 'suspended'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {acc.status === 'active' && <CheckCircle2 className="w-3 h-3" />}
                        {acc.status === 'suspended' && <PauseCircle className="w-3 h-3" />}
                        {acc.status === 'revoked' && <Ban className="w-3 h-3" />}
                        {acc.status}
                      </span>
                      {acc.mustChangePassword && (
                        <div className="flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                          <Lock className="w-3 h-3" />
                          <span>First-login change required</span>
                        </div>
                      )}
                      <div className="text-[10px] text-slate-400 font-mono">PBKDF2-SHA256</div>
                    </td>
                    <td className="py-3 px-3 text-[11px] text-slate-500">
                      {formatDate(acc.lastLoginAt)}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {acc.status !== 'revoked' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleResetPassword(acc)}
                              className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              title="Reset Reception Password"
                            >
                              <KeyRound className="w-3 h-3" />
                              <span>Reset</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleSuspend(acc)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                                acc.status === 'active'
                                  ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-700 dark:text-amber-300'
                                  : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {acc.status === 'active' ? 'Suspend' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setRevokeTarget(acc)}
                              className="px-2 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer"
                              title="Revoke Reception Access"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedHistoryUid(prev => (prev === acc.uid ? null : acc.uid))
                          }
                          className={`px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                            selectedHistoryUid === acc.uid
                              ? 'bg-slate-900 text-white dark:bg-sky-500'
                              : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                          title="View Audit History"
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

      {/* Audit History */}
      <div className="p-4 sm:p-6 rounded-3xl bg-white dark:bg-[#0b1f3b]/90 border border-slate-200 dark:border-cyan-500/25 shadow-lg space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-sky-500" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Reception Staff Credential Audit Trail
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-300">
                {selectedHistoryUid
                  ? `Filtered to Reception UID: ${selectedHistoryUid}`
                  : 'All provisioning, resets, status updates, and front desk logins in this branch.'}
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

        {scopedAuditLogs.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">No Reception credential audit events recorded yet.</p>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
            {scopedAuditLogs.map(log => (
              <div
                key={log.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 font-mono text-[10px] font-extrabold">
                      {log.action}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      {log.receptionUid}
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

      {/* Create Reception Account & Live UID Generator Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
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
                  <span>Generate Reception Staff Login</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Issue a unique <span className="font-mono font-bold">M2-REC</span> UID with default password <span className="font-mono font-bold">12345</span> for front desk access.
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
              {/* Live Reception UID Generator */}
              <div className="p-3.5 rounded-2xl bg-[#041026] border border-[#38bdf8]/50 text-white space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    Live Reception UID Generator
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyText(previewUid, 'rec_preview_uid')}
                      className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'rec_preview_uid' ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => regeneratePreviewUid()}
                      className="px-2.5 py-1 rounded-lg bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#041026] text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      New UID
                    </button>
                  </div>
                </div>
                <div className="font-mono text-base sm:text-lg font-black tracking-wider text-[#38bdf8] break-all">
                  {previewUid || 'Generating...'}
                </div>
                <p className="text-[10px] text-sky-200/80">
                  Unique branch-prefixed Reception UID. Changing branch updates the prefix automatically.
                </p>
              </div>

              {/* Optional link to existing branch Reception staff */}
              {branchReceptionStaff.length > 0 && (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Link Existing Branch Staff (Optional)
                  </label>
                  <select
                    value={form.staffMemberId}
                    onChange={e => handlePickExistingStaff(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  >
                    <option value="">— Create New Reception Profile —</option>
                    {branchReceptionStaff.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Reception Staff Full Name *
                </label>
                <input
                  required
                  type="text"
                  minLength={2}
                  maxLength={120}
                  value={form.fullName}
                  onChange={e => setForm(prev => ({ ...prev, fullName: e.target.value }))}
                  placeholder="e.g. Amina Yusuf"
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
                    placeholder="frontdesk@m2hotels.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Assigned Hotel
                  </label>
                  <div className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                    <span className="truncate">{scopedBranch}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Initial Status
                  </label>
                  <select
                    value={form.status}
                    onChange={e => setForm(prev => ({ ...prev, status: e.target.value as ReceptionAccountStatus }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Shift / Desk Notes (Optional)
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={form.notes}
                  onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Morning desk shift, VIP lobby..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-[11px] text-sky-900 dark:text-sky-200 flex items-start gap-2">
                <Lock className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>
                  Role is strictly locked to <strong>RECEPTION</strong>. Default password <strong>12345</strong> is hashed with salted PBKDF2-SHA256 before saving.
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
                  className="px-5 py-2.5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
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
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-extrabold uppercase">
                  <ShieldCheck className="w-3 h-3" />
                  {credentialReveal.mode === 'created' ? 'Reception Account Provisioned' : 'Password Regenerated'}
                </span>
                <h3 className="text-lg font-black mt-1">Secure Reception Credentials</h3>
                <p className="text-xs text-[#93c5fd]">
                  Deliver these login details securely to <strong>{credentialReveal.fullName}</strong>.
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
                  <span className="text-[10px] uppercase tracking-wider text-sky-300 font-bold block">Reception UID</span>
                  <span className="font-mono text-base font-black text-white break-all">{credentialReveal.uid}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(credentialReveal.uid, 'rec_modal_uid')}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1 cursor-pointer flex-shrink-0"
                >
                  {copiedField === 'rec_modal_uid' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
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
                  onClick={() => copyText(credentialReveal.temporaryPassword, 'rec_modal_pwd')}
                  className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#1a1400] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer flex-shrink-0"
                >
                  {copiedField === 'rec_modal_pwd' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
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
                Sign in immediately with <strong>{credentialReveal.uid}</strong> and password <strong>{credentialReveal.temporaryPassword}</strong>. Stored securely as a PBKDF2-SHA256 hash.
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `M2 Hotel Services — Reception Staff Login\nBranch: ${credentialReveal.branch}\nUID: ${credentialReveal.uid}\nPassword: ${credentialReveal.temporaryPassword}`,
                      'rec_modal_all'
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedField === 'rec_modal_all' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy Full Card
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
                <h3 className="text-base font-black text-slate-900 dark:text-white">Revoke Reception Access?</h3>
                <p className="text-xs text-slate-500 mt-1">
                  This permanently blocks <strong>{revokeTarget.fullName}</strong> ({revokeTarget.uid}) from signing in to Reception at <strong>{revokeTarget.branch}</strong>. All audit logs remain preserved.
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
