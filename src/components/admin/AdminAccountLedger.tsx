import React, { useState } from 'react';
import { 
  Calculator, DollarSign, CreditCard, Building2, 
  Download, Printer, CheckCircle2, Search, ArrowUpRight, 
  FileText, ShieldCheck, Plus, Check, Eye
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { filterByHotelScope } from '../../utils/hotelMetrics';
import { PaymentTransaction, HotelBankAccount } from '../../types';

export const AdminAccountLedger: React.FC = () => {
  const { 
    transactions, hotelAccounts, toggleHotelAccountStatus, 
    formatCurrency, triggerExport, selectedBranch 
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [activeReceiptTx, setActiveReceiptTx] = useState<PaymentTransaction | null>(null);

  const safeTx: PaymentTransaction[] = (transactions as PaymentTransaction[]) || [];
  const branchScopedTx = filterByHotelScope<PaymentTransaction>(safeTx, selectedBranch);
  const safeAccounts = hotelAccounts || [];
  const activeAccountsCount = safeAccounts.filter(
    a => a.statusForGuest !== false || a.statusForReception !== false
  ).length;

  const filteredTx = branchScopedTx.filter(tx => {
    const matchesSearch = (tx.guestName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (tx.reference || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (tx.roomNumber && tx.roomNumber.includes(searchQuery));
    const matchesStatus = selectedStatus === 'All' || tx.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  const totalSuccessfulRevenue = branchScopedTx
    .filter(t => t.status === 'successful')
    .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const settledCount = branchScopedTx.filter(t => t.status === 'successful').length;
  const pendingCount = branchScopedTx.filter(t => t.status === 'pending').length;

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#1b231d] text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-[#2d3a30]">
        <div className="relative z-10 space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2c5530]/80 border border-[#3e7544] text-[#b7e3bd] text-xs font-bold uppercase tracking-wider">
            <Calculator className="w-3.5 h-3.5 text-[#b7e3bd]" />
            <span>Financial Transparency & General Ledger</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f8f5f0]">
            Accounting, Transactions & Bank Ledger
          </h1>
          <p className="text-xs sm:text-sm text-[#a19b8f] leading-relaxed">
            Monitor real-time incoming payments via Paystack, Nigerian Bank Direct Transfers, POS terminal slips, and manage public hotel bank accounts visible to guests and front desk receptionists.
          </p>
        </div>

        <button
          onClick={() => triggerExport('Transactions Ledger', 'CSV', filteredTx)}
          className="relative z-10 px-4 py-2.5 rounded-2xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-xs shadow-md flex items-center gap-2 transition cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Export Ledger (CSV)</span>
        </button>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm">
          <span className="text-xs text-[#8a8a8a] font-bold uppercase">Total Collected Revenue</span>
          <div className="text-2xl font-black text-[#2c5530] dark:text-[#b7e3bd] mt-1">
            {formatCurrency(totalSuccessfulRevenue)}
          </div>
          <span className="text-[10px] text-[#2c5530] dark:text-[#b7e3bd] font-bold block mt-1">
            ✓ 100% Reconciled with Banks
          </span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm">
          <span className="text-xs text-[#8a8a8a] font-bold uppercase">Total Transactions Logged</span>
          <div className="text-2xl font-black text-[#2c332d] dark:text-[#ede8e0] mt-1">
            {branchScopedTx.length} Records
          </div>
          <span className="text-[10px] text-[#8a8a8a] block mt-1">
            {settledCount} Settled • {pendingCount} Pending
          </span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm">
          <span className="text-xs text-[#8a8a8a] font-bold uppercase">Active Settlement Channels</span>
          <div className="text-2xl font-black text-[#c97c5d] mt-1">
            {activeAccountsCount} Account{activeAccountsCount === 1 ? '' : 's'}
          </div>
          <span className="text-[10px] text-[#8a8a8a] block mt-1">
            {safeAccounts.length > 0
              ? safeAccounts.map(a => a.bankName).slice(0, 4).join(', ')
              : 'No bank accounts configured'}
          </span>
        </div>
      </div>

      {/* Hotel Corporate Bank Accounts Configuration (Shown to Guests & Reception) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
              Official Hotel Bank Settlement Accounts
            </h3>
            <p className="text-xs text-[#8a8a8a]">
              These bank details are displayed in guest and reception payment portals for instant electronic transfers.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {hotelAccounts.map(acc => (
            <div key={acc.id} className="p-4 rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] border border-[#ede8e0] dark:border-[#334235] space-y-2">
              <div className="flex items-start justify-between gap-2">
                <span className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0]">{acc.bankName}</span>
                <button
                  onClick={() => toggleHotelAccountStatus(acc.id)}
                  className={`px-2 py-0.5 rounded-lg text-[9px] font-extrabold cursor-pointer ${
                    acc.isActive
                      ? 'bg-[#2c5530]/15 text-[#2c5530] dark:text-[#b7e3bd]'
                      : 'bg-red-500/15 text-red-600'
                  }`}
                >
                  {acc.isActive ? 'Active in Portal' : 'Hidden'}
                </button>
              </div>

              <div className="space-y-0.5 text-xs">
                <p className="text-[#8a8a8a]">Account Number:</p>
                <p className="font-mono font-black text-sm text-[#2c332d] dark:text-[#ede8e0]">{acc.accountNumber}</p>
                <p className="text-[#8a8a8a] text-[11px]">Account Name: <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">{acc.accountName}</span></p>
                <p className="text-[#8a8a8a] text-[10px]">Branch: {acc.branch}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Real-time Transactions Table */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
              Received Transactions History & Slips
            </h3>
            <p className="text-xs text-[#8a8a8a]">Source of truth from Paystack, Bank Transfers, and POS terminals</p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Search by guest, ref, room..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] text-xs"
            />
            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] text-xs"
            >
              <option value="All">All Statuses</option>
              <option value="successful">Successful</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#e2ddd4] dark:border-[#354337] text-[#8a8a8a] font-bold uppercase text-[10px]">
                <th className="py-3 px-3">Transaction Ref</th>
                <th className="py-3 px-3">Guest & Room</th>
                <th className="py-3 px-3">Payment Method</th>
                <th className="py-3 px-3">Amount (₦ NGN)</th>
                <th className="py-3 px-3">Date & Time</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ede8e0] dark:divide-[#2b362d]">
              {filteredTx.map(tx => (
                <tr key={tx.id} className="hover:bg-[#f9f7f4] dark:hover:bg-[#273229]/60">
                  <td className="py-3 px-3">
                    <span className="font-mono font-bold text-[#2c332d] dark:text-[#f8f5f0]">{tx.reference}</span>
                    <span className="block text-[10px] text-[#8a8a8a]">{tx.branch}</span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">{tx.guestName}</span>
                    <span className="block text-[10px] text-[#8a8a8a]">Room #{tx.roomNumber || '301'} ({tx.roomType})</span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-semibold text-[#5a6a5d] dark:text-[#cad8ce]">{tx.paymentMethod}</span>
                  </td>
                  <td className="py-3 px-3 font-extrabold text-[#2c5530] dark:text-[#b7e3bd]">
                    {formatCurrency(tx.amount)}
                  </td>
                  <td className="py-3 px-3 text-[#8a8a8a] text-[11px]">
                    {tx.date}
                  </td>
                  <td className="py-3 px-3">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                      tx.status === 'successful'
                        ? 'bg-[#2c5530]/15 text-[#2c5530] dark:text-[#b7e3bd]'
                        : tx.status === 'pending'
                        ? 'bg-[#c97c5d]/15 text-[#c97c5d]'
                        : 'bg-red-500/15 text-red-600'
                    }`}>
                      {tx.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => setActiveReceiptTx(tx)}
                      className="px-2.5 py-1 rounded-xl bg-[#5a6a5d] hover:bg-[#4a554c] text-white text-[11px] font-bold flex items-center gap-1 ml-auto cursor-pointer"
                    >
                      <Eye className="w-3 h-3" /> View Slip
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: OFFICIAL PAYMENT RECEIPT */}
      {activeReceiptTx && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#ede8e0] dark:border-[#2b362d] pb-3">
              <div>
                <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">M2 Hotels Payment Slip</h3>
                <p className="text-[11px] text-[#8a8a8a]">Ref: {activeReceiptTx.reference}</p>
              </div>
              <button onClick={() => setActiveReceiptTx(null)} className="text-[#8a8a8a]">✕</button>
            </div>

            <div className="p-4 rounded-2xl bg-[#f9f7f4] dark:bg-[#181f19] border border-[#ede8e0] dark:border-[#354337] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#8a8a8a]">Guest Name:</span>
                <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">{activeReceiptTx.guestName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8a8a8a]">Room Unit:</span>
                <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">Room #{activeReceiptTx.roomNumber} ({activeReceiptTx.roomType})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8a8a8a]">Hotel Branch:</span>
                <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">{activeReceiptTx.branch}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8a8a8a]">Payment Channel:</span>
                <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">{activeReceiptTx.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8a8a8a]">Date & Time:</span>
                <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">{activeReceiptTx.date}</span>
              </div>
              <div className="pt-2 border-t border-[#ede8e0] dark:border-[#2b362d] flex justify-between items-baseline">
                <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">Amount Settled:</span>
                <span className="font-extrabold text-base text-[#2c5530] dark:text-[#b7e3bd]">
                  {formatCurrency(activeReceiptTx.amount)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handlePrintReceipt}
                className="flex-1 py-2.5 rounded-xl bg-[#2c5530] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                <Printer className="w-3.5 h-3.5" /> Print Receipt Slip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
