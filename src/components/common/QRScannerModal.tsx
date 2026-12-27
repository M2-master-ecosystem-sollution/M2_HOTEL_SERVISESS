import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, QrCode, Camera, CheckCircle2, ScanLine, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const QRScannerModal: React.FC = () => {
  const { showQRScanner, setShowQRScanner, bookings, updateBookingStatus } = useApp();
  const [, setScanResult] = useState<string | null>(null);
  const [scannedBooking, setScannedBooking] = useState<any | null>(null);

  if (!showQRScanner) return null;

  const handleSimulateScan = () => {
    // Pick the first checked_in or confirmed booking for demo
    const targetBooking = bookings[0];
    if (targetBooking) {
      setScanResult(targetBooking.qrCode);
      setScannedBooking(targetBooking);
    }
  };

  const handleProcessCheckIn = () => {
    if (scannedBooking) {
      updateBookingStatus(scannedBooking.id, 'checked_in');
      setTimeout(() => {
        setScanResult(null);
        setScannedBooking(null);
        setShowQRScanner(false);
      }, 1200);
    }
  };

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setScanResult(null);
            setScannedBooking(null);
            setShowQRScanner(false);
          }
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-md max-h-[90vh] overflow-y-auto custom-scrollbar rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl relative text-slate-900 dark:text-white my-auto"
        >
          <button
            onClick={() => {
              setScanResult(null);
              setScannedBooking(null);
              setShowQRScanner(false);
            }}
            className="absolute top-4 right-4 px-2.5 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/20 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
            title="Exit Scanner"
            aria-label="Exit Scanner"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit</span>
          </button>

          <div className="flex items-center gap-3 mb-4 pr-16">
            <div className="p-3 rounded-2xl bg-[#e9e4db] dark:bg-[#2e3b31] text-[#5a6a5d] dark:text-[#cad8ce]">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#2c332d] dark:text-[#f8f5f0]">QR Express Scanner</h3>
              <p className="text-xs text-[#8a8a8a]">Scan Guest Mobile Booking Pass</p>
            </div>
          </div>

          {!scannedBooking ? (
            <div className="space-y-4">
              <div className="relative w-full h-56 sm:h-64 rounded-2xl bg-[#1b231d] overflow-hidden flex flex-col items-center justify-center border-2 border-[#5a6a5d]/50">
                <ScanLine className="w-full h-full text-[#5a6a5d]/30 animate-pulse absolute inset-0 p-8" />
                <Camera className="w-10 h-10 text-white/60 mb-2 animate-bounce" />
                <p className="text-xs font-semibold text-white/90">Position QR Code inside viewport</p>
                <p className="text-[10px] text-[#a8d5af] mt-1">Live Camera Feed Ready</p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleSimulateScan}
                  className="flex-1 py-3 rounded-xl bg-[#5a6a5d] hover:bg-[#4a554c] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Simulate Scan</span>
                </button>
                <button
                  onClick={() => {
                    setScanResult(null);
                    setScannedBooking(null);
                    setShowQRScanner(false);
                  }}
                  className="px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition cursor-pointer"
                >
                  Exit
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#d6e2d8] dark:bg-[#1e3822] border border-[#b8cebc] dark:border-[#2d5233] space-y-2">
                <div className="flex items-center gap-2 text-[#2c5530] dark:text-[#b7e3bd] font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Valid Reservation Scanned!</span>
                </div>
                <div className="text-xs space-y-1 text-[#2c332d] dark:text-[#ede8e0]">
                  <p><strong className="text-[#2c332d] dark:text-[#f8f5f0]">Guest:</strong> {scannedBooking.guestName}</p>
                  <p><strong className="text-[#2c332d] dark:text-[#f8f5f0]">Room:</strong> Room {scannedBooking.roomNumber} ({scannedBooking.roomType})</p>
                  <p><strong className="text-[#2c332d] dark:text-[#f8f5f0]">Dates:</strong> {scannedBooking.checkIn} to {scannedBooking.checkOut}</p>
                  <p><strong className="text-[#2c332d] dark:text-[#f8f5f0]">Payment:</strong> <span className="uppercase text-[#2c5530] dark:text-[#b7e3bd] font-bold">{scannedBooking.paymentStatus}</span></p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleProcessCheckIn}
                  className="flex-1 py-3.5 rounded-xl bg-[#2c5530] hover:bg-[#234426] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Process Instant Express Check-In</span>
                </button>
                <button
                  onClick={() => {
                    setScanResult(null);
                    setScannedBooking(null);
                    setShowQRScanner(false);
                  }}
                  className="px-4 py-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition cursor-pointer"
                >
                  Exit
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
