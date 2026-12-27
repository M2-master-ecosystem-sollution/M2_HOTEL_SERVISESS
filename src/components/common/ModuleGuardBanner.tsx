import React from 'react';
import { Lock, Wrench, ArrowLeft, ShieldAlert } from 'lucide-react';
import { LiveModuleConfig } from '../../types';

interface ModuleGuardBannerProps {
  moduleConfig: LiveModuleConfig;
  onGoHome: () => void;
}

export const ModuleGuardBanner: React.FC<ModuleGuardBannerProps> = ({ moduleConfig, onGoHome }) => {
  const isFrozen = moduleConfig.status === 'frozen';

  return (
    <div className="max-w-2xl mx-auto my-8 sm:my-14 p-6 sm:p-10 rounded-3xl bg-white dark:bg-[#212922] border-2 border-amber-500/40 dark:border-amber-500/30 shadow-xl text-center space-y-5">
      <div
        className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center shadow-md ${
          isFrozen
            ? 'bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30'
            : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
        }`}
      >
        {isFrozen ? <Lock className="w-8 h-8" /> : <Wrench className="w-8 h-8" />}
      </div>

      <div className="space-y-2">
        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider ${
            isFrozen
              ? 'bg-red-500/15 text-red-700 dark:text-red-300'
              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>{isFrozen ? 'Module Frozen by Super Admin' : 'Scheduled Maintenance'}</span>
        </div>

        <h2 className="text-xl sm:text-2xl font-black text-[#2c332d] dark:text-[#f8f5f0]">
          {moduleConfig.name}
        </h2>
        <p className="text-xs font-mono text-[#8a8a8a]">
          {moduleConfig.code} · {moduleConfig.version}
        </p>
      </div>

      <p className="text-sm text-[#4d564e] dark:text-[#d5d0c7] leading-relaxed max-w-lg mx-auto">
        {moduleConfig.maintenanceNote?.trim()
          ? moduleConfig.maintenanceNote
          : isFrozen
          ? 'This live module is temporarily frozen by the Super Admin. All hotel records remain safe and untouched. Please check back once it is unfrozen.'
          : 'This live module is currently undergoing an update or upgrade by the Super Admin. Please return shortly.'}
      </p>

      <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onGoHome}
          className="px-5 py-2.5 rounded-2xl bg-[#0f766e] hover:bg-[#115e59] text-white font-bold text-xs shadow-md flex items-center gap-2 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Return to Dashboard
        </button>
      </div>
    </div>
  );
};
