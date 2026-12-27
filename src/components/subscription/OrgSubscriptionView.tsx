import React, { useEffect, useState } from 'react';
import {
  Building2,
  Calendar,
  Clock,
  CreditCard,
  FileUp,
  Bell,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Check,
  ShieldAlert,
  Loader2,
  RefreshCw,
  AlertTriangle,
  Mail,
  Phone,
} from 'lucide-react';
import { useUas } from '../../context/UasContext';
import { useToast } from '../../context/ToastContext';
import { formatUtcDate } from '../../uas/dateEngine';
import { ALLOWED_RECEIPT_MIME_TYPES, MAX_RECEIPT_SIZE_BYTES } from '../../uas/client';
import { UasStatusBadge } from './UasStatusBadge';

export const OrgSubscriptionView: React.FC = () => {
  const {
    summary,
    bankDetails,
    myRequests,
    notifications,
    isLoading,
    error,
    loadBankDetails,
    refreshSubscription,
    submitManualPayment,
    markNotificationRead,
  } = useUas();
  const { showToast } = useToast();

  // Bank details are ONLY shown after the org admin explicitly opens the payment view.
  const [showPaymentPage, setShowPaymentPage] = useState(false);
  const [loadingBank, setLoadingBank] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [txRef, setTxRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Pull the latest live plan pricing & bank details whenever a hotel opens Subscriptions
  useEffect(() => {
    refreshSubscription(true);
    loadBankDetails();
  }, [refreshSubscription, loadBankDetails]);

  const handleOpenPaymentPage = async () => {
    setLoadingBank(true);
    try {
      await Promise.all([refreshSubscription(true), loadBankDetails()]);
      setShowPaymentPage(true);
    } finally {
      setLoadingBank(false);
    }
  };

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      showToast(`${label} copied.`, 'success');
      window.setTimeout(() => setCopiedField(null), 1600);
    } catch {
      showToast('Copy failed. Please copy manually.', 'error');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ALLOWED_RECEIPT_MIME_TYPES.includes(file.type as never)) {
      showToast('Only PNG, JPEG, WebP images or PDF receipts are allowed.', 'error');
      e.target.value = '';
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_RECEIPT_SIZE_BYTES) {
      showToast('Receipt file must be 5 MB or smaller.', 'error');
      e.target.value = '';
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      showToast('Please attach a valid payment receipt (PNG, JPEG, WebP, or PDF).', 'error');
      return;
    }
    if (txRef.trim().length < 3) {
      showToast('Please enter the bank transaction reference.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await submitManualPayment({
        transactionReference: txRef.trim(),
        paymentDate,
        file: selectedFile,
        notes: notes.trim() || undefined,
      });
      setTxRef('');
      setNotes('');
      setSelectedFile(null);
      showToast('Payment request submitted. Awaiting Super Admin approval.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Submission failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading && !summary) {
    return (
      <div className="p-8 rounded-3xl bg-[#11161d] border border-slate-800 flex items-center justify-center gap-3 text-slate-300">
        <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
        <span className="text-sm font-semibold">Loading Annual Subscription status...</span>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="p-6 rounded-3xl bg-[#11161d] border border-red-500/30 text-slate-200 space-y-3">
        <div className="flex items-center gap-2 text-red-400 font-bold text-sm">
          <ShieldAlert className="w-4 h-4" />
          <span>Unable to reach subscription service</span>
        </div>
        <p className="text-xs text-slate-400">{error || 'Please refresh and try again.'}</p>
        <button
          type="button"
          onClick={() => refreshSubscription(false)}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white inline-flex items-center gap-2"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const { access, plan, pendingRequestCount } = summary;
  const priceLabel = `${plan.currency} ${plan.annualPrice.toLocaleString()}`;
  const isBankConfigured =
    plan.bankConfigured !== undefined
      ? plan.bankConfigured
      : Boolean(bankDetails?.bankName) &&
        !bankDetails?.bankName.toLowerCase().includes('configure bank name') &&
        Boolean(bankDetails?.accountNumber) &&
        !/^0+$/.test(bankDetails?.accountNumber || '');

  // ---- PAYMENT / BANK TRANSFER SUB-PAGE ----
  if (showPaymentPage) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setShowPaymentPage(false)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#11161d] border border-slate-700 text-slate-200 hover:bg-slate-800 text-xs font-bold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Summary
          </button>
          <UasStatusBadge tone={access.badgeTone} label={access.statusLabel} size="md" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Protected Bank Transfer Details */}
          <div className="p-6 rounded-3xl bg-[#11161d] border border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-white">Manual Bank Transfer Details</h2>
                  <p className="text-xs text-slate-400">
                    Annual Subscription · 12 Months · Unlimited Users
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#0b0f14] border border-amber-500/30 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Annual Fee
              </span>
              <span className="text-xl font-black text-amber-400">{priceLabel}</span>
            </div>

            {!isBankConfigured && (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>
                  Super Admin has not yet published live bank account details. Please contact{' '}
                  <strong>{plan.supportContactEmail}</strong> ({plan.supportContactPhone}) before making a transfer.
                </span>
              </div>
            )}

            {bankDetails ? (
              <div className="space-y-3">
                {[
                  { label: 'Bank Name', value: bankDetails.bankName },
                  { label: 'Account Name', value: bankDetails.accountName },
                  { label: 'Account Number', value: bankDetails.accountNumber },
                  ...(bankDetails.branchOrSwift
                    ? [{ label: 'Branch / SWIFT', value: bankDetails.branchOrSwift }]
                    : []),
                ].map((row) => (
                  <div
                    key={row.label}
                    className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {row.label}
                      </p>
                      <p className="text-sm font-bold text-white break-all">{row.value}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(row.label, row.value)}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex-shrink-0"
                      aria-label={`Copy ${row.label}`}
                    >
                      {copiedField === row.label ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                ))}

                {bankDetails.paymentInstructions && (
                  <p className="text-xs text-slate-400 bg-slate-900/50 p-3 rounded-xl border border-slate-800 leading-relaxed">
                    {bankDetails.paymentInstructions}
                  </p>
                )}

                <div className="p-3 rounded-xl bg-[#0b0f14] border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-amber-400" />
                    {plan.supportContactEmail}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-amber-400" />
                    {plan.supportContactPhone}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 text-xs text-slate-400">
                Bank details are unavailable. Please contact Super Admin ({plan.supportContactEmail}).
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 leading-relaxed">
              No automatic activation occurs after receipt upload. Super Admin will independently verify your transfer before activating or renewing your subscription.
            </div>
          </div>

          {/* Submit Payment Receipt Form */}
          <form
            onSubmit={handleSubmit}
            className="p-6 rounded-3xl bg-[#11161d] border border-slate-800 space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400">
                <FileUp className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-white">Submit Payment Request</h2>
                <p className="text-xs text-slate-400">{access.orgName}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 block">
                Transaction Reference *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={txRef}
                onChange={(e) => setTxRef(e.target.value)}
                placeholder="e.g. TRF-2026-8849201"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 block">Payment Date *</label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 block">
                Payment Receipt (PNG, JPEG, WebP, or PDF · max 5 MB) *
              </label>
              <input
                type="file"
                required
                accept="image/png,image/jpeg,image/webp,application/pdf"
                onChange={handleFileChange}
                className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-500/20 file:text-amber-300 hover:file:bg-amber-500/30 bg-[#0b0f14] border border-slate-700 rounded-xl p-1.5"
              />
              {selectedFile && (
                <p className="text-[11px] text-emerald-400 font-semibold">
                  Selected: {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 block">Notes (optional)</label>
              <textarea
                rows={2}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any payer name or transfer remark..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f14] border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-[#0b0f14] text-sm font-black transition inline-flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Submit Payment Request
                </>
              )}
            </button>
          </form>
        </div>

        {/* Request Status History */}
        <div className="p-6 rounded-3xl bg-[#11161d] border border-slate-800 space-y-4">
          <h3 className="text-sm font-extrabold text-white">Submitted Payment Requests</h3>
          {myRequests.length === 0 ? (
            <p className="text-xs text-slate-400">No payment requests submitted yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[540px]">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
                    <th className="py-2.5 pr-4">Reference</th>
                    <th className="py-2.5 pr-4">Amount</th>
                    <th className="py-2.5 pr-4">Payment Date</th>
                    <th className="py-2.5 pr-4">Receipt</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {myRequests.map((req) => (
                    <tr key={req.id} className="text-slate-200">
                      <td className="py-3 pr-4 font-bold">{req.transactionReference}</td>
                      <td className="py-3 pr-4">
                        {req.currency} {req.expectedAmount.toLocaleString()}
                      </td>
                      <td className="py-3 pr-4">{formatUtcDate(req.paymentDate)}</td>
                      <td className="py-3 pr-4 text-slate-400 truncate max-w-[140px]">
                        {req.receiptFileName}
                      </td>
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
                      <td className="py-3 text-slate-400">
                        {req.rejectionReason || req.renewalRuleApplied || 'Awaiting review'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---- MINIMAL ORGANIZATION ADMIN SUBSCRIPTION SUMMARY ----
  return (
    <div className="space-y-6">
      <div className="p-6 sm:p-8 rounded-3xl bg-[#11161d] border border-slate-800 shadow-xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
              {access.appName} · Annual Subscription
            </p>
            <h1 className="text-xl sm:text-2xl font-black text-white">{access.orgName}</h1>
            <p className="text-xs text-slate-400">
              12 calendar months · Unlimited users · Manual bank transfer
            </p>
          </div>
          <UasStatusBadge tone={access.badgeTone} label={access.statusLabel} size="md" />
        </div>

        {/* Strictly Minimal 4-Metric Summary requested for Org Admins */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-[#0b0f14] border border-slate-800 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Subscription Status
            </p>
            <p className="text-base font-extrabold text-white">{access.statusLabel}</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#0b0f14] border border-slate-800 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <Calendar className="w-3.5 h-3.5" />
              <span>Start Date</span>
            </div>
            <p className="text-base font-extrabold text-white">
              {access.startDate ? formatUtcDate(access.startDate) : formatUtcDate(access.registeredAt)}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#0b0f14] border border-slate-800 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <Calendar className="w-3.5 h-3.5" />
              <span>Expiry Date</span>
            </div>
            <p className="text-base font-extrabold text-white">
              {access.expiryDate
                ? formatUtcDate(access.expiryDate)
                : `${formatUtcDate(access.registrationPeriodEndsAt)} (Trial)`}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#0b0f14] border border-slate-800 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <Clock className="w-3.5 h-3.5" />
              <span>Days Remaining</span>
            </div>
            <p
              className={`text-base font-extrabold ${
                access.badgeTone === 'green'
                  ? 'text-emerald-400'
                  : access.badgeTone === 'amber'
                    ? 'text-amber-400'
                    : 'text-red-400'
              }`}
            >
              {access.daysRemaining} day{access.daysRemaining === 1 ? '' : 's'}
              {access.isGracePeriod ? ' (Grace)' : access.isRegistrationPeriod ? ' (Reg Period)' : ''}
            </p>
          </div>
        </div>

        {/* Live Plan Selection & Pushed Bank Details Card */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
          <div className="p-5 rounded-2xl bg-[#0b0f14] border-2 border-amber-500/40 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                  Available Plan · Live From Super Admin
                </p>
                <h2 className="text-lg font-black text-white mt-0.5">{plan.planName}</h2>
                <p className="text-xs text-slate-400">
                  {plan.durationMonths} calendar months · Unlimited users &amp; staff
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase text-slate-400">Annual Fee</p>
                <p className="text-xl font-black text-amber-400">{priceLabel}</p>
              </div>
            </div>
            {plan.updatedAt && (
              <p className="text-[11px] text-slate-500">
                Plan pricing updated: {formatUtcDate(plan.updatedAt)}
              </p>
            )}
            <button
              type="button"
              disabled={loadingBank}
              onClick={handleOpenPaymentPage}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-[#0b0f14] text-xs font-black inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {loadingBank ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CreditCard className="w-4 h-4" />
              )}
              {access.expiryDate ? 'Select Plan & Submit Renewal' : 'Select Plan & Submit Payment'}
            </button>
          </div>

          <div className="p-5 rounded-2xl bg-[#0b0f14] border border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-white">
                <Building2 className="w-4 h-4 text-amber-400" />
                <span>Super Admin Bank Details</span>
              </div>
              <UasStatusBadge
                tone={isBankConfigured ? 'green' : 'amber'}
                label={isBankConfigured ? 'Live' : 'Pending Setup'}
              />
            </div>

            {bankDetails && isBankConfigured ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-800/80">
                  <span className="text-slate-400">Bank Name</span>
                  <span className="font-bold text-white">{bankDetails.bankName}</span>
                </div>
                <div className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-800/80">
                  <span className="text-slate-400">Account Name</span>
                  <span className="font-bold text-white text-right">{bankDetails.accountName}</span>
                </div>
                <div className="flex items-center justify-between gap-2 py-1.5">
                  <span className="text-slate-400">Account Number</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-amber-300 text-sm">
                      {bankDetails.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('Account Number', bankDetails.accountNumber)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                      aria-label="Copy Account Number"
                    >
                      {copiedField === 'Account Number' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-amber-200/90 leading-relaxed">
                Super Admin has not saved live bank transfer details yet. Once updated in Super Admin Settings, they appear here automatically.
              </p>
            )}
          </div>
        </div>

        {/* Refresh & Status Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800">
          <div className="text-xs text-slate-400">
            {pendingRequestCount > 0 ? (
              <span className="text-amber-300 font-bold">
                {pendingRequestCount} pending payment request{pendingRequestCount > 1 ? 's' : ''} awaiting Super Admin approval.
              </span>
            ) : (
              <span>Pricing &amp; bank details sync directly from Super Admin.</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              refreshSubscription(true);
              loadBankDetails();
            }}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Plan &amp; Bank Details
          </button>
        </div>
      </div>

      {/* Subscription Notifications */}
      {notifications.length > 0 && (
        <div className="p-6 rounded-3xl bg-[#11161d] border border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <Bell className="w-4 h-4 text-amber-400" />
            <span>Subscription Notifications</span>
          </div>
          <div className="space-y-2">
            {notifications.slice(0, 8).map((n) => (
              <div
                key={n.id}
                className="p-3.5 rounded-xl bg-[#0b0f14] border border-slate-800 flex items-start justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-white">{n.title}</p>
                  <p className="text-xs text-slate-400">{n.message}</p>
                  <p className="text-[10px] text-slate-500">{formatUtcDate(n.createdAt)}</p>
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
        </div>
      )}
    </div>
  );
};
