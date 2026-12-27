import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  Building2,
  FileUp,
  Mail,
  Phone,
  LogOut,
  CheckCircle2,
  Copy,
  Check,
  Loader2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { useUas } from '../../context/UasContext';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { ALLOWED_RECEIPT_MIME_TYPES, MAX_RECEIPT_SIZE_BYTES } from '../../uas/client';
import { formatUtcDate } from '../../uas/dateEngine';
import { UasStatusBadge } from './UasStatusBadge';

export const SubscriptionRecoveryPortal: React.FC = () => {
  const {
    summary,
    bankDetails,
    myRequests,
    loadBankDetails,
    refreshSubscription,
    submitManualPayment,
  } = useUas();
  const { authenticatedManager, logoutManagerSession, setIsLoggedIn } = useApp();
  const { showToast } = useToast();

  const [txRef, setTxRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    refreshSubscription(true);
    loadBankDetails();
  }, [refreshSubscription, loadBankDetails]);

  if (!summary) return null;

  const { access, plan, restriction } = summary;
  const priceLabel = `${plan.currency} ${plan.annualPrice.toLocaleString()}`;
  const isBankConfigured =
    plan.bankConfigured !== undefined
      ? plan.bankConfigured
      : Boolean(bankDetails?.bankName) &&
        !bankDetails?.bankName.toLowerCase().includes('configure bank name') &&
        Boolean(bankDetails?.accountNumber) &&
        !/^0+$/.test(bankDetails?.accountNumber || '');

  const handleSignOut = () => {
    if (authenticatedManager) logoutManagerSession();
    else setIsLoggedIn(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    if (!f) {
      setFile(null);
      return;
    }
    if (!ALLOWED_RECEIPT_MIME_TYPES.includes(f.type as never)) {
      showToast('Only PNG, JPEG, WebP images or PDF receipts are allowed.', 'error');
      e.target.value = '';
      setFile(null);
      return;
    }
    if (f.size > MAX_RECEIPT_SIZE_BYTES) {
      showToast('Receipt file must be 5 MB or smaller.', 'error');
      e.target.value = '';
      setFile(null);
      return;
    }
    setFile(f);
  };

  const handleCopyAccount = async () => {
    if (!bankDetails?.accountNumber) return;
    try {
      await navigator.clipboard.writeText(bankDetails.accountNumber);
      setCopied(true);
      showToast('Account number copied.', 'success');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      showToast('Copy failed. Please copy manually.', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      showToast('Please attach a valid payment receipt.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await submitManualPayment({
        transactionReference: txRef.trim(),
        paymentDate,
        file,
      });
      setTxRef('');
      setFile(null);
      showToast('Payment receipt submitted for Super Admin review.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit payment request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#11161d] border border-red-500/40 shadow-2xl space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-2xl bg-red-500/15 text-red-400 flex-shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-widest text-red-400">
                Subscription Recovery Portal · {access.appName}
              </p>
              <h1 className="text-xl sm:text-2xl font-black text-white">{access.orgName}</h1>
              <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                {restriction.reason ||
                  'Administrator access is temporarily restricted pending annual subscription renewal. All organization data is safely preserved and ordinary authorized users retain access.'}
              </p>
            </div>
          </div>
          <UasStatusBadge tone="red" label={access.statusLabel} size="md" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="p-3.5 rounded-xl bg-[#0b0f14] border border-slate-800">
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Application</p>
            <p className="text-sm font-bold text-white">{access.appName}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0b0f14] border border-slate-800">
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
              {access.expiryDate ? 'Expiry Date' : 'Registration Period Ended'}
            </p>
            <p className="text-sm font-bold text-red-300">
              {access.expiryDate
                ? formatUtcDate(access.expiryDate)
                : formatUtcDate(access.registrationPeriodEndsAt)}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0b0f14] border border-slate-800">
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Annual Fee</p>
            <p className="text-sm font-black text-amber-400">{priceLabel}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => refreshSubscription(true)}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white inline-flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Check Renewal Status
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="px-4 py-2 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-xs font-bold text-red-200 inline-flex items-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Bank Details + Receipt Upload */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-[#11161d] border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-white font-extrabold text-sm">
            <Building2 className="w-4 h-4 text-amber-400" />
            <span>Bank Transfer Details</span>
          </div>

          {!isBankConfigured && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <span>
                Super Admin has not saved live bank details yet. Contact {plan.supportContactEmail} before transferring.
              </span>
            </div>
          )}

          {bankDetails ? (
            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[#0b0f14] border border-slate-800">
                <p className="text-slate-400 font-bold uppercase text-[10px]">Bank Name</p>
                <p className="text-white font-bold text-sm">{bankDetails.bankName}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#0b0f14] border border-slate-800">
                <p className="text-slate-400 font-bold uppercase text-[10px]">Account Name</p>
                <p className="text-white font-bold text-sm">{bankDetails.accountName}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#0b0f14] border border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <p className="text-slate-400 font-bold uppercase text-[10px]">Account Number</p>
                  <p className="text-white font-bold text-sm">{bankDetails.accountNumber}</p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              {bankDetails.branchOrSwift && (
                <div className="p-3 rounded-xl bg-[#0b0f14] border border-slate-800">
                  <p className="text-slate-400 font-bold uppercase text-[10px]">Branch / SWIFT</p>
                  <p className="text-white font-bold text-sm">{bankDetails.branchOrSwift}</p>
                </div>
              )}
              {bankDetails.paymentInstructions && (
                <p className="text-xs text-slate-400 bg-[#0b0f14] p-3 rounded-xl border border-slate-800 leading-relaxed">
                  {bankDetails.paymentInstructions}
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-400">Loading bank transfer details...</p>
          )}

          {/* Contact Super Admin */}
          <div className="pt-3 border-t border-slate-800 space-y-2 text-xs">
            <p className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">
              Contact Super Admin
            </p>
            <div className="flex items-center gap-2 text-slate-200">
              <Mail className="w-3.5 h-3.5 text-amber-400" />
              <a href={`mailto:${plan.supportContactEmail}`} className="hover:underline">
                {plan.supportContactEmail}
              </a>
            </div>
            <div className="flex items-center gap-2 text-slate-200">
              <Phone className="w-3.5 h-3.5 text-amber-400" />
              <span>{plan.supportContactPhone}</span>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 rounded-3xl bg-[#11161d] border border-slate-800 space-y-4"
        >
          <div className="flex items-center gap-2 text-white font-extrabold text-sm">
            <FileUp className="w-4 h-4 text-emerald-400" />
            <span>Submit Payment Receipt</span>
          </div>

          <input
            type="text"
            required
            minLength={3}
            value={txRef}
            onChange={(e) => setTxRef(e.target.value)}
            placeholder="Transaction Reference *"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-sm text-white placeholder-slate-500"
          />

          <input
            type="date"
            required
            value={paymentDate}
            onChange={(e) => setPaymentDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-sm text-white"
          />

          <input
            type="file"
            required
            accept="image/png,image/jpeg,image/webp,application/pdf"
            onChange={handleFileChange}
            className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-amber-500/20 file:text-amber-300 file:font-bold bg-[#0b0f14] border border-slate-700 rounded-xl p-1.5"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-[#0b0f14] text-sm font-black inline-flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Submit for Verification
              </>
            )}
          </button>
        </form>
      </div>

      {/* Request Status */}
      <div className="p-6 rounded-3xl bg-[#11161d] border border-slate-800 space-y-3">
        <h3 className="text-sm font-extrabold text-white">Payment Request Status</h3>
        {myRequests.length === 0 ? (
          <p className="text-xs text-slate-400">No payment requests submitted yet.</p>
        ) : (
          <div className="space-y-2">
            {myRequests.map((req) => (
              <div
                key={req.id}
                className="p-3.5 rounded-xl bg-[#0b0f14] border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-bold text-white">{req.transactionReference}</p>
                  <p className="text-slate-400">
                    {req.currency} {req.expectedAmount.toLocaleString()} · {formatUtcDate(req.paymentDate)}
                  </p>
                  {req.rejectionReason && (
                    <p className="text-red-400 mt-1">Rejected: {req.rejectionReason}</p>
                  )}
                </div>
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
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
