import React, { useState } from 'react';
import { 
  Download, Package, Lock, Unlock, RefreshCw, 
  CheckCircle2, FileArchive, ArrowDownToLine, Database, Sparkles, Check
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ExportModule } from '../../types';

export const AdminExportCenter: React.FC = () => {
  const { exportModules, toggleExportModuleStatus, upgradeModuleVersion, downloadModuleZip } = useApp();
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);
  const [downloadSuccessToast, setDownloadSuccessToast] = useState<string | null>(null);

  const handleDownloadSingle = (mod: ExportModule) => {
    downloadModuleZip(mod.id);
    setDownloadSuccessToast(`Downloaded ${mod.name} (${mod.version}) ZIP Package!`);
    setTimeout(() => setDownloadSuccessToast(null), 3000);
  };

  const handleDownloadAllZip = () => {
    setIsDownloadingAll(true);
    setTimeout(() => {
      setIsDownloadingAll(false);
      // Create a mock zip download
      const element = document.createElement('a');
      const file = new Blob([
        JSON.stringify({
          system: 'M2 Hotels Multi-Branch Enterprise Core',
          exportTimestamp: new Date().toISOString(),
          modules: exportModules
        }, null, 2)
      ], { type: 'application/json' });
      element.href = URL.createObjectURL(file);
      element.download = `M2_HOTELS_COMPLETE_ENTERPRISE_BACKUP_${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);

      setDownloadSuccessToast('Generated & Downloaded Complete Enterprise System ZIP Bundle!');
      setTimeout(() => setDownloadSuccessToast(null), 4000);
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#1b231d] text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-[#2d3a30]">
        <div className="relative z-10 space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2c5530]/80 border border-[#3e7544] text-[#b7e3bd] text-xs font-bold uppercase tracking-wider">
            <Package className="w-3.5 h-3.5 text-[#b7e3bd]" />
            <span>Modular System Deployment & Export Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f8f5f0]">
            System Export Center & Module Governance
          </h1>
          <p className="text-xs sm:text-sm text-[#a19b8f] leading-relaxed">
            Manage every discrete software module of the hotel management platform. Freeze runtime execution, reactivate components, upgrade semantic build versions, and export production-ready ZIP packages.
          </p>
        </div>

        <button
          onClick={handleDownloadAllZip}
          disabled={isDownloadingAll}
          className="relative z-10 px-5 py-3 rounded-2xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-xs shadow-xl flex items-center gap-2 transition cursor-pointer"
        >
          {isDownloadingAll ? (
            <RefreshCw className="w-4 h-4 animate-spin text-[#b7e3bd]" />
          ) : (
            <ArrowDownToLine className="w-4 h-4" />
          )}
          <span>{isDownloadingAll ? 'Packaging ZIP Archive...' : 'Download Full System Backup (.ZIP)'}</span>
        </button>
      </div>

      {/* Success Toast */}
      {downloadSuccessToast && (
        <div className="p-4 rounded-2xl bg-[#2c5530] text-white text-xs font-bold flex items-center gap-2 shadow-lg animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-[#b7e3bd]" />
          <span>{downloadSuccessToast}</span>
        </div>
      )}

      {/* Modules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {exportModules.map(mod => (
          <div 
            key={mod.id}
            className={`p-6 rounded-3xl border transition-all flex flex-col justify-between ${
              mod.status === 'active'
                ? 'bg-white dark:bg-[#212922] border-[#e2ddd4] dark:border-[#354337] shadow-sm'
                : 'bg-[#f9f7f4] dark:bg-[#1a211c] border-amber-500/30 opacity-80'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="p-2.5 rounded-2xl bg-[#2c5530]/10 dark:bg-[#2c5530]/30 text-[#2c5530] dark:text-[#b7e3bd]">
                  <FileArchive className="w-5 h-5" />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded-lg bg-[#ede8e0] dark:bg-[#2e3b31] font-bold text-[#2c332d] dark:text-[#ede8e0]">
                    {mod.version}
                  </span>
                  <button
                    onClick={() => toggleExportModuleStatus(mod.id)}
                    className={`p-1.5 rounded-xl cursor-pointer transition ${
                      mod.status === 'active'
                        ? 'bg-[#2c5530]/15 text-[#2c5530] dark:text-[#b7e3bd] hover:bg-[#2c5530]/25'
                        : 'bg-amber-500/15 text-amber-600 hover:bg-amber-500/25'
                    }`}
                    title={mod.status === 'active' ? 'Freeze Module' : 'Reactivate Module'}
                  >
                    {mod.status === 'active' ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">{mod.name}</h3>
                <p className="text-xs text-[#8a8a8a] mt-1 leading-relaxed">{mod.description}</p>
              </div>

              <div className="p-3 rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] space-y-1 text-[11px] text-[#8a8a8a]">
                <div className="flex justify-between">
                  <span>File Size:</span>
                  <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">{mod.size}</span>
                </div>
                <div className="flex justify-between">
                  <span>Last Compiled:</span>
                  <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">{mod.lastUpdated}</span>
                </div>
                <div className="flex justify-between">
                  <span>Runtime State:</span>
                  <span className={`font-bold ${mod.status === 'active' ? 'text-[#2c5530] dark:text-[#b7e3bd]' : 'text-amber-600'}`}>
                    {mod.status === 'active' ? 'Operational' : 'Frozen / Disabled'}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="pt-4 mt-4 border-t border-[#ede8e0] dark:border-[#2b362d] flex items-center gap-2">
              <button
                onClick={() => upgradeModuleVersion(mod.id)}
                className="flex-1 py-2 px-3 rounded-xl bg-[#ede8e0] dark:bg-[#283229] hover:bg-[#e2ddd4] text-[#2c332d] dark:text-[#ede8e0] font-bold text-xs flex items-center justify-center gap-1 cursor-pointer transition"
              >
                <RefreshCw className="w-3 h-3" /> Upgrade
              </button>
              <button
                onClick={() => handleDownloadSingle(mod)}
                className="flex-1 py-2 px-3 rounded-xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition"
              >
                <Download className="w-3 h-3" /> Get ZIP
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
