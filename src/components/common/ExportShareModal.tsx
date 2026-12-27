import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, FileText, FileSpreadsheet, FileCode, Printer, 
  Bluetooth, Mail, MessageCircle, Send, HardDrive, Check, Download, Radio 
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ExportShareModal: React.FC = () => {
  const { showExportModal, setShowExportModal, exportData } = useApp();
  const [selectedFormat, setSelectedFormat] = useState<'pdf' | 'excel' | 'csv'>('pdf');
  const [shareSuccessMessage, setShareSuccessMessage] = useState<string | null>(null);

  if (!showExportModal || !exportData) return null;

  const handleAction = (actionName: string) => {
    setShareSuccessMessage(`Document exported as ${selectedFormat.toUpperCase()} and shared via ${actionName}!`);
    setTimeout(() => {
      setShareSuccessMessage(null);
      setShowExportModal(false);
    }, 2000);
  };

  const handleDirectDownload = () => {
    const filename = `${exportData.title.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}.${selectedFormat}`;
    const blob = new Blob([JSON.stringify(exportData.payload, null, 2)], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setShareSuccessMessage(`Saved file as ${filename} to local storage.`);
    setTimeout(() => {
      setShareSuccessMessage(null);
      setShowExportModal(false);
    }, 2000);
  };

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) setShowExportModal(false);
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-lg max-h-[90vh] overflow-y-auto custom-scrollbar rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl relative text-slate-900 dark:text-white my-auto"
        >
          <button
            onClick={() => setShowExportModal(false)}
            className="absolute top-4 right-4 px-2.5 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/20 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
            title="Exit Export Center"
            aria-label="Exit Export Center"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit</span>
          </button>

          <div className="flex items-center gap-3 mb-4 pr-16">
            <div className="p-3 rounded-2xl bg-[#e9e4db] dark:bg-[#2e3b31] text-[#5a6a5d] dark:text-[#cad8ce]">
              <Download className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#2c332d] dark:text-[#f8f5f0]">Export Center</h3>
              <p className="text-xs text-[#8a8a8a]">{exportData.title}</p>
            </div>
          </div>

          {shareSuccessMessage ? (
            <div className="p-6 text-center my-6 rounded-2xl bg-[#d6e2d8] dark:bg-[#1e3822] border border-[#b8cebc] dark:border-[#2d5233] text-[#2c5530] dark:text-[#b7e3bd] space-y-2">
              <Check className="w-10 h-10 mx-auto" />
              <p className="font-bold text-sm">{shareSuccessMessage}</p>
            </div>
          ) : (
            <>
              {/* Export Format Select */}
              <div className="mb-6">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#a19b8f] mb-2">Select Export Format</label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => setSelectedFormat('pdf')}
                    className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition cursor-pointer ${
                      selectedFormat === 'pdf'
                        ? 'border-[#5a6a5d] bg-[#f8f5f0] dark:bg-[#283229] text-[#2c332d] dark:text-[#f8f5f0] font-bold shadow-sm'
                        : 'border-[#e2ddd4] dark:border-[#354337] hover:bg-[#ede8e0] dark:hover:bg-[#252f27] text-[#3d3d3d] dark:text-[#a19b8f]'
                    }`}
                  >
                    <FileText className="w-5 h-5 text-[#5a6a5d]" />
                    <span className="text-xs">PDF Document</span>
                  </button>

                  <button
                    onClick={() => setSelectedFormat('excel')}
                    className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition cursor-pointer ${
                      selectedFormat === 'excel'
                        ? 'border-[#2c5530] bg-[#d6e2d8] dark:bg-[#1e3822] text-[#2c5530] dark:text-[#b7e3bd] font-bold shadow-sm'
                        : 'border-[#e2ddd4] dark:border-[#354337] hover:bg-[#ede8e0] dark:hover:bg-[#252f27] text-[#3d3d3d] dark:text-[#a19b8f]'
                    }`}
                  >
                    <FileSpreadsheet className="w-5 h-5 text-[#2c5530]" />
                    <span className="text-xs">Excel Sheet</span>
                  </button>

                  <button
                    onClick={() => setSelectedFormat('csv')}
                    className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition cursor-pointer ${
                      selectedFormat === 'csv'
                        ? 'border-[#c97c5d] bg-[#fdf2ed] dark:bg-[#432b21] text-[#c97c5d] dark:text-[#f2ae94] font-bold shadow-sm'
                        : 'border-[#e2ddd4] dark:border-[#354337] hover:bg-[#ede8e0] dark:hover:bg-[#252f27] text-[#3d3d3d] dark:text-[#a19b8f]'
                    }`}
                  >
                    <FileCode className="w-5 h-5 text-[#c97c5d]" />
                    <span className="text-xs">CSV Data</span>
                  </button>
                </div>
              </div>

              {/* Pre-Saving Share Options Grid */}
              <div className="mb-6">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#a19b8f] mb-2">Before Saving, Share Via</label>
                <div className="grid grid-cols-4 gap-2.5">
                  <button
                    onClick={() => handleAction('Bluetooth')}
                    className="p-3 rounded-2xl bg-[#f8f5f0] dark:bg-[#283229] hover:bg-[#ede8e0] dark:hover:bg-[#303c32] border border-[#e2ddd4] dark:border-[#354337] flex flex-col items-center gap-1 text-[11px] font-semibold text-[#3d3d3d] dark:text-[#ede8e0] transition cursor-pointer"
                  >
                    <Bluetooth className="w-4 h-4 text-[#5a6a5d]" />
                    <span>Bluetooth</span>
                  </button>

                  <button
                    onClick={() => handleAction('Nearby Share')}
                    className="p-3 rounded-2xl bg-[#f8f5f0] dark:bg-[#283229] hover:bg-[#ede8e0] dark:hover:bg-[#303c32] border border-[#e2ddd4] dark:border-[#354337] flex flex-col items-center gap-1 text-[11px] font-semibold text-[#3d3d3d] dark:text-[#ede8e0] transition cursor-pointer"
                  >
                    <Radio className="w-4 h-4 text-[#2c5530]" />
                    <span>Nearby</span>
                  </button>

                  <button
                    onClick={() => handleAction('Email')}
                    className="p-3 rounded-2xl bg-[#f8f5f0] dark:bg-[#283229] hover:bg-[#ede8e0] dark:hover:bg-[#303c32] border border-[#e2ddd4] dark:border-[#354337] flex flex-col items-center gap-1 text-[11px] font-semibold text-[#3d3d3d] dark:text-[#ede8e0] transition cursor-pointer"
                  >
                    <Mail className="w-4 h-4 text-[#b35939]" />
                    <span>Email</span>
                  </button>

                  <button
                    onClick={() => handleAction('WhatsApp')}
                    className="p-3 rounded-2xl bg-[#f8f5f0] dark:bg-[#283229] hover:bg-[#ede8e0] dark:hover:bg-[#303c32] border border-[#e2ddd4] dark:border-[#354337] flex flex-col items-center gap-1 text-[11px] font-semibold text-[#3d3d3d] dark:text-[#ede8e0] transition cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 text-[#2c5530]" />
                    <span>WhatsApp</span>
                  </button>

                  <button
                    onClick={() => handleAction('Telegram')}
                    className="p-3 rounded-2xl bg-[#f8f5f0] dark:bg-[#283229] hover:bg-[#ede8e0] dark:hover:bg-[#303c32] border border-[#e2ddd4] dark:border-[#354337] flex flex-col items-center gap-1 text-[11px] font-semibold text-[#3d3d3d] dark:text-[#ede8e0] transition cursor-pointer"
                  >
                    <Send className="w-4 h-4 text-[#5a6a5d]" />
                    <span>Telegram</span>
                  </button>

                  <button
                    onClick={() => handleAction('Google Drive')}
                    className="p-3 rounded-2xl bg-[#f8f5f0] dark:bg-[#283229] hover:bg-[#ede8e0] dark:hover:bg-[#303c32] border border-[#e2ddd4] dark:border-[#354337] flex flex-col items-center gap-1 text-[11px] font-semibold text-[#3d3d3d] dark:text-[#ede8e0] transition cursor-pointer"
                  >
                    <HardDrive className="w-4 h-4 text-[#c97c5d]" />
                    <span>Drive</span>
                  </button>

                  <button
                    onClick={() => handleAction('AirPrint Printer')}
                    className="p-3 rounded-2xl bg-[#f8f5f0] dark:bg-[#283229] hover:bg-[#ede8e0] dark:hover:bg-[#303c32] border border-[#e2ddd4] dark:border-[#354337] flex flex-col items-center gap-1 text-[11px] font-semibold text-[#3d3d3d] dark:text-[#ede8e0] transition cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-[#8a8a8a]" />
                    <span>Print</span>
                  </button>

                  <button
                    onClick={handleDirectDownload}
                    className="p-3 rounded-2xl bg-[#5a6a5d] text-white hover:bg-[#4a554c] flex flex-col items-center gap-1 text-[11px] font-semibold transition cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Save Device</span>
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-[#e2ddd4] dark:border-[#354337] flex justify-end">
                <button
                  onClick={() => setShowExportModal(false)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#ede8e0] dark:bg-[#252f27] hover:bg-[#e2ddd4] dark:hover:bg-[#303c32] text-xs font-bold text-[#3d3d3d] dark:text-[#ede8e0] transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Exit Export</span>
                </button>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
