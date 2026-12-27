import React, { useState } from 'react';
import { 
  Smartphone, Database, RotateCcw, Cloud, 
  Code, Key, CheckCircle2, RefreshCw, Copy, Check, Server, ShieldCheck, Terminal
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AdminFlutterLeverage: React.FC = () => {
  const { restorePoints, createRestorePoint, restoreToSnapshot } = useApp();

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState<string | null>(null);
  const [snapshotName, setSnapshotName] = useState('');
  const [restoreSuccessMsg, setRestoreSuccessMsg] = useState<string | null>(null);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleCreateSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!snapshotName.trim()) return;
    createRestorePoint(snapshotName.trim());
    setSnapshotName('');
    setRestoreSuccessMsg('Created new Immutable Cloud Restore Snapshot!');
    setTimeout(() => setRestoreSuccessMsg(null), 3000);
  };

  const handleExecuteRestore = (id: string, name: string) => {
    setIsRestoring(id);
    setTimeout(() => {
      restoreToSnapshot(id);
      setIsRestoring(null);
      setRestoreSuccessMsg(`System state restored cleanly to: ${name}`);
      setTimeout(() => setRestoreSuccessMsg(null), 4000);
    }, 1500);
  };

  const flutterEndpoints = [
    { method: 'GET', path: '/api/v1/flutter/rooms/gallery', desc: 'Sync multi-branch rooms with 360° panoramas & real-time live check-in statuses' },
    { method: 'POST', path: '/api/v1/flutter/reservations/book', desc: 'Execute mobile booking with Nigerian Naira (NGN) Paystack & transfer verification' },
    { method: 'GET', path: '/api/v1/flutter/reception/matrix', desc: 'Real-time PMS reception matrix for mobile tablet devices' },
    { method: 'POST', path: '/api/v1/flutter/support/omni-dispatch', desc: 'Push voice notes, photos, and live omni-chat messages across terminals' },
    { method: 'GET', path: '/api/v1/flutter/ledger/accounts', desc: 'Fetch verified hotel bank accounts for direct mobile guest payments' }
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#1b231d] text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-[#2d3a30]">
        <div className="relative z-10 space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2c5530]/80 border border-[#3e7544] text-[#b7e3bd] text-xs font-bold uppercase tracking-wider">
            <Smartphone className="w-3.5 h-3.5 text-[#b7e3bd]" />
            <span>Flutter Mobile Engine & Cloud Disaster Recovery</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f8f5f0]">
            Flutter Leverage & Cloud Restore APIs
          </h1>
          <p className="text-xs sm:text-sm text-[#a19b8f] leading-relaxed">
            Native Flutter SDK bridge for Android & iOS hotel mobile apps, unified multi-branch RESTful API gateway, and instant cloud point-in-time state restoration.
          </p>
        </div>
      </div>

      {restoreSuccessMsg && (
        <div className="p-4 rounded-2xl bg-[#2c5530] text-white text-xs font-bold flex items-center gap-2 shadow-lg animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-[#b7e3bd]" />
          <span>{restoreSuccessMsg}</span>
        </div>
      )}

      {/* Cloud Restore & Snapshot Management */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-[#2c5530]" />
              <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
                Point-in-Time Cloud Backup & System Restore
              </h3>
            </div>
            <p className="text-xs text-[#8a8a8a]">
              Revert database, room master, payroll rolls, and audit logs to any verified snapshot point.
            </p>
          </div>

          <form onSubmit={handleCreateSnapshot} className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              required
              placeholder="Snapshot label..."
              value={snapshotName}
              onChange={e => setSnapshotName(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-xs cursor-pointer shadow-xs whitespace-nowrap"
            >
              + Create Snapshot
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {restorePoints.map(point => (
            <div key={point.id} className="p-4 rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] border border-[#ede8e0] dark:border-[#334235] space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-extrabold text-xs text-[#2c332d] dark:text-[#ede8e0]">{point.name}</h4>
                  <span className="text-[10px] text-[#8a8a8a]">{point.timestamp}</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#ede8e0] dark:bg-[#1f2821] font-bold text-[#2c5530] dark:text-[#b7e3bd]">
                  {point.size}
                </span>
              </div>

              <div className="text-[11px] text-[#8a8a8a] flex justify-between">
                <span>Created By:</span>
                <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">{point.createdBy}</span>
              </div>

              <button
                onClick={() => handleExecuteRestore(point.id, point.name)}
                disabled={isRestoring === point.id}
                className="w-full py-2 rounded-xl bg-white dark:bg-[#181f19] hover:bg-[#2c5530] hover:text-white border border-[#e2ddd4] dark:border-[#354337] text-xs font-bold text-[#2c332d] dark:text-[#ede8e0] flex items-center justify-center gap-1.5 cursor-pointer transition shadow-xs"
              >
                {isRestoring === point.id ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#2c5530]" />
                ) : (
                  <RotateCcw className="w-3.5 h-3.5" />
                )}
                <span>{isRestoring === point.id ? 'Restoring System...' : 'Restore to this Point'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Flutter Mobile Bridge API Endpoints */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Terminal className="w-5 h-5 text-[#c97c5d]" />
              <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
                Flutter Native SDK & REST Gateway
              </h3>
            </div>
            <p className="text-xs text-[#8a8a8a]">Mobile API endpoints for Flutter iOS / Android apps</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#2c5530]/15 text-[#2c5530] dark:text-[#b7e3bd] text-xs font-bold">
            Live Gateway Active (v2.4.0)
          </span>
        </div>

        <div className="space-y-2.5">
          {flutterEndpoints.map((ep, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] border border-[#ede8e0] dark:border-[#334235] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <span className={`px-2 py-0.5 rounded-md font-mono font-black text-[10px] ${
                  ep.method === 'GET' ? 'bg-[#2c5530]/20 text-[#2c5530] dark:text-[#b7e3bd]' : 'bg-[#c97c5d]/20 text-[#c97c5d]'
                }`}>
                  {ep.method}
                </span>
                <div>
                  <span className="font-mono font-bold text-[#2c332d] dark:text-[#f8f5f0]">{ep.path}</span>
                  <p className="text-[11px] text-[#8a8a8a]">{ep.desc}</p>
                </div>
              </div>

              <button
                onClick={() => copyToClipboard(ep.path, `ep-${idx}`)}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] text-[11px] font-bold text-[#5a6a5d] dark:text-[#cad8ce] flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === `ep-${idx}` ? <Check className="w-3.5 h-3.5 text-[#2c5530]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === `ep-${idx}` ? 'Copied' : 'Copy Endpoint'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
