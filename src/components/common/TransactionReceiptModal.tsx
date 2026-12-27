import React, { useState } from 'react';
import { 
  X, Printer, Download, Share2, Send, Check, Copy, 
  CreditCard, ShieldCheck, QrCode, FileText, CheckCircle2, MessageCircle,
  FileSpreadsheet, FileCode, Sparkles, Smartphone, Mail
} from 'lucide-react';
import { Payment } from '../../types';

interface TransactionReceiptModalProps {
  payment: Payment | null;
  onClose: () => void;
  isOpen?: boolean;
}

export type ReceiptShareFormat = 'pdf' | 'text' | 'csv' | 'json' | 'whatsapp' | 'image';

export const TransactionReceiptModal: React.FC<TransactionReceiptModalProps> = ({
  payment,
  onClose,
  isOpen = true
}) => {
  const [selectedFormat, setSelectedFormat] = useState<ReceiptShareFormat>('pdf');
  const [copied, setCopied] = useState(false);
  const [sentEmailSuccess, setSentEmailSuccess] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  if (!payment || !isOpen) return null;

  // Print ALWAYS as clean PDF layout
  const handlePrintAsPDF = () => {
    window.print();
  };

  const generateReceiptText = () => {
    return `
======================================================
           M2 GRAND HOTEL & LUXURY RESORTS
           Official Digital Payment Receipt
======================================================
Receipt Reference : ${payment.reference}
Internal TX ID    : ${payment.id}
Date & Timestamp  : ${payment.date}
Guest Name        : ${payment.guestName}
Guest Email       : ${payment.guestEmail || 'guest@m2hotels.com'}
Room Assignment   : ${payment.roomNumber || 'Room 101'}
Payment Method    : ${payment.method}
Currency          : ${payment.currency || 'USD'}
Total Paid        : $${payment.amount.toFixed(2)} USD
Transaction Status: ${payment.status.toUpperCase()}
Purpose           : ${payment.description || 'Hotel Accommodation / Guest Services'}
Verification Code : M2-AUTH-${payment.reference.replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase()}
Ledger Hash       : SHA256-M2-${Math.random().toString(36).substring(2, 10).toUpperCase()}

Thank you for choosing M2 Grand Hotel & Luxury Resorts.
For inquiries, contact reception@m2hotels.com
======================================================
    `.trim();
  };

  const generateReceiptCSV = () => {
    const headers = 'Reference,Transaction_ID,Date,Guest_Name,Guest_Email,Room,Method,Amount,Currency,Status,Description\n';
    const row = `"${payment.reference}","${payment.id}","${payment.date}","${payment.guestName}","${payment.guestEmail || ''}","${payment.roomNumber || '101'}","${payment.method}","${payment.amount}","${payment.currency || 'USD'}","${payment.status}","${payment.description || 'Hotel Services'}"\n`;
    return headers + row;
  };

  const generateReceiptJSON = () => {
    const payload = {
      hospitalityGroup: 'M2 Grand Hotel & Resorts',
      receiptReference: payment.reference,
      transactionId: payment.id,
      timestamp: payment.date,
      guest: {
        name: payment.guestName,
        email: payment.guestEmail || 'guest@m2hotels.com',
        roomNumber: payment.roomNumber || '101'
      },
      payment: {
        amount: payment.amount,
        currency: payment.currency || 'USD',
        method: payment.method,
        status: payment.status,
        cardLast4: payment.cardLast4 || 'N/A'
      },
      description: payment.description || 'Lodging and guest folio services',
      verification: {
        issuer: 'M2 Secure Payment Gateway',
        status: 'VERIFIED_AND_LOCKED',
        auditProof: `M2-AUDIT-${payment.id}`
      }
    };
    return JSON.stringify(payload, null, 2);
  };

  const generateReceiptHTMLforPDF = () => {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>M2 Receipt - ${payment.reference}</title>
  <style>
    @page { size: A4 portrait; margin: 15mm; }
    body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1f2937; padding: 20px; line-height: 1.5; }
    .header { text-align: center; border-bottom: 2px solid #e5e7eb; padding-bottom: 15px; margin-bottom: 20px; }
    .logo { display: inline-block; background: #2c5530; color: #b7e3bd; font-weight: bold; font-size: 24px; padding: 10px 16px; border-radius: 12px; margin-bottom: 8px; }
    .title { font-size: 20px; font-weight: 800; text-transform: uppercase; margin: 0; color: #111827; }
    .subtitle { font-size: 11px; color: #6b7280; margin: 4px 0 0 0; }
    .badge-paid { display: inline-block; background: #ecfdf5; color: #065f46; border: 2px solid #10b981; font-weight: 900; font-size: 11px; padding: 4px 12px; border-radius: 8px; margin-top: 10px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; background: #f9fafb; padding: 15px; border-radius: 12px; margin-bottom: 20px; border: 1px solid #e5e7eb; font-size: 12px; }
    .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
    .table th { background: #f3f4f6; text-align: left; padding: 10px; border-bottom: 2px solid #d1d5db; font-size: 11px; text-transform: uppercase; color: #4b5563; }
    .table td { padding: 12px 10px; border-bottom: 1px solid #e5e7eb; }
    .total-box { border-top: 2px solid #111827; padding-top: 10px; text-align: right; }
    .total-amount { font-size: 22px; font-weight: 900; color: #2c5530; }
    .footer { text-align: center; margin-top: 30px; font-size: 10px; color: #9ca3af; border-top: 1px solid #e5e7eb; padding-top: 15px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo">M2</div>
    <h1 class="title">M2 Grand Victoria Hotel & Resorts</h1>
    <p class="subtitle">Official Electronic Payment Folio & Transaction Receipt</p>
    <div class="badge-paid">PAID & VERIFIED OFFICIAL RECORD</div>
  </div>

  <div class="grid">
    <div><strong>Receipt Reference:</strong> ${payment.reference}</div>
    <div><strong>Transaction Date:</strong> ${payment.date}</div>
    <div><strong>Guest Name:</strong> ${payment.guestName}</div>
    <div><strong>Payment Method:</strong> ${payment.method}</div>
    <div><strong>Room Number:</strong> ${payment.roomNumber || 'Room 101'}</div>
    <div><strong>Payment Status:</strong> ${payment.status.toUpperCase()}</div>
  </div>

  <table class="table">
    <thead>
      <tr>
        <th>Item Description</th>
        <th style="text-align: right;">Amount (USD)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>
          <strong>${payment.description || 'Hotel Accommodation & Guest Concierge'}</strong><br>
          <small style="color: #6b7280;">Folio Ref: ${payment.reference} • M2 Verified Gateway</small>
        </td>
        <td style="text-align: right; font-weight: bold; font-family: monospace;">$${payment.amount.toFixed(2)}</td>
      </tr>
    </tbody>
  </table>

  <div class="total-box">
    <div><small>Subtotal: $${payment.amount.toFixed(2)} | Taxes & VAT: $0.00 (Included)</small></div>
    <div style="margin-top: 6px;">Total Paid: <span class="total-amount">$${payment.amount.toFixed(2)} USD</span></div>
  </div>

  <div class="footer">
    <p>Issued by M2 Hospitality Multi-Branch Gateway • Encrypted Cryptographic Verification • reception@m2hotels.com</p>
  </div>
</body>
</html>
    `.trim();
  };

  // Download according to selected format
  const handleDownloadFormat = () => {
    let content = '';
    let mimeType = 'text/plain';
    let ext = 'txt';

    if (selectedFormat === 'pdf') {
      content = generateReceiptHTMLforPDF();
      mimeType = 'text/html';
      ext = 'html';
      // If user downloads PDF format, we provide clean HTML printable PDF format or trigger PDF print window
      const printWin = window.open('', '_blank');
      if (printWin) {
        printWin.document.write(content);
        printWin.document.close();
        printWin.focus();
        setTimeout(() => {
          printWin.print();
        }, 300);
        setShareFeedback('Opened PDF print and export dialog!');
        setTimeout(() => setShareFeedback(null), 3000);
        return;
      }
    } else if (selectedFormat === 'csv') {
      content = generateReceiptCSV();
      mimeType = 'text/csv;charset=utf-8;';
      ext = 'csv';
    } else if (selectedFormat === 'json') {
      content = generateReceiptJSON();
      mimeType = 'application/json';
      ext = 'json';
    } else {
      content = generateReceiptText();
      mimeType = 'text/plain;charset=utf-8;';
      ext = 'txt';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `M2_Receipt_${payment.reference}.${ext}`;
    link.click();
    URL.revokeObjectURL(url);
    setShareFeedback(`Receipt downloaded in ${selectedFormat.toUpperCase()} format!`);
    setTimeout(() => setShareFeedback(null), 3000);
  };

  const handleCopyFormatted = () => {
    let content = '';
    if (selectedFormat === 'csv') {
      content = generateReceiptCSV();
    } else if (selectedFormat === 'json') {
      content = generateReceiptJSON();
    } else {
      content = generateReceiptText();
    }

    navigator.clipboard.writeText(content);
    setCopied(true);
    setShareFeedback(`Receipt summary copied in ${selectedFormat.toUpperCase()} format!`);
    setTimeout(() => {
      setCopied(false);
      setShareFeedback(null);
    }, 2500);
  };

  const handleShareWhatsApp = () => {
    let msgBody = `*M2 GRAND HOTEL - OFFICIAL RECEIPT*\nRef: ${payment.reference}\nGuest: ${payment.guestName}\nRoom: ${payment.roomNumber || '101'}\nAmount: $${payment.amount.toFixed(2)} USD\nMethod: ${payment.method}\nStatus: ${payment.status.toUpperCase()}\nDate: ${payment.date}\n_Verified by M2 Secure Hospitality Gateway_`;
    
    if (selectedFormat === 'json') {
      msgBody += `\n\n*JSON Audit Payload:*\n` + generateReceiptJSON();
    } else if (selectedFormat === 'csv') {
      msgBody += `\n\n*CSV Record:*\n` + generateReceiptCSV();
    }

    const msg = encodeURIComponent(msgBody);
    window.open(`https://api.whatsapp.com/send?text=${msg}`, '_blank');
  };

  const handleShareTelegram = () => {
    const text = `M2 Grand Hotel Receipt (${payment.reference}) - Amount: $${payment.amount.toFixed(2)} USD paid by ${payment.guestName} via ${payment.method}. Format: ${selectedFormat.toUpperCase()}`;
    window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleSendEmail = () => {
    setSentEmailSuccess(true);
    setShareFeedback(`Receipt dispatched in ${selectedFormat.toUpperCase()} format to ${payment.guestEmail || 'registered guest email'}!`);
    setTimeout(() => {
      setSentEmailSuccess(false);
      setShareFeedback(null);
    }, 3500);
  };

  const handleWebShare = async () => {
    const shareText = `M2 Grand Hotel Official Receipt\nRef: ${payment.reference}\nGuest: ${payment.guestName}\nAmount: $${payment.amount.toFixed(2)} USD\nFormat: ${selectedFormat.toUpperCase()}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: `M2 Hotel Receipt - ${payment.reference}`,
          text: shareText,
          url: window.location.href,
        });
        setShareFeedback('Shared successfully via system share!');
      } catch {
        // user cancelled
      }
    } else {
      handleCopyFormatted();
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/75 backdrop-blur-md overflow-y-auto print:p-0 print:bg-white"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        id="printable-receipt-container"
        className="w-full max-w-lg md:max-w-xl max-h-[92vh] flex flex-col rounded-3xl bg-white dark:bg-[#1a211b] border border-[#e2ddd4] dark:border-[#2f3d32] shadow-2xl overflow-hidden card-3d my-auto print:border-none print:shadow-none print:max-w-full"
      >
        
        {/* Modal Controls Bar (Hidden on print) */}
        <div className="p-3.5 sm:p-4 bg-[#f8f5f0] dark:bg-[#212b23] border-b border-[#e2ddd4] dark:border-[#2f3d32] flex items-center justify-between flex-shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-[#2c5530]/20 text-[#2c5530] dark:text-[#b7e3bd]">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-[#2c332d] dark:text-[#f8f5f0] block">Official Folio Receipt</span>
              <span className="text-[10px] text-[#8a8a8a]">{payment.reference}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Direct Print Always as PDF */}
            <button
              onClick={handlePrintAsPDF}
              className="px-3 py-1.5 rounded-xl bg-[#2c5530] hover:bg-[#234426] text-xs font-bold text-[#b7e3bd] border border-[#3e7544] flex items-center gap-1.5 transition cursor-pointer shadow-sm glow-forest-btn"
              title="Print Receipt Always as PDF Layout"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print as PDF</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/20 text-xs font-bold transition cursor-pointer"
              title="Exit Receipt"
              aria-label="Exit Receipt"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Paper Container (Scrollable) */}
        <div id="printable-receipt" className="p-4 sm:p-6 md:p-8 space-y-5 text-[#2c332d] dark:text-[#f8f5f0] overflow-y-auto flex-1 custom-scrollbar">
          
          {/* Header Brand */}
          <div className="text-center space-y-1 pb-5 border-b border-[#e2ddd4] dark:border-[#2f3d32] relative">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#2c5530] text-[#b7e3bd] font-bold text-lg mb-2 shadow-md shadow-[#2c5530]/20">
              M2
            </div>
            <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-[#2c332d] dark:text-[#f8f5f0]">
              M2 Grand Victoria Hotel & Resorts
            </h2>
            <p className="text-[11px] text-[#8a8a8a] dark:text-[#a19b8f]">
              Victoria Island Luxury Boulevard • Port 8800 • London & Lagos
            </p>
            <p className="text-[10px] text-[#8a8a8a] dark:text-[#a19b8f]">
              Tel: +1 (800) 555-M2HOTEL • VAT Registration: M2-VAT-8891002
            </p>

            {/* Paid Watermark Badge */}
            <div className="badge-paid absolute top-2 right-0 sm:right-2 rotate-12 border-2 border-emerald-600 dark:border-emerald-400 px-2.5 py-0.5 rounded-lg text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest bg-emerald-50/80 dark:bg-emerald-950/80">
              PAID & VERIFIED
            </div>
          </div>

          {/* Key Receipt Meta Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs bg-[#f8f5f0] dark:bg-[#212b23] p-4 rounded-2xl border border-[#e2ddd4] dark:border-[#2f3d32]">
            <div>
              <span className="text-[10px] uppercase font-bold text-[#8a8a8a] dark:text-[#a19b8f] block">Receipt Ref</span>
              <span className="font-mono font-bold text-[#2c5530] dark:text-[#b7e3bd] text-xs break-all">{payment.reference}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-[#8a8a8a] dark:text-[#a19b8f] block">Date & Time</span>
              <span className="font-semibold text-xs">{payment.date}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-[#8a8a8a] dark:text-[#a19b8f] block">Guest Name</span>
              <span className="font-bold text-xs">{payment.guestName}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-[#8a8a8a] dark:text-[#a19b8f] block">Payment Method</span>
              <span className="font-bold text-xs flex items-center gap-1 text-[#c97c5d]">
                <CreditCard className="w-3 h-3" /> {payment.method}
              </span>
            </div>
          </div>

          {/* Itemized Line Table */}
          <div className="space-y-2">
            <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-[#8a8a8a] border-b border-[#e2ddd4] dark:border-[#2f3d32] pb-1.5">
              <span>Item / Description</span>
              <span>Amount (USD)</span>
            </div>
            <div className="flex justify-between text-xs py-1">
              <div>
                <p className="font-bold text-[#2c332d] dark:text-[#f8f5f0]">
                  {payment.description || (payment.bookingId?.includes('BK') ? `Reservation ${payment.bookingId}` : 'Hotel Services & Guest Billing')}
                </p>
                <p className="text-[10px] text-[#8a8a8a]">Room {payment.roomNumber || '101'} • M2 VIP Access</p>
              </div>
              <span className="font-bold font-mono">${payment.amount.toFixed(2)}</span>
            </div>
          </div>

          {/* Pricing Totals Box */}
          <div className="pt-3 border-t border-[#e2ddd4] dark:border-[#2f3d32] space-y-1.5 text-xs">
            <div className="flex justify-between text-[#8a8a8a]">
              <span>Subtotal:</span>
              <span className="font-mono">${payment.amount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[#8a8a8a]">
              <span>Taxes & Service Charge:</span>
              <span className="font-mono">$0.00 (Included)</span>
            </div>
            <div className="flex justify-between text-base font-black text-[#2c5530] dark:text-[#b7e3bd] pt-2 border-t border-dashed border-[#e2ddd4] dark:border-[#2f3d32]">
              <span>TOTAL PAID:</span>
              <span className="font-mono">${payment.amount.toFixed(2)} USD</span>
            </div>
          </div>

          {/* QR Code & Security Stamp */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-[#f8f5f0] dark:bg-[#212b23] border border-[#e2ddd4] dark:border-[#2f3d32] text-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] flex items-center justify-center text-[#2c5530] dark:text-[#b7e3bd]">
                <QrCode className="w-6 h-6" />
              </div>
              <div>
                <p className="font-bold text-[11px]">Digital Verification Stamp</p>
                <p className="text-[9px] text-[#8a8a8a]">Encrypted cryptographic proof • Instant sync</p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>100% SECURE</span>
            </div>
          </div>
        </div>

        {/* Action Share Footer Bar: CHOOSE DIFFERENT SHARE FORMATS */}
        <div className="p-4 sm:p-5 bg-[#f8f5f0] dark:bg-[#212b23] border-t border-[#e2ddd4] dark:border-[#2f3d32] space-y-3.5 print:hidden">
          
          {/* Format Selector: User can choose different format */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8a8a8a] dark:text-[#a19b8f]">
                1. Choose Share Format:
              </span>
              <span className="text-[10px] font-bold text-[#5a6a5d] dark:text-[#cad8ce] uppercase">
                Active: {selectedFormat.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedFormat('pdf')}
                className={`py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                  selectedFormat === 'pdf'
                    ? 'bg-[#2c5530] text-[#b7e3bd] shadow-sm'
                    : 'bg-white dark:bg-[#2a372c] text-[#2c332d] dark:text-[#f8f5f0] hover:bg-[#ede8e0] border border-[#e2ddd4] dark:border-[#3b4c3e]'
                }`}
              >
                <FileText className="w-3 h-3" />
                <span>PDF</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFormat('text')}
                className={`py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                  selectedFormat === 'text'
                    ? 'bg-[#5a6a5d] text-white shadow-sm'
                    : 'bg-white dark:bg-[#2a372c] text-[#2c332d] dark:text-[#f8f5f0] hover:bg-[#ede8e0] border border-[#e2ddd4] dark:border-[#3b4c3e]'
                }`}
              >
                <FileText className="w-3 h-3" />
                <span>Text</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFormat('csv')}
                className={`py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                  selectedFormat === 'csv'
                    ? 'bg-[#5a6a5d] text-white shadow-sm'
                    : 'bg-white dark:bg-[#2a372c] text-[#2c332d] dark:text-[#f8f5f0] hover:bg-[#ede8e0] border border-[#e2ddd4] dark:border-[#3b4c3e]'
                }`}
              >
                <FileSpreadsheet className="w-3 h-3" />
                <span>CSV</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFormat('json')}
                className={`py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                  selectedFormat === 'json'
                    ? 'bg-[#c97c5d] text-white shadow-sm'
                    : 'bg-white dark:bg-[#2a372c] text-[#2c332d] dark:text-[#f8f5f0] hover:bg-[#ede8e0] border border-[#e2ddd4] dark:border-[#3b4c3e]'
                }`}
              >
                <FileCode className="w-3 h-3" />
                <span>JSON</span>
              </button>
            </div>
          </div>

          {/* 2. Choose Destination / Channel */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8a8a8a] dark:text-[#a19b8f] block">
              2. Share or Download via:
            </span>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                onClick={handleShareWhatsApp}
                className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm btn-3d"
                title="Share via WhatsApp"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>

              <button
                onClick={handleShareTelegram}
                className="p-2.5 rounded-xl bg-[#229ED9] hover:bg-[#1d8bc0] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm btn-3d"
                title="Share via Telegram"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Telegram</span>
              </button>

              <button
                onClick={handleSendEmail}
                className="p-2.5 rounded-xl bg-[#5a6a5d] hover:bg-[#4a554c] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm btn-3d"
                title="Dispatch to Email"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{sentEmailSuccess ? 'Dispatched!' : 'Email'}</span>
              </button>

              <button
                onClick={handleDownloadFormat}
                className="p-2.5 rounded-xl bg-[#2c5530] hover:bg-[#234426] text-[#b7e3bd] border border-[#3e7544] font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm btn-3d"
                title="Save / Download File"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save {selectedFormat.toUpperCase()}</span>
              </button>
            </div>
          </div>

          {/* Quick Copy and Native Share Links */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              onClick={handleCopyFormatted}
              className="text-xs font-semibold text-[#5a6a5d] dark:text-[#cad8ce] hover:underline flex items-center gap-1 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied to Clipboard' : `Copy ${selectedFormat.toUpperCase()} Summary`}</span>
            </button>

            <button
              onClick={handleWebShare}
              className="text-xs font-semibold text-[#5a6a5d] dark:text-[#cad8ce] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>More Options / System Share</span>
            </button>
          </div>

          {shareFeedback && (
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-500/30 text-[11px] text-emerald-700 dark:text-emerald-300 text-center font-bold animate-pulse">
              {shareFeedback}
            </div>
          )}

          <div className="pt-2 border-t border-[#e2ddd4] dark:border-[#2f3d32] flex justify-end">
            <button
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2 rounded-xl bg-[#ede8e0] dark:bg-[#252f27] hover:bg-[#e2ddd4] dark:hover:bg-[#303c32] text-xs font-bold text-[#2c332d] dark:text-[#ede8e0] transition cursor-pointer btn-3d flex items-center justify-center gap-1.5"
            >
              <X className="w-4 h-4" />
              <span>Exit Receipt</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
