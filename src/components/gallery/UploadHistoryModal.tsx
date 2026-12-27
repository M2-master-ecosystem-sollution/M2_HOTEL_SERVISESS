import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, History, Clock, User, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface UploadHistoryModalProps {
  onClose: () => void;
}

export const UploadHistoryModal: React.FC<UploadHistoryModalProps> = ({ onClose }) => {
  const { uploadHistory, approveRoomUpload } = useApp();

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-2xl overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div 
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.94 }}
          className="relative w-full max-w-3xl bg-[#0e041a] border border-purple-500/30 rounded-3xl p-5 sm:p-8 shadow-2xl text-white my-auto max-h-[90vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-purple-500/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/30">
                <History className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-extrabold text-base sm:text-lg text-white">Upload History & Approvals</h3>
                <p className="text-xs text-purple-200/70">Audit log of room image uploads & status</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              title="Exit Upload History"
              aria-label="Exit Upload History"
            >
              <X className="w-4 h-4" />
              <span>Exit</span>
            </button>
          </div>

          {/* Table Body */}
          <div className="flex-1 overflow-y-auto custom-scrollbar my-4 space-y-3">
            {uploadHistory.length === 0 ? (
              <div className="p-8 text-center text-white/50 text-xs">
                No image upload history logs found.
              </div>
            ) : (
              uploadHistory.map((item) => (
                <div 
                  key={item.id}
                  className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{item.roomCategory}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-semibold border border-purple-500/30">
                        {item.imageCount} Photos
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-white/60">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3 text-purple-400" />
                        {item.uploadedBy} ({item.role})
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-purple-400" />
                        {item.timestamp}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${
                      item.status === 'Approved'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    }`}>
                      {item.status}
                    </span>

                    {item.status !== 'Approved' && (
                      <button
                        onClick={() => approveRoomUpload(item.id)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 shadow-lg shadow-emerald-900/40 cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Approve
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Bottom Exit Button */}
          <div className="pt-3 border-t border-purple-500/20 flex justify-end">
            <button
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Exit History</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
