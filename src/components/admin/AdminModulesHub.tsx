import React, { useMemo, useState } from 'react';
import {
  Boxes,
  Search,
  Lock,
  Unlock,
  ArrowUpCircle,
  RefreshCw,
  Edit3,
  Wrench,
  Eye,
  EyeOff,
  RotateCcw,
  Plus,
  Download,
  Trash2,
  History,
  LayoutGrid,
  List,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  X,
  Repeat
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { LiveModuleCategory, LiveModuleConfig, LiveModuleStatus, PortalType } from '../../types';
import { bumpSemver } from '../../data/liveModules';

const PORTAL_OPTIONS: { id: PortalType; label: string; color: string }[] = [
  { id: 'user', label: 'Guest', color: 'bg-[#15803d]/15 text-[#15803d] dark:text-emerald-300 border-[#15803d]/30' },
  { id: 'reception', label: 'Reception', color: 'bg-[#1d4ed8]/15 text-[#1d4ed8] dark:text-blue-300 border-[#1d4ed8]/30' },
  { id: 'manager', label: 'Manager', color: 'bg-[#0f766e]/15 text-[#0f766e] dark:text-teal-300 border-[#0f766e]/30' },
  { id: 'super_admin', label: 'Super Admin', color: 'bg-[#facc15]/25 text-[#854d0e] dark:text-[#fde047] border-[#ca8a04]/40' }
];

const CATEGORY_LABELS: Record<LiveModuleCategory, string> = {
  operations: 'Operations',
  finance: 'Finance',
  guest: 'Guest Experience',
  staff: 'Staff & Identity',
  platform: 'Platform Core'
};

type ActiveModal =
  | { type: 'update'; mod: LiveModuleConfig }
  | { type: 'upgrade'; mod: LiveModuleConfig }
  | { type: 'replace'; mod: LiveModuleConfig }
  | { type: 'freeze'; mod: LiveModuleConfig }
  | { type: 'create' }
  | null;

export const AdminModulesHub: React.FC = () => {
  const {
    liveModules,
    moduleAuditLogs,
    toggleLiveModuleFreeze,
    setLiveModuleStatus,
    toggleLiveModuleVisibility,
    updateLiveModule,
    upgradeLiveModule,
    replaceLiveModule,
    addLiveModule,
    deleteLiveModule,
    resetLiveModule,
    resetAllLiveModules
  } = useApp();
  const { showToast } = useToast();

  const [viewMode, setViewMode] = useState<'grid' | 'table' | 'audit'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | LiveModuleStatus | 'upgraded' | 'replaced'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | LiveModuleCategory>('all');
  const [portalFilter, setPortalFilter] = useState<'all' | PortalType>('all');
  const [modal, setModal] = useState<ActiveModal>(null);

  // Modal form state
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editVersion, setEditVersion] = useState('');
  const [editCategory, setEditCategory] = useState<LiveModuleCategory>('operations');
  const [editPortals, setEditPortals] = useState<PortalType[]>(['manager']);
  const [editEndpoint, setEditEndpoint] = useState('');
  const [editReleaseNotes, setEditReleaseNotes] = useState('');
  const [editMaintenanceNote, setEditMaintenanceNote] = useState('');

  const [upgradeBump, setUpgradeBump] = useState<'patch' | 'minor' | 'major'>('minor');
  const [upgradeNotes, setUpgradeNotes] = useState('');

  const [replaceName, setReplaceName] = useState('');
  const [replaceCode, setReplaceCode] = useState('');
  const [replaceVersion, setReplaceVersion] = useState('');
  const [replaceEndpoint, setReplaceEndpoint] = useState('');
  const [replaceDesc, setReplaceDesc] = useState('');
  const [replaceReason, setReplaceReason] = useState('');

  const [freezeReason, setFreezeReason] = useState('');
  const [createCode, setCreateCode] = useState('');
  const [createRouteTab, setCreateRouteTab] = useState('');

  const openUpdateModal = (mod: LiveModuleConfig) => {
    setEditName(mod.name);
    setEditDesc(mod.description);
    setEditVersion(mod.version);
    setEditCategory(mod.category);
    setEditPortals([...mod.targetPortals]);
    setEditEndpoint(mod.endpoint);
    setEditReleaseNotes(mod.releaseNotes || '');
    setEditMaintenanceNote(mod.maintenanceNote || '');
    setModal({ type: 'update', mod });
  };

  const openUpgradeModal = (mod: LiveModuleConfig) => {
    setUpgradeBump('minor');
    setUpgradeNotes('');
    setModal({ type: 'upgrade', mod });
  };

  const openReplaceModal = (mod: LiveModuleConfig) => {
    setReplaceName(mod.name);
    setReplaceCode(mod.code);
    setReplaceVersion(bumpSemver(mod.version, 'major'));
    setReplaceEndpoint(`${mod.endpoint}V2`);
    setReplaceDesc(mod.description);
    setReplaceReason('');
    setModal({ type: 'replace', mod });
  };

  const openFreezeModal = (mod: LiveModuleConfig) => {
    setFreezeReason(mod.maintenanceNote || '');
    setModal({ type: 'freeze', mod });
  };

  const openCreateModal = () => {
    setEditName('');
    setCreateCode('');
    setEditDesc('');
    setEditVersion('v1.0.0');
    setEditCategory('operations');
    setEditPortals(['manager', 'reception']);
    setCreateRouteTab('');
    setEditEndpoint('');
    setModal({ type: 'create' });
  };

  const togglePortalSelection = (portal: PortalType) => {
    setEditPortals(prev =>
      prev.includes(portal)
        ? prev.length > 1
          ? prev.filter(p => p !== portal)
          : prev
        : [...prev, portal]
    );
  };

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return liveModules.filter(mod => {
      if (statusFilter === 'upgraded' && mod.upgradeCount === 0) return false;
      if (statusFilter === 'replaced' && mod.replaceCount === 0) return false;
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'upgraded' &&
        statusFilter !== 'replaced' &&
        mod.status !== statusFilter
      ) {
        return false;
      }
      if (categoryFilter !== 'all' && mod.category !== categoryFilter) return false;
      if (portalFilter !== 'all' && !mod.targetPortals.includes(portalFilter)) return false;
      if (q) {
        const hay = `${mod.name} ${mod.code} ${mod.description} ${mod.version} ${mod.endpoint}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [liveModules, searchQuery, statusFilter, categoryFilter, portalFilter]);

  const stats = useMemo(() => {
    return {
      total: liveModules.length,
      active: liveModules.filter(m => m.status === 'active').length,
      frozen: liveModules.filter(m => m.status === 'frozen').length,
      maintenance: liveModules.filter(m => m.status === 'maintenance').length,
      changed: liveModules.filter(m => m.upgradeCount > 0 || m.replaceCount > 0).length
    };
  }, [liveModules]);

  const handleExportRegistry = () => {
    const payload = {
      platform: 'M2 Hotel Services — Live Modules Registry',
      exportedAt: new Date().toISOString(),
      summary: stats,
      modules: liveModules,
      auditLogs: moduleAuditLogs
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `m2-live-modules-registry-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Exported live modules registry JSON.', 'success');
  };

  const handleSaveUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (modal?.type !== 'update') return;
    if (!editName.trim()) {
      showToast('Module name is required.', 'error');
      return;
    }
    updateLiveModule(modal.mod.id, {
      name: editName.trim(),
      description: editDesc.trim(),
      version: editVersion.trim() || modal.mod.version,
      category: editCategory,
      targetPortals: editPortals,
      endpoint: editEndpoint.trim() || modal.mod.endpoint,
      releaseNotes: editReleaseNotes.trim(),
      maintenanceNote: editMaintenanceNote.trim() || undefined
    });
    showToast(`Updated ${editName.trim()}.`, 'success');
    setModal(null);
  };

  const handleSaveUpgrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (modal?.type !== 'upgrade') return;
    const nextVer = bumpSemver(modal.mod.version, upgradeBump);
    upgradeLiveModule(modal.mod.id, upgradeBump, upgradeNotes);
    showToast(`Upgraded ${modal.mod.name} to ${nextVer}.`, 'success');
    setModal(null);
  };

  const handleSaveReplace = (e: React.FormEvent) => {
    e.preventDefault();
    if (modal?.type !== 'replace') return;
    if (!replaceName.trim() || !replaceCode.trim()) {
      showToast('Replacement module name and code are required.', 'error');
      return;
    }
    replaceLiveModule(modal.mod.id, {
      name: replaceName,
      code: replaceCode,
      version: replaceVersion,
      endpoint: replaceEndpoint,
      description: replaceDesc,
      reason: replaceReason
    });
    showToast(`Replaced module with ${replaceName.trim()} (${replaceVersion.trim()}).`, 'success');
    setModal(null);
  };

  const handleConfirmFreeze = (e: React.FormEvent) => {
    e.preventDefault();
    if (modal?.type !== 'freeze') return;
    toggleLiveModuleFreeze(modal.mod.id, freezeReason);
    showToast(
      modal.mod.status === 'frozen'
        ? `Unfroze ${modal.mod.name}.`
        : `Froze ${modal.mod.name}. Access locked for non-admin roles.`,
      'info'
    );
    setModal(null);
  };

  const handleCreateModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      showToast('Module name is required.', 'error');
      return;
    }
    const created = addLiveModule({
      name: editName,
      code: createCode,
      description: editDesc,
      version: editVersion,
      category: editCategory,
      targetPortals: editPortals,
      routeTab: createRouteTab,
      endpoint: editEndpoint
    });
    showToast(`Registered ${created.name} (${created.version}).`, 'success');
    setModal(null);
  };

  const renderStatusBadge = (status: LiveModuleStatus) => {
    if (status === 'active') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
          <CheckCircle2 className="w-3 h-3" /> Live
        </span>
      );
    }
    if (status === 'frozen') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30">
          <Lock className="w-3 h-3" /> Frozen
        </span>
      );
    }
    if (status === 'maintenance') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
          <Wrench className="w-3 h-3" /> Maintenance
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-500/15 text-slate-600 dark:text-slate-300 border border-slate-500/30">
        Deprecated
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-5 sm:p-8 rounded-3xl bg-[#1a1400] text-[#fef9c3] shadow-xl border-2 border-[#ca8a04] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#facc15] text-[#1a1400] text-[11px] font-black uppercase tracking-wider">
            <Boxes className="w-3.5 h-3.5" />
            <span>Super Admin Module Governance</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Live Modules Control Center
          </h1>
          <p className="text-xs sm:text-sm text-[#fef08a]/80 leading-relaxed">
            Inspect every live module across Guest, Reception, Manager, and Super Admin portals. Perform real-time updates, version upgrades, full module replacements, freeze/unfreeze locks, maintenance windows, and navigation visibility toggles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-2xl bg-[#facc15] hover:bg-[#eab308] text-[#1a1400] font-black text-xs shadow-md flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Register Module
          </button>
          <button
            type="button"
            onClick={handleExportRegistry}
            className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <Download className="w-4 h-4" /> Export JSON
          </button>
          <button
            type="button"
            onClick={() => {
              resetAllLiveModules();
              showToast('Reset all modules to factory defaults.', 'info');
            }}
            className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-red-500/30 border border-white/20 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset All
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm">
          <span className="text-[10px] font-bold uppercase text-[#8a8a8a]">Total Modules</span>
          <div className="text-2xl font-black text-[#2c332d] dark:text-[#f8f5f0] mt-1">{stats.total}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#212922] border border-emerald-500/30 shadow-sm">
          <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">Live / Active</span>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1">{stats.active}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#212922] border border-red-500/30 shadow-sm">
          <span className="text-[10px] font-bold uppercase text-red-600 dark:text-red-400">Frozen</span>
          <div className="text-2xl font-black text-red-700 dark:text-red-300 mt-1">{stats.frozen}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#212922] border border-amber-500/30 shadow-sm">
          <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">Maintenance</span>
          <div className="text-2xl font-black text-amber-700 dark:text-amber-300 mt-1">{stats.maintenance}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#212922] border border-blue-500/30 shadow-sm col-span-2 sm:col-span-1">
          <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">Upgraded / Replaced</span>
          <div className="text-2xl font-black text-blue-700 dark:text-blue-300 mt-1">{stats.changed}</div>
        </div>
      </div>

      {/* Filters & View Switcher */}
      <div className="p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-[#8a8a8a] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search module name, code, version..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-medium text-[#2c332d] dark:text-[#f8f5f0] focus:outline-none focus:ring-2 focus:ring-[#ca8a04]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}
            className="px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-bold text-[#2c332d] dark:text-[#f8f5f0] cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="active">Live / Active</option>
            <option value="frozen">Frozen</option>
            <option value="maintenance">Maintenance</option>
            <option value="upgraded">Upgraded</option>
            <option value="replaced">Replaced</option>
          </select>

          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value as typeof categoryFilter)}
            className="px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-bold text-[#2c332d] dark:text-[#f8f5f0] cursor-pointer"
          >
            <option value="all">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([id, label]) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>

          <select
            value={portalFilter}
            onChange={e => setPortalFilter(e.target.value as typeof portalFilter)}
            className="px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-bold text-[#2c332d] dark:text-[#f8f5f0] cursor-pointer"
          >
            <option value="all">All Portals</option>
            {PORTAL_OPTIONS.map(p => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] self-start xl:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
              viewMode === 'grid' ? 'bg-[#facc15] text-[#1a1400] shadow-xs' : 'text-[#6c756d] dark:text-[#b5b0a6]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" /> Cards
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
              viewMode === 'table' ? 'bg-[#facc15] text-[#1a1400] shadow-xs' : 'text-[#6c756d] dark:text-[#b5b0a6]'
            }`}
          >
            <List className="w-3.5 h-3.5" /> Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode('audit')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
              viewMode === 'audit' ? 'bg-[#facc15] text-[#1a1400] shadow-xs' : 'text-[#6c756d] dark:text-[#b5b0a6]'
            }`}
          >
            <History className="w-3.5 h-3.5" /> History ({moduleAuditLogs.length})
          </button>
        </div>
      </div>

      {/* GRID VIEW */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredModules.map(mod => (
            <div
              key={mod.id}
              className={`p-5 rounded-3xl border-2 transition-all flex flex-col justify-between gap-4 shadow-sm ${
                mod.status === 'frozen'
                  ? 'bg-red-50/40 dark:bg-[#231919] border-red-500/40'
                  : mod.status === 'maintenance'
                  ? 'bg-amber-50/40 dark:bg-[#252014] border-amber-500/40'
                  : 'bg-white dark:bg-[#212922] border-[#e2ddd4] dark:border-[#354337]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      {renderStatusBadge(mod.status)}
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-lg bg-[#ede8e0] dark:bg-[#2e3b31] text-[#2c332d] dark:text-[#ede8e0]">
                        {mod.version}
                      </span>
                      {mod.protected && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg text-[10px] font-bold bg-[#facc15]/25 text-[#854d0e] dark:text-[#fde047]">
                          <ShieldCheck className="w-3 h-3" /> Core
                        </span>
                      )}
                      {!mod.visibleInNav && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg text-[10px] font-bold bg-slate-500/15 text-slate-600 dark:text-slate-300">
                          <EyeOff className="w-3 h-3" /> Hidden
                        </span>
                      )}
                    </div>
                    <h3 className="font-black text-base text-[#2c332d] dark:text-[#f8f5f0] leading-snug">
                      {mod.name}
                    </h3>
                    <p className="font-mono text-[10px] text-[#8a8a8a] truncate">{mod.code} · {mod.endpoint}</p>
                  </div>
                </div>

                <p className="text-xs text-[#555e56] dark:text-[#c7c2b9] leading-relaxed">
                  {mod.description}
                </p>

                {mod.replacedFrom && (
                  <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[10px] font-semibold text-blue-700 dark:text-blue-300 flex items-start gap-1.5">
                    <Repeat className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                    <span>Replaced from: {mod.replacedFrom}</span>
                  </div>
                )}

                {mod.maintenanceNote && (
                  <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[10px] font-semibold text-amber-800 dark:text-amber-300 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                    <span>{mod.maintenanceNote}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-lg bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-[10px] font-bold text-[#6c756d] dark:text-[#b5b0a6]">
                    {CATEGORY_LABELS[mod.category]}
                  </span>
                  {PORTAL_OPTIONS.filter(p => mod.targetPortals.includes(p.id)).map(p => (
                    <span
                      key={p.id}
                      className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${p.color}`}
                    >
                      {p.label}
                    </span>
                  ))}
                </div>

                <div className="text-[10px] text-[#8a8a8a] flex items-center justify-between pt-1">
                  <span>Updated: {mod.lastUpdated}</span>
                  <span>
                    {mod.upgradeCount > 0 ? `${mod.upgradeCount} upgrade(s)` : 'Factory'}
                    {mod.replaceCount > 0 ? ` · ${mod.replaceCount} replace(s)` : ''}
                  </span>
                </div>
              </div>

              {/* Action Controls */}
              <div className="pt-3 border-t border-[#ede8e0] dark:border-[#2e3b31] space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => openUpdateModal(mod)}
                    className="py-1.5 px-2 rounded-xl bg-[#f8f5f0] dark:bg-[#2a352c] hover:bg-[#ede8e0] dark:hover:bg-[#354337] text-[#2c332d] dark:text-[#f8f5f0] font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer transition"
                  >
                    <Edit3 className="w-3 h-3" /> Update
                  </button>
                  <button
                    type="button"
                    onClick={() => openUpgradeModal(mod)}
                    className="py-1.5 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer transition"
                  >
                    <ArrowUpCircle className="w-3 h-3" /> Upgrade
                  </button>
                  <button
                    type="button"
                    onClick={() => openReplaceModal(mod)}
                    className="py-1.5 px-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer transition"
                  >
                    <RefreshCw className="w-3 h-3" /> Replace
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={mod.protected}
                    onClick={() =>
                      mod.status === 'frozen'
                        ? (toggleLiveModuleFreeze(mod.id), showToast(`Unfroze ${mod.name}.`, 'success'))
                        : openFreezeModal(mod)
                    }
                    className={`flex-1 py-1.5 px-2 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1 transition ${
                      mod.protected
                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                        : mod.status === 'frozen'
                        ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 cursor-pointer'
                        : 'bg-red-500/15 hover:bg-red-500/25 text-red-700 dark:text-red-300 border border-red-500/30 cursor-pointer'
                    }`}
                  >
                    {mod.status === 'frozen' ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                    {mod.status === 'frozen' ? 'Unfreeze' : 'Freeze'}
                  </button>

                  <button
                    type="button"
                    disabled={mod.protected}
                    onClick={() => {
                      const next = mod.status === 'maintenance' ? 'active' : 'maintenance';
                      setLiveModuleStatus(
                        mod.id,
                        next,
                        next === 'maintenance' ? 'Scheduled maintenance by Super Admin.' : undefined
                      );
                      showToast(
                        next === 'maintenance'
                          ? `${mod.name} placed in maintenance mode.`
                          : `${mod.name} restored to live status.`,
                        'info'
                      );
                    }}
                    title="Toggle Maintenance Mode"
                    className={`p-1.5 rounded-xl border transition ${
                      mod.protected
                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 border-transparent cursor-not-allowed'
                        : mod.status === 'maintenance'
                        ? 'bg-amber-500 text-white border-amber-600 cursor-pointer'
                        : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30 cursor-pointer'
                    }`}
                  >
                    <Wrench className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={mod.protected}
                    onClick={() => {
                      toggleLiveModuleVisibility(mod.id);
                      showToast(
                        mod.visibleInNav ? `${mod.name} hidden from nav.` : `${mod.name} visible in nav.`,
                        'info'
                      );
                    }}
                    title={mod.visibleInNav ? 'Hide from Sidebar' : 'Show in Sidebar'}
                    className={`p-1.5 rounded-xl border transition ${
                      mod.protected
                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 border-transparent cursor-not-allowed'
                        : 'bg-[#f8f5f0] dark:bg-[#2a352c] hover:bg-[#ede8e0] text-[#2c332d] dark:text-[#f8f5f0] border-[#e2ddd4] dark:border-[#354337] cursor-pointer'
                    }`}
                  >
                    {mod.visibleInNav ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>

                  {mod.isCustom ? (
                    <button
                      type="button"
                      onClick={() => {
                        deleteLiveModule(mod.id);
                        showToast(`Deleted custom module ${mod.name}.`, 'info');
                      }}
                      title="Delete Custom Module"
                      className="p-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 border border-red-500/30 cursor-pointer transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        resetLiveModule(mod.id);
                        showToast(`Reset ${mod.name} to factory defaults.`, 'info');
                      }}
                      title="Reset to Default"
                      className="p-1.5 rounded-xl bg-[#f8f5f0] dark:bg-[#2a352c] hover:bg-[#ede8e0] text-[#6c756d] dark:text-[#b5b0a6] border border-[#e2ddd4] dark:border-[#354337] cursor-pointer transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {filteredModules.length === 0 && (
            <div className="col-span-full p-10 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] text-center text-sm text-[#8a8a8a]">
              No live modules match the current filter.
            </div>
          )}
        </div>
      )}

      {/* TABLE VIEW */}
      {viewMode === 'table' && (
        <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead>
              <tr className="border-b border-[#e2ddd4] dark:border-[#354337] text-[#8a8a8a] font-bold uppercase text-[10px]">
                <th className="py-3 px-2.5">Module</th>
                <th className="py-3 px-2.5">Version</th>
                <th className="py-3 px-2.5">Status</th>
                <th className="py-3 px-2.5">Portals</th>
                <th className="py-3 px-2.5">Updated</th>
                <th className="py-3 px-2.5 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ede8e0] dark:divide-[#2b362d]">
              {filteredModules.map(mod => (
                <tr key={mod.id} className="hover:bg-[#f8f5f0] dark:hover:bg-[#283229]/60 transition">
                  <td className="py-3 px-2.5">
                    <div className="font-extrabold text-[#2c332d] dark:text-[#f8f5f0]">{mod.name}</div>
                    <div className="font-mono text-[10px] text-[#8a8a8a]">{mod.code}</div>
                  </td>
                  <td className="py-3 px-2.5 font-mono font-bold text-[#2c332d] dark:text-[#ede8e0]">
                    {mod.version}
                  </td>
                  <td className="py-3 px-2.5">{renderStatusBadge(mod.status)}</td>
                  <td className="py-3 px-2.5">
                    <div className="flex flex-wrap gap-1">
                      {PORTAL_OPTIONS.filter(p => mod.targetPortals.includes(p.id)).map(p => (
                        <span key={p.id} className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${p.color}`}>
                          {p.label}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-2.5 text-[#8a8a8a] whitespace-nowrap">{mod.lastUpdated}</td>
                  <td className="py-3 px-2.5">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openUpdateModal(mod)}
                        className="px-2 py-1 rounded-lg bg-[#ede8e0] dark:bg-[#2a352c] font-bold text-[10px] cursor-pointer"
                      >
                        Update
                      </button>
                      <button
                        type="button"
                        onClick={() => openUpgradeModal(mod)}
                        className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px] cursor-pointer"
                      >
                        Upgrade
                      </button>
                      <button
                        type="button"
                        onClick={() => openReplaceModal(mod)}
                        className="px-2 py-1 rounded-lg bg-blue-600 text-white font-bold text-[10px] cursor-pointer"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        disabled={mod.protected}
                        onClick={() =>
                          mod.status === 'frozen'
                            ? (toggleLiveModuleFreeze(mod.id), showToast(`Unfroze ${mod.name}.`, 'success'))
                            : openFreezeModal(mod)
                        }
                        className={`px-2 py-1 rounded-lg font-bold text-[10px] ${
                          mod.protected
                            ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                            : mod.status === 'frozen'
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 cursor-pointer'
                            : 'bg-red-500/20 text-red-700 dark:text-red-300 cursor-pointer'
                        }`}
                      >
                        {mod.status === 'frozen' ? 'Unfreeze' : 'Freeze'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* AUDIT HISTORY VIEW */}
      {viewMode === 'audit' && (
        <div className="p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0] flex items-center gap-2">
              <History className="w-4 h-4 text-[#ca8a04]" /> Module Change Audit Log
            </h3>
            <span className="text-[11px] font-bold text-[#8a8a8a]">{moduleAuditLogs.length} events</span>
          </div>

          {moduleAuditLogs.length === 0 ? (
            <p className="text-xs text-[#8a8a8a] py-8 text-center">
              No module actions recorded yet. Update, upgrade, replace, freeze, or unfreeze any module to see its history here.
            </p>
          ) : (
            <div className="divide-y divide-[#ede8e0] dark:divide-[#2b362d]">
              {moduleAuditLogs.map(entry => (
                <div key={entry.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-lg bg-[#facc15]/20 text-[#854d0e] dark:text-[#fde047] font-black text-[10px] uppercase">
                        {entry.action}
                      </span>
                      <span className="font-extrabold text-xs text-[#2c332d] dark:text-[#f8f5f0]">
                        {entry.moduleName}
                      </span>
                      {entry.nextVersion && (
                        <span className="font-mono text-[10px] text-[#8a8a8a]">
                          {entry.previousVersion ? `${entry.previousVersion} → ` : ''}{entry.nextVersion}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#555e56] dark:text-[#c7c2b9]">{entry.summary}</p>
                  </div>
                  <div className="text-[10px] text-[#8a8a8a] whitespace-nowrap sm:text-right">
                    <div className="font-bold">{entry.performedBy}</div>
                    <div>{entry.timestamp}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODALS */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl bg-white dark:bg-[#212922] border-2 border-[#ca8a04] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-black text-[#2c332d] dark:text-[#f8f5f0]">
                {modal.type === 'update' && `Update Module`}
                {modal.type === 'upgrade' && `Upgrade Module Version`}
                {modal.type === 'replace' && `Replace Live Module`}
                {modal.type === 'freeze' && `Freeze Live Module`}
                {modal.type === 'create' && `Register New Live Module`}
              </h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="p-1.5 rounded-xl bg-[#f8f5f0] dark:bg-[#2a352c] text-[#6c756d] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modal.type === 'update' && (
              <form onSubmit={handleSaveUpdate} className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Module Name</label>
                  <input
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-semibold"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Version</label>
                    <input
                      value={editVersion}
                      onChange={e => setEditVersion(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Category</label>
                    <select
                      value={editCategory}
                      onChange={e => setEditCategory(e.target.value as LiveModuleCategory)}
                      className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-bold"
                    >
                      {Object.entries(CATEGORY_LABELS).map(([id, label]) => (
                        <option key={id} value={id}>{label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Endpoint / Component Ref</label>
                  <input
                    value={editEndpoint}
                    onChange={e => setEditEndpoint(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={editDesc}
                    onChange={e => setEditDesc(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1.5">Target Portals</label>
                  <div className="flex flex-wrap gap-2">
                    {PORTAL_OPTIONS.map(p => (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => togglePortalSelection(p.id)}
                        className={`px-3 py-1 rounded-xl border text-xs font-bold cursor-pointer transition ${
                          editPortals.includes(p.id) ? p.color : 'bg-transparent border-[#e2ddd4] dark:border-[#354337] text-[#8a8a8a]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Release / Update Notes</label>
                  <input
                    value={editReleaseNotes}
                    onChange={e => setEditReleaseNotes(e.target.value)}
                    placeholder="What changed in this update?"
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="px-4 py-2 rounded-xl bg-[#ede8e0] dark:bg-[#2a352c] text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#facc15] hover:bg-[#eab308] text-[#1a1400] text-xs font-black cursor-pointer"
                  >
                    Save Update
                  </button>
                </div>
              </form>
            )}

            {modal.type === 'upgrade' && (
              <form onSubmit={handleSaveUpgrade} className="space-y-4">
                <div className="p-3 rounded-2xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] flex items-center justify-between">
                  <div>
                    <div className="font-extrabold text-xs">{modal.mod.name}</div>
                    <div className="text-[10px] font-mono text-[#8a8a8a]">Current: {modal.mod.version}</div>
                  </div>
                  <div className="px-3 py-1 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono font-black text-xs">
                    → {bumpSemver(modal.mod.version, upgradeBump)}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(['patch', 'minor', 'major'] as const).map(b => (
                    <button
                      type="button"
                      key={b}
                      onClick={() => setUpgradeBump(b)}
                      className={`py-2.5 rounded-xl border text-xs font-black capitalize cursor-pointer transition ${
                        upgradeBump === b
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : 'bg-[#f8f5f0] dark:bg-[#1a211c] border-[#e2ddd4] dark:border-[#354337]'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Upgrade Changelog</label>
                  <textarea
                    rows={3}
                    value={upgradeNotes}
                    onChange={e => setUpgradeNotes(e.target.value)}
                    placeholder="Describe new features, performance improvements, or security fixes..."
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="px-4 py-2 rounded-xl bg-[#ede8e0] dark:bg-[#2a352c] text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                  >
                    Apply Upgrade
                  </button>
                </div>
              </form>
            )}

            {modal.type === 'replace' && (
              <form onSubmit={handleSaveReplace} className="space-y-3">
                <p className="text-xs text-[#6c756d] dark:text-[#b5b0a6]">
                  Replacing <strong>{modal.mod.name} ({modal.mod.code} · {modal.mod.version})</strong>. The previous identity will be preserved in audit history.
                </p>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">New Module Name</label>
                  <input
                    value={replaceName}
                    onChange={e => setReplaceName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-semibold"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">New Module Code</label>
                    <input
                      value={replaceCode}
                      onChange={e => setReplaceCode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-mono uppercase"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">New Version</label>
                    <input
                      value={replaceVersion}
                      onChange={e => setReplaceVersion(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-mono font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Replacement Endpoint / Handler</label>
                  <input
                    value={replaceEndpoint}
                    onChange={e => setReplaceEndpoint(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">New Description</label>
                  <textarea
                    rows={2}
                    value={replaceDesc}
                    onChange={e => setReplaceDesc(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Replacement Reason</label>
                  <input
                    value={replaceReason}
                    onChange={e => setReplaceReason(e.target.value)}
                    placeholder="Why is this module being replaced?"
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="px-4 py-2 rounded-xl bg-[#ede8e0] dark:bg-[#2a352c] text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black cursor-pointer"
                  >
                    Confirm Replace
                  </button>
                </div>
              </form>
            )}

            {modal.type === 'freeze' && (
              <form onSubmit={handleConfirmFreeze} className="space-y-4">
                <p className="text-xs text-[#6c756d] dark:text-[#b5b0a6] leading-relaxed">
                  Freezing <strong>{modal.mod.name}</strong> will immediately lock access for all non-Super-Admin portals ({modal.mod.targetPortals.join(', ')}) and show them your notice. No hotel data will be deleted.
                </p>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Freeze Notice (shown to users)</label>
                  <textarea
                    rows={3}
                    value={freezeReason}
                    onChange={e => setFreezeReason(e.target.value)}
                    placeholder="e.g., Temporarily paused for upgrade and security review."
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="px-4 py-2 rounded-xl bg-[#ede8e0] dark:bg-[#2a352c] text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black cursor-pointer"
                  >
                    Freeze Module
                  </button>
                </div>
              </form>
            )}

            {modal.type === 'create' && (
              <form onSubmit={handleCreateModule} className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Module Name</label>
                  <input
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    placeholder="e.g., Smart Keyless Door Engine"
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-semibold"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Code</label>
                    <input
                      value={createCode}
                      onChange={e => setCreateCode(e.target.value)}
                      placeholder="M2_SMART_KEY"
                      className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Version</label>
                    <input
                      value={editVersion}
                      onChange={e => setEditVersion(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-mono font-bold"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Category</label>
                    <select
                      value={editCategory}
                      onChange={e => setEditCategory(e.target.value as LiveModuleCategory)}
                      className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-bold"
                    >
                      {Object.entries(CATEGORY_LABELS).map(([id, label]) => (
                        <option key={id} value={id}>{label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Route Tab Key</label>
                    <input
                      value={createRouteTab}
                      onChange={e => setCreateRouteTab(e.target.value)}
                      placeholder="smart_keys"
                      className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Endpoint / Handler</label>
                  <input
                    value={editEndpoint}
                    onChange={e => setEditEndpoint(e.target.value)}
                    placeholder="SmartKeyService"
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={editDesc}
                    onChange={e => setEditDesc(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#1a211c] border border-[#e2ddd4] dark:border-[#354337] text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#8a8a8a] block mb-1.5">Target Portals</label>
                  <div className="flex flex-wrap gap-2">
                    {PORTAL_OPTIONS.map(p => (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => togglePortalSelection(p.id)}
                        className={`px-3 py-1 rounded-xl border text-xs font-bold cursor-pointer transition ${
                          editPortals.includes(p.id) ? p.color : 'bg-transparent border-[#e2ddd4] dark:border-[#354337] text-[#8a8a8a]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="px-4 py-2 rounded-xl bg-[#ede8e0] dark:bg-[#2a352c] text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#facc15] hover:bg-[#eab308] text-[#1a1400] text-xs font-black cursor-pointer"
                  >
                    Register Module
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
