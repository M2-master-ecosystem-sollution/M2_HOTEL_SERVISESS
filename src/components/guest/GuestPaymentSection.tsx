import React, { useState } from 'react';
import { 
  CreditCard, Wallet, Smartphone, Globe, Building2, 
  CheckCircle2, ArrowRight, ShieldCheck, Download, Printer, 
  Share2, FileText, Plus, DollarSign, Bitcoin, RefreshCw, Copy, Check 
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Payment, PaymentMethod } from '../../types';
import { TransactionReceiptModal } from '../common/TransactionReceiptModal';

interface GuestPaymentSectionProps {
  initialSubTab?: 'gateways' | 'history' | 'invoices' | 'bank_accounts';
}

export const GuestPaymentSection: React.FC<GuestPaymentSectionProps> = ({ initialSubTab = 'gateways' }) => {
  const { 
    currentUser, payments, invoices, addPayment, triggerExport,
    hotelAccounts, currency, formatCurrency, exchangeRates 
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'gateways' | 'history' | 'invoices' | 'bank_accounts'>(initialSubTab);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('Bank Transfer');
  const [amountInput, setAmountInput] = useState<string>('185000');
  const [noteInput, setNoteInput] = useState<string>('Direct Suite Reservation Settlement');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [lastPayment, setLastPayment] = useState<Payment | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState<boolean>(false);
  const [activeReceiptForModal, setActiveReceiptForModal] = useState<Payment | null>(null);
  const [selectedInvoiceToPay, setSelectedInvoiceToPay] = useState<string | null>(null);
  const [copiedBankInfo, setCopiedBankInfo] = useState<string | null>(null);

  // Active hotel bank accounts visible to guest
  const activeHotelAccounts = hotelAccounts.filter(a => a.isActive);

  const paymentMethodsList: { id: PaymentMethod; name: string; desc: string; icon: any; badge?: string }[] = [
    { id: 'Bank Transfer', name: 'Nigerian Bank Direct Wire', desc: 'Instant NIP to Zenith, GTBank, FirstBank', icon: Building2, badge: 'Recommended' },
    { id: 'Paystack', name: 'Paystack Card & USSD', desc: 'Debit Card, USSD (*737#), NQR', icon: DollarSign, badge: 'Instant' },
    { id: 'Flutterwave', name: 'Flutterwave Barter', desc: 'Pan-African & Global cards', icon: Globe, badge: 'Instant' },
    { id: 'Credit/Debit Card', name: 'International Visa / MC', desc: 'Global card payment gateway', icon: CreditCard, badge: 'USD/EUR' },
    { id: 'Wallet', name: 'M2 Hotel Wallet', desc: 'Preloaded suite folio credit', icon: Wallet, badge: 'Auto-Debit' },
    { id: 'Cash', name: 'Front Desk Cash / POS', desc: 'Pay directly at hotel reception', icon: Building2, badge: 'Desk' }
  ];

  const handleProcessPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amountInput);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return;

    setIsProcessing(true);

    setTimeout(() => {
      const paymentRecord = addPayment({
        bookingId: selectedInvoiceToPay || 'SUITE_PAYMENT',
        guestName: currentUser.name,
        guestEmail: currentUser.email,
        roomNumber: currentUser.roomNumber || '101',
        amount: parsedAmount,
        currency: currency,
        method: selectedMethod,
        status: 'successful',
        description: selectedInvoiceToPay ? `Settled Invoice ${selectedInvoiceToPay}` : noteInput,
        cardLast4: selectedMethod === 'Credit/Debit Card' ? '8821' : undefined,
        payerDetails: `${currentUser.name} (${currentUser.email})`
      });

      setIsProcessing(false);
      setLastPayment(paymentRecord);
      setActiveReceiptForModal(paymentRecord);
      setShowReceiptModal(true);
      setSelectedInvoiceToPay(null);
      setAmountInput('150000');
    }, 600);
  };

  const handleCopyAccount = (accNum: string) => {
    navigator.clipboard.writeText(accNum);
    setCopiedBankInfo(accNum);
    setTimeout(() => setCopiedBankInfo(null), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#1b231d] text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-[#2d3a30]">
        <div className="relative z-10 space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2c5530]/80 border border-[#3e7544] text-[#b7e3bd] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5 text-[#b7e3bd]" />
            <span>Secure Hotel Settlement • Default {currency}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f8f5f0]">
            Payments, Bank Transfer & Slips
          </h1>
          <p className="text-xs sm:text-sm text-[#a19b8f] leading-relaxed">
            Settle room reservations, meals, and spa charges securely via Nigerian Bank Direct Transfer, Paystack, POS, or International Cards.
          </p>
        </div>

        {/* Sub-tab pills */}
        <div className="relative z-10 flex flex-wrap items-center gap-1.5 bg-black/40 p-1.5 rounded-2xl border border-white/10 text-xs">
          <button
            onClick={() => setActiveSubTab('gateways')}
            className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
              activeSubTab === 'gateways' ? 'bg-[#2c5530] text-white shadow-xs' : 'text-[#a19b8f] hover:text-white'
            }`}
          >
            Make Payment
          </button>
          <button
            onClick={() => setActiveSubTab('bank_accounts')}
            className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
              activeSubTab === 'bank_accounts' ? 'bg-[#2c5530] text-white shadow-xs' : 'text-[#a19b8f] hover:text-white'
            }`}
          >
            Hotel Bank Accounts ({activeHotelAccounts.length})
          </button>
          <button
            onClick={() => setActiveSubTab('history')}
            className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
              activeSubTab === 'history' ? 'bg-[#2c5530] text-white shadow-xs' : 'text-[#a19b8f] hover:text-white'
            }`}
          >
            Payment Slips & History
          </button>
        </div>
      </div>

      {/* 1. MAKE PAYMENT TAB */}
      {activeSubTab === 'gateways' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Payment Method Selector */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-3">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-[#8a8a8a]">Select Payment Channel</h3>

            <div className="space-y-2">
              {paymentMethodsList.map(method => {
                const Icon = method.icon;
                const isSelected = selectedMethod === method.id;
                return (
                  <button
                    key={method.id}
                    onClick={() => setSelectedMethod(method.id)}
                    className={`w-full p-3.5 rounded-2xl border text-left transition cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-[#2c5530]/10 border-[#2c5530] text-[#2c332d] dark:text-[#f8f5f0]'
                        : 'bg-[#f9f7f4] dark:bg-[#273229] border-[#ede8e0] dark:border-[#334235] text-[#8a8a8a] hover:border-[#2c5530]/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-xl ${isSelected ? 'bg-[#2c5530] text-white' : 'bg-[#ede8e0] dark:bg-[#181f19] text-[#5a6a5d]'}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs text-[#2c332d] dark:text-[#ede8e0]">{method.name}</h4>
                        <p className="text-[10px] text-[#8a8a8a]">{method.desc}</p>
                      </div>
                    </div>
                    {method.badge && (
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-[#ede8e0] dark:bg-[#181f19] text-[#2c5530] dark:text-[#b7e3bd]">
                        {method.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payment Details Form */}
          <div className="lg:col-span-2 p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-4">
            <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
              Confirm Payment ({currency})
            </h3>

            <form onSubmit={handleProcessPayment} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">
                    Amount ({currency})
                  </label>
                  <input
                    type="number"
                    required
                    min={100}
                    value={amountInput}
                    onChange={e => setAmountInput(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] text-sm font-extrabold text-[#2c5530] dark:text-[#b7e3bd]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">
                    Payment Reference / Purpose
                  </label>
                  <input
                    type="text"
                    required
                    value={noteInput}
                    onChange={e => setNoteInput(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
              </div>

              {/* Show Hotel Bank Details when Bank Transfer is selected */}
              {selectedMethod === 'Bank Transfer' && (
                <div className="p-4 rounded-2xl bg-[#f0f6f1] dark:bg-[#1a281c] border border-[#2c5530]/40 space-y-2">
                  <span className="text-[11px] font-extrabold text-[#2c5530] dark:text-[#b7e3bd] block">
                    🏨 Verified Nigerian Settlement Accounts:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {activeHotelAccounts.slice(0, 2).map(acc => (
                      <div key={acc.id} className="p-2.5 rounded-xl bg-white dark:bg-[#212922] border border-[#2c5530]/20 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-[#2c332d] dark:text-[#ede8e0] block">{acc.bankName}</span>
                          <span className="font-mono text-[11px] text-[#2c5530] dark:text-[#b7e3bd]">{acc.accountNumber}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyAccount(acc.accountNumber)}
                          className="p-1.5 rounded-lg bg-[#ede8e0] dark:bg-[#181f19] text-xs cursor-pointer"
                        >
                          {copiedBankInfo === acc.accountNumber ? <Check className="w-3.5 h-3.5 text-[#2c5530]" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-3.5 rounded-2xl bg-[#2c5530] hover:bg-[#234326] text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer transition"
              >
                {isProcessing ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-[#b7e3bd]" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>
                  {isProcessing ? 'Processing Transaction...' : `Authorize & Settle ${formatCurrency(parseFloat(amountInput) || 0)}`}
                </span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. HOTEL BANK ACCOUNTS TAB */}
      {activeSubTab === 'bank_accounts' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-4">
          <div>
            <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
              Official Hotel Corporate Settlement Accounts
            </h3>
            <p className="text-xs text-[#8a8a8a]">
              Transfer funds directly from any Nigerian banking app or USSD (*737#, *966#, etc.). Automatic NIP reconciliation.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {activeHotelAccounts.map(acc => (
              <div key={acc.id} className="p-5 rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] border border-[#ede8e0] dark:border-[#334235] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0]">{acc.bankName}</span>
                  <span className="px-2 py-0.5 rounded-md bg-[#2c5530]/15 text-[#2c5530] dark:text-[#b7e3bd] text-[9px] font-bold">
                    Active
                  </span>
                </div>
                <div className="space-y-0.5 text-xs">
                  <p className="text-[#8a8a8a] text-[10px] uppercase">Account Number</p>
                  <p className="font-mono font-black text-base text-[#2c332d] dark:text-[#ede8e0]">{acc.accountNumber}</p>
                  <p className="text-[#8a8a8a] text-[11px] truncate">Name: <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">{acc.accountName}</span></p>
                  <p className="text-[#8a8a8a] text-[10px]">Branch: {acc.branch}</p>
                </div>
                <button
                  onClick={() => handleCopyAccount(acc.accountNumber)}
                  className="w-full py-1.5 rounded-xl bg-white dark:bg-[#181f19] border border-[#ede8e0] dark:border-[#354337] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  {copiedBankInfo === acc.accountNumber ? <Check className="w-3.5 h-3.5 text-[#2c5530]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedBankInfo === acc.accountNumber ? 'Copied' : 'Copy Number'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. PAYMENT SLIPS & HISTORY TAB */}
      {activeSubTab === 'history' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
                Payment Receipts & Slips History
              </h3>
              <p className="text-xs text-[#8a8a8a]">View and print official payment receipts</p>
            </div>
            <button
              onClick={() => triggerExport('Guest Receipts', 'PDF', payments)}
              className="px-3.5 py-2 rounded-xl bg-[#2c5530] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5" /> Export Receipts
            </button>
          </div>

          <div className="space-y-3">
            {payments.map(p => (
              <div 
                key={p.id}
                className="p-4 rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] border border-[#ede8e0] dark:border-[#334235] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#2c332d] dark:text-[#f8f5f0]">{p.id}</span>
                    <span className="px-2 py-0.5 rounded-md bg-[#2c5530]/15 text-[#2c5530] dark:text-[#b7e3bd] text-[10px] font-bold uppercase">
                      {p.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8a8a8a] mt-0.5">{p.description} • {p.date}</p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-black text-sm text-[#2c5530] dark:text-[#b7e3bd]">
                    {formatCurrency(p.amount)}
                  </span>
                  <button
                    onClick={() => {
                      setActiveReceiptForModal(p);
                      setShowReceiptModal(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#181f19] border border-[#ede8e0] dark:border-[#354337] font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#2c5530]" /> View Receipt Slip
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transaction Receipt Modal */}
      {showReceiptModal && activeReceiptForModal && (
        <TransactionReceiptModal
          payment={activeReceiptForModal}
          onClose={() => setShowReceiptModal(false)}
        />
      )}
    </div>
  );
};
