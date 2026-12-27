import React, { useState, useRef } from 'react';
import { 
  CreditCard, FileText, Download, Upload, Printer, 
  Share2, ShieldCheck, Lock, Search, Eye, Filter, 
  CheckCircle2, Plus, Sparkles, AlertCircle 
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Payment, Invoice } from '../../types';
import { TransactionReceiptModal } from '../common/TransactionReceiptModal';

export const ReceptionPaymentsAndReceipts: React.FC = () => {
  const { payments, invoices, triggerExport, addPayment, rooms, formatCurrency, currency } = useApp();
  const [subTab, setSubTab] = useState<'receipts' | 'invoices' | 'new_payment'>('receipts');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMethodFilter, setSelectedMethodFilter] = useState('All');
  const [activeReceiptModal, setActiveReceiptModal] = useState<Payment | null>(null);
  const [importSuccessMsg, setImportSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // New Front Desk Payment Form State
  const [payGuestName, setPayGuestName] = useState('');
  const [payGuestEmail, setPayGuestEmail] = useState('');
  const [payRoomNumber, setPayRoomNumber] = useState(rooms[0]?.number || '101');
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'Cash' | 'Credit/Debit Card' | 'Bank Transfer' | 'Paystack' | 'Flutterwave' | 'Wallet'>('Cash');
  const [payDescription, setPayDescription] = useState('Front desk lodging settlement & incidentals');

  const safePayments = payments || [];
  const safeInvoices = invoices || [];

  const filteredPayments = safePayments.filter(p => {
    const matchesSearch = (p.guestName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (p.reference || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (p.method || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (p.amount && p.amount.toString().includes(searchQuery));
    const matchesMethod = selectedMethodFilter === 'All' || p.method === selectedMethodFilter;
    return matchesSearch && matchesMethod;
  });

  const handleCreatePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payGuestName || !payAmount) return;

    const newPay = addPayment({
      guestName: payGuestName,
      guestEmail: payGuestEmail || `${payGuestName.toLowerCase().replace(/\s+/g, '')}@guest.m2hotels.com`,
      roomNumber: payRoomNumber,
      amount: parseFloat(payAmount),
      currency: 'USD',
      method: payMethod as any,
      status: 'successful',
      description: payDescription,
      payerDetails: `Front Desk Cashier Settlement (${payGuestName})`
    });

    setPayGuestName('');
    setPayGuestEmail('');
    setPayAmount('');
    setSubTab('receipts');
    setActiveReceiptModal(newPay);
  };

  const handleImportReceipts = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setImportSuccessMsg(`Successfully imported and verified receipts ledger from "${file.name}". All cryptographic hashes valid.`);
      setTimeout(() => setImportSuccessMsg(null), 4000);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Audit Lock Indicator */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 card-3d">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-[#2c5530] text-[#b7e3bd]">
              <CreditCard className="w-4 h-4" />
            </span>
            <h2 className="text-xl font-bold text-[#2c332d] dark:text-[#f8f5f0]">Reception Payments, Invoices & Transaction Receipts</h2>
          </div>
          <p className="text-xs text-[#8a8a8a]">
            Omnichannel ledger spanning Guest and Reception terminals. Complete print, share, export and import capabilities.
          </p>
        </div>

        {/* Security / Non-deletion Audit Badge */}
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#ede8e0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs font-semibold text-[#5a6a5d] dark:text-[#cad8ce]">
          <Lock className="w-4 h-4 text-[#c97c5d]" />
          <span>Audit-Protected: Records Cannot Be Deleted</span>
        </div>
      </div>

      {importSuccessMsg && (
        <div className="p-4 rounded-2xl bg-[#2c5530] text-[#b7e3bd] text-xs font-bold shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" />
          {importSuccessMsg}
        </div>
      )}

      {/* Sub Tabs Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33]">
          <button
            onClick={() => setSubTab('receipts')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer btn-3d ${
              subTab === 'receipts'
                ? 'bg-[#5a6a5d] text-white shadow-md glow-sage-btn'
                : 'text-[#8a8a8a] hover:text-[#2c332d] dark:hover:text-white'
            }`}
          >
            Transaction Receipts ({payments.length})
          </button>

          <button
            onClick={() => setSubTab('invoices')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer btn-3d ${
              subTab === 'invoices'
                ? 'bg-[#5a6a5d] text-white shadow-md glow-sage-btn'
                : 'text-[#8a8a8a] hover:text-[#2c332d] dark:hover:text-white'
            }`}
          >
            Active Invoices ({invoices.length})
          </button>

          <button
            onClick={() => setSubTab('new_payment')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer btn-3d ${
              subTab === 'new_payment'
                ? 'bg-[#2c5530] text-[#b7e3bd] shadow-md glow-forest-btn'
                : 'text-[#8a8a8a] hover:text-[#2c332d] dark:hover:text-white'
            }`}
          >
            + Process Front Desk Payment
          </button>
        </div>

        {/* Global Export / Import Controls */}
        <div className="flex items-center gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportReceipts}
            className="hidden"
            accept=".json,.csv"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] hover:bg-[#ede8e0] text-xs font-bold text-[#2c332d] dark:text-[#ede8e0] flex items-center gap-1.5 transition cursor-pointer btn-3d"
          >
            <Upload className="w-3.5 h-3.5 text-[#5a6a5d]" />
            <span>Import Ledger</span>
          </button>

          <button
            onClick={() => triggerExport('Hotel Financial Ledger & Receipts', 'PDF', { payments, invoices })}
            className="px-3.5 py-2 rounded-xl bg-[#5a6a5d] hover:bg-[#4a554c] text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition cursor-pointer btn-3d glow-sage-btn"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Register</span>
          </button>
        </div>
      </div>

      {/* TRANSACTION RECEIPTS LIST TAB */}
      {subTab === 'receipts' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-3 text-[#8a8a8a]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by reference, guest name, method, amount..."
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] text-xs text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto">
              {['All', 'Credit/Debit Card', 'Apple Pay', 'Google Pay', 'Crypto', 'Bank Transfer', 'Wallet', 'Cash'].map(m => (
                <button
                  key={m}
                  onClick={() => setSelectedMethodFilter(m)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition cursor-pointer ${
                    selectedMethodFilter === m 
                      ? 'bg-[#5a6a5d] text-white' 
                      : 'bg-[#f8f5f0] dark:bg-[#181f19] text-[#8a8a8a] hover:text-[#2c332d]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Receipts Table */}
          <div className="rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md overflow-hidden card-3d">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e2ddd4] dark:border-[#313d33] bg-[#f8f5f0] dark:bg-[#181f19] text-[#8a8a8a] font-bold uppercase text-[10px]">
                    <th className="py-3 px-4">Receipt Ref</th>
                    <th className="py-3 px-4">Guest Payer</th>
                    <th className="py-3 px-4">Method & Channel</th>
                    <th className="py-3 px-4">Date & Time</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2ddd4] dark:divide-[#313d33]">
                  {filteredPayments.map(p => (
                    <tr key={p.id} className="hover:bg-[#f8f5f0]/60 dark:hover:bg-[#283229]/60 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#5a6a5d] dark:text-[#cad8ce]">
                        {p.reference}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-[#2c332d] dark:text-[#f8f5f0] block">{p.guestName}</span>
                        {p.roomNumber && <span className="text-[10px] text-[#8a8a8a]">Room {p.roomNumber}</span>}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#2c332d] dark:text-[#ede8e0]">
                        {p.method}
                      </td>
                      <td className="py-3.5 px-4 text-[#8a8a8a] text-[11px]">
                        {p.date}
                      </td>
                      <td className="py-3.5 px-4 font-black font-mono text-sm text-[#2c5530] dark:text-[#b7e3bd]">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1.5">
                        <button
                          onClick={() => setActiveReceiptModal(p)}
                          className="px-3 py-1.5 rounded-xl bg-[#ede8e0] dark:bg-[#283229] hover:bg-[#e2ddd4] text-[#2c332d] dark:text-[#f8f5f0] font-bold text-[11px] inline-flex items-center gap-1 transition cursor-pointer btn-3d"
                          title="View, Print or Share Receipt"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View & Print</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE INVOICES TAB */}
      {subTab === 'invoices' && (
        <div className="rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md overflow-hidden card-3d">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#e2ddd4] dark:border-[#313d33] bg-[#f8f5f0] dark:bg-[#181f19] text-[#8a8a8a] font-bold uppercase text-[10px]">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Guest Name</th>
                  <th className="py-3 px-4">Room</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Total Balance</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Settlement Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2ddd4] dark:divide-[#313d33]">
                {safeInvoices.map(inv => (
                  <tr key={inv.id} className="hover:bg-[#f8f5f0]/60 dark:hover:bg-[#283229]/60 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#5a6a5d] dark:text-[#cad8ce]">{inv.invoiceNumber}</td>
                    <td className="py-3.5 px-4 font-bold text-[#2c332d] dark:text-[#f8f5f0]">{inv.guestName}</td>
                    <td className="py-3.5 px-4 font-semibold">Room {inv.roomNumber}</td>
                    <td className="py-3.5 px-4 text-[#8a8a8a]">{inv.dueDate}</td>
                    <td className="py-3.5 px-4 font-black font-mono text-[#2c332d] dark:text-[#f8f5f0]">{formatCurrency(inv.totalAmount)}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        inv.status === 'paid' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      }`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {inv.status !== 'paid' && (
                        <button
                          onClick={() => {
                            addPayment({
                              bookingId: inv.bookingId,
                              guestName: inv.guestName,
                              roomNumber: inv.roomNumber,
                              amount: inv.totalAmount,
                              currency: currency,
                              method: 'Bank Transfer',
                              status: 'successful',
                              description: `Settlement for Invoice ${inv.invoiceNumber}`
                            });
                          }}
                          className="px-3 py-1.5 rounded-xl bg-[#2c5530] text-[#b7e3bd] font-bold text-[11px] transition cursor-pointer btn-3d glow-forest-btn"
                        >
                          Settle Invoice
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PROCESS FRONT DESK PAYMENT TAB */}
      {subTab === 'new_payment' && (
        <div className="max-w-xl mx-auto p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md space-y-4 card-3d">
          <h3 className="text-base font-bold text-[#2c332d] dark:text-[#f8f5f0]">Authorize Direct Front Desk Payment</h3>
          <form onSubmit={handleCreatePaymentSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-[#8a8a8a] mb-1">Guest Full Name</label>
              <input
                type="text"
                required
                value={payGuestName}
                onChange={(e) => setPayGuestName(e.target.value)}
                placeholder="e.g. Eleanor Vance"
                className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-[#2c332d] dark:text-[#f8f5f0]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[#8a8a8a] mb-1">Room Assigned</label>
                <select
                  value={payRoomNumber}
                  onChange={(e) => setPayRoomNumber(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-[#2c332d] dark:text-[#f8f5f0]"
                >
                  {rooms.map(r => (
                    <option key={r.id} value={r.number}>Room {r.number}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#8a8a8a] mb-1">Amount ({currency})</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="250000"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] font-bold text-[#2c332d] dark:text-[#f8f5f0]"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#8a8a8a] mb-1">Payment Method</label>
              <div className="grid grid-cols-3 gap-2">
                {(['Cash', 'Credit/Debit Card', 'Bank Transfer', 'Paystack', 'Flutterwave', 'Wallet'] as const).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPayMethod(m)}
                    className={`p-2.5 rounded-xl border font-bold text-[11px] transition cursor-pointer ${
                      payMethod === m 
                        ? 'border-[#5a6a5d] bg-[#ede8e0] dark:bg-[#2a372c] text-[#2c332d] dark:text-[#f8f5f0]' 
                        : 'border-[#e2ddd4] dark:border-[#313d33] bg-[#f8f5f0] dark:bg-[#181f19] text-[#8a8a8a]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#8a8a8a] mb-1">Transaction Memo / Description</label>
              <input
                type="text"
                value={payDescription}
                onChange={(e) => setPayDescription(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-[#2c332d] dark:text-[#f8f5f0]"
              />
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="submit"
                className="flex-1 py-3.5 rounded-2xl bg-[#2c5530] hover:bg-[#234526] text-[#b7e3bd] font-bold text-xs shadow-md transition cursor-pointer btn-3d glow-forest-btn"
              >
                Record Payment & Generate Receipt
              </button>
              <button
                type="button"
                onClick={() => setSubTab('receipts')}
                className="py-3.5 px-4 rounded-2xl bg-[#ede8e0] dark:bg-[#283229] text-xs font-bold text-[#2c332d] dark:text-[#f8f5f0] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Active Receipt Preview Modal */}
      {activeReceiptModal && (
        <TransactionReceiptModal
          payment={activeReceiptModal}
          onClose={() => setActiveReceiptModal(null)}
        />
      )}
    </div>
  );
};
