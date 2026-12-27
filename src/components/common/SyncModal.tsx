import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, Wifi, Database, Server, RefreshCw, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const SyncModal: React.FC = () => {
  const { showSyncModal, setShowSyncModal, lastSyncTime, triggerSync, isSyncing } = useApp();

  if (!showSyncModal) return null;

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) setShowSyncModal(false);
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-md max-h-[90vh] overflow-y-auto custom-scrollbar rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl relative text-slate-900 dark:text-white my-auto"
        >
          <button
            onClick={() => setShowSyncModal(false)}
            className="absolute top-4 right-4 px-2.5 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/20 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
            title="Exit Sync Modal"
            aria-label="Exit Sync Modal"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit</span>
          </button>

          <div className="w-14 h-14 rounded-2xl bg-[#d6e2d8] dark:bg-[#1e3822] text-[#2c5530] dark:text-[#b7e3bd] flex items-center justify-center mx-auto mb-4 border border-[#b8cebc] dark:border-[#2d5233]">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <h3 className="text-xl font-bold text-center text-[#2c332d] dark:text-[#f8f5f0]">Sync Successful</h3>
          <p className="text-xs text-[#8a8a8a] dark:text-[#a19b8f] text-center mt-1">
            Local database synchronized seamlessly with Hotel Cloud Cluster.
          </p>

          <div className="mt-6 space-y-3 bg-[#f8f5f0] dark:bg-[#283229] p-4 rounded-2xl border border-[#ede8e0] dark:border-[#354337] text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#8a8a8a] dark:text-[#a19b8f] flex items-center gap-2">
                <Database className="w-3.5 h-3.5 text-[#5a6a5d]" />
                Local Engine Status:
              </span>
              <span className="font-bold text-[#2c5530] dark:text-[#b7e3bd]">Synced & Persistent</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[#8a8a8a] dark:text-[#a19b8f] flex items-center gap-2">
                <Server className="w-3.5 h-3.5 text-[#5a6a5d]" />
                Cloud Database:
              </span>
              <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">MySQL v8.0 Enterprise</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[#8a8a8a] dark:text-[#a19b8f] flex items-center gap-2">
                <Wifi className="w-3.5 h-3.5 text-[#2c5530]" />
                Online / Offline Mode:
              </span>
              <span className="font-bold text-[#2c5530] dark:text-[#b7e3bd] flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#2c5530] animate-pulse" />
                Auto Sync Active
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#e2ddd4] dark:border-[#354337]">
              <span className="text-[#8a8a8a] dark:text-[#a19b8f]">Last Sync Time:</span>
              <span className="font-mono font-bold text-[#5a6a5d] dark:text-[#a8d5af]">{lastSyncTime}</span>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              onClick={triggerSync}
              disabled={isSyncing}
              className="flex-1 py-3 rounded-xl bg-[#5a6a5d] hover:bg-[#4a554c] text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing Now...' : 'Force Re-Sync'}</span>
            </button>
            <button
              onClick={() => setShowSyncModal(false)}
              className="py-3 px-5 rounded-xl bg-[#ede8e0] dark:bg-[#252f27] hover:bg-[#e2ddd4] dark:hover:bg-[#303c32] text-[#3d3d3d] dark:text-[#ede8e0] font-bold text-xs transition cursor-pointer flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
