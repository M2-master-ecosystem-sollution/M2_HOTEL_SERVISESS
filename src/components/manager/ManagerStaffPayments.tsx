import React, { useEffect, useMemo, useState } from 'react';
import {
  Wallet,
  FileSpreadsheet,
  FileDown,
  Plus,
  Trash2,
  CheckSquare,
  Square,
  Lock,
  Search,
  Users,
  Landmark,
  Columns3,
  AlertCircle
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { filterByHotelScope } from '../../utils/hotelMetrics';
import { useToast } from '../../context/ToastContext';
import { StaffMember } from '../../types';

interface StandardColumnDef {
  id: string;
  label: string;
  defaultSelected: boolean;
  bankPreset: boolean;
  getValue: (member: StaffMember, formatCurrency: (n: number) => string) => string;
}

interface CustomColumn {
  id: string;
  label: string;
  values: Record<string, string>; // staffId -> value
}

const STANDARD_COLUMNS: StandardColumnDef[] = [
  { id: 'name', label: 'Full Name', defaultSelected: true, bankPreset: true, getValue: m => m.name || '' },
  { id: 'role', label: 'Role', defaultSelected: true, bankPreset: false, getValue: m => m.role || m.category || '' },
  { id: 'phone', label: 'Phone Number', defaultSelected: false, bankPreset: false, getValue: m => m.phone || '' },
  { id: 'whatsapp', label: 'WhatsApp Number', defaultSelected: false, bankPreset: false, getValue: m => m.whatsapp || m.phone || '' },
  { id: 'email', label: 'Email', defaultSelected: false, bankPreset: false, getValue: m => m.email || '' },
  { id: 'nin', label: 'NIN', defaultSelected: true, bankPreset: false, getValue: m => m.nin || '' },
  { id: 'bvn', label: 'BVN', defaultSelected: true, bankPreset: true, getValue: m => m.bvn || '' },
  { id: 'accountNumber', label: 'Account Number', defaultSelected: true, bankPreset: true, getValue: m => m.accountNumber || '' },
  { id: 'bankName', label: 'Bank Name', defaultSelected: true, bankPreset: true, getValue: m => m.bankName || '' },
  { id: 'address', label: 'Address', defaultSelected: false, bankPreset: false, getValue: m => m.address || '' },
  { id: 'nextOfKinName', label: 'Next of Kin Name', defaultSelected: false, bankPreset: false, getValue: m => m.nextOfKinName || '' },
  { id: 'nextOfKinPhone', label: 'Next of Kin Phone', defaultSelected: false, bankPreset: false, getValue: m => m.nextOfKinPhone || '' },
  {
    id: 'monthlySalary',
    label: 'Monthly Salary',
    defaultSelected: true,
    bankPreset: true,
    getValue: (m, fmt) => fmt(m.monthlySalary || 0)
  }
];

function sanitizeFileSlug(text: string): string {
  return (text || 'hotel')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'hotel';
}

export const ManagerStaffPayments: React.FC = () => {
  const {
    authenticatedManager,
    branches,
    selectedBranch,
    staff,
    formatCurrency
  } = useApp();
  const { showToast } = useToast();

  // Strict Single-Hotel Isolation: Manager ONLY sees staff & bank details of their own hotel
  const scopedBranch =
    authenticatedManager?.branch ||
    (selectedBranch !== 'All Branches' ? selectedBranch : branches[0]?.name || 'M2 Grand Victoria (Lagos Island)');

  const customStorageKey = `m2_staff_payroll_custom_cols_v1_${sanitizeFileSlug(scopedBranch)}`;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedColumnIds, setSelectedColumnIds] = useState<string[]>(() =>
    STANDARD_COLUMNS.filter(c => c.defaultSelected).map(c => c.id)
  );
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([]);
  const [newColLabel, setNewColLabel] = useState('');
  const [customColumns, setCustomColumns] = useState<CustomColumn[]>(() => {
    try {
      const raw = localStorage.getItem(customStorageKey);
      return raw ? (JSON.parse(raw) as CustomColumn[]) : [];
    } catch {
      return [];
    }
  });

  // Reload custom columns if branch changes
  useEffect(() => {
    try {
      const raw = localStorage.getItem(customStorageKey);
      setCustomColumns(raw ? (JSON.parse(raw) as CustomColumn[]) : []);
    } catch {
      setCustomColumns([]);
    }
  }, [customStorageKey]);

  // Persist custom columns per hotel
  useEffect(() => {
    try {
      localStorage.setItem(customStorageKey, JSON.stringify(customColumns));
    } catch {
      // ignore storage errors
    }
  }, [customStorageKey, customColumns]);

  // Only staff belonging to Manager's own hotel
  const branchStaff = useMemo(
    () => filterByHotelScope(staff, scopedBranch),
    [staff, scopedBranch]
  );

  // Default all hotel staff rows as selected on initial load
  useEffect(() => {
    setSelectedStaffIds(prev => {
      const validExisting = prev.filter(id => branchStaff.some(s => s.id === id));
      if (validExisting.length === 0 && branchStaff.length > 0 && prev.length === 0) {
        return branchStaff.map(s => s.id);
      }
      return validExisting;
    });
  }, [branchStaff]);

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return branchStaff;
    return branchStaff.filter(m =>
      [
        m.name,
        m.role,
        m.phone,
        m.whatsapp,
        m.email,
        m.bankName,
        m.accountNumber,
        m.nin,
        m.bvn,
        m.address,
        m.nextOfKinName,
        m.nextOfKinPhone
      ]
        .filter(Boolean)
        .some(val => String(val).toLowerCase().includes(q))
    );
  }, [branchStaff, searchQuery]);

  const selectedStaffList = useMemo(
    () => branchStaff.filter(s => selectedStaffIds.includes(s.id)),
    [branchStaff, selectedStaffIds]
  );

  const allColumns = useMemo(
    () => [
      ...STANDARD_COLUMNS.map(c => ({ id: c.id, label: c.label, isCustom: false })),
      ...customColumns.map(c => ({ id: c.id, label: c.label, isCustom: true }))
    ],
    [customColumns]
  );

  const activeExportColumns = useMemo(
    () => allColumns.filter(col => selectedColumnIds.includes(col.id)),
    [allColumns, selectedColumnIds]
  );

  const totalSelectedSalary = useMemo(
    () => selectedStaffList.reduce((sum, s) => sum + (Number(s.monthlySalary) || 0), 0),
    [selectedStaffList]
  );

  const toggleColumn = (colId: string) => {
    setSelectedColumnIds(prev =>
      prev.includes(colId) ? prev.filter(id => id !== colId) : [...prev, colId]
    );
  };

  const toggleStaffRow = (staffId: string) => {
    setSelectedStaffIds(prev =>
      prev.includes(staffId) ? prev.filter(id => id !== staffId) : [...prev, staffId]
    );
  };

  const toggleAllVisibleStaff = () => {
    const visibleIds = filteredStaff.map(s => s.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every(id => selectedStaffIds.includes(id));
    if (allSelected) {
      setSelectedStaffIds(prev => prev.filter(id => !visibleIds.includes(id)));
    } else {
      setSelectedStaffIds(prev => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleAddCustomColumn = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newColLabel.trim();
    if (!label) return;
    const newId = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nextCol: CustomColumn = { id: newId, label, values: {} };
    setCustomColumns(prev => [...prev, nextCol]);
    setSelectedColumnIds(prev => [...prev, newId]);
    setNewColLabel('');
    showToast(`Added custom column "${label}" and selected it for download.`, 'success');
  };

  const handleUpdateCustomCell = (colId: string, staffId: string, value: string) => {
    setCustomColumns(prev =>
      prev.map(col =>
        col.id === colId
          ? { ...col, values: { ...col.values, [staffId]: value } }
          : col
      )
    );
  };

  const handleDeleteCustomColumn = (colId: string) => {
    const target = customColumns.find(c => c.id === colId);
    setCustomColumns(prev => prev.filter(c => c.id !== colId));
    setSelectedColumnIds(prev => prev.filter(id => id !== colId));
    if (target) {
      showToast(`Removed custom column "${target.label}".`, 'info');
    }
  };

  const getCellExportValue = (member: StaffMember, colId: string, isCustom: boolean): string => {
    if (isCustom) {
      const col = customColumns.find(c => c.id === colId);
      return col?.values[member.id] ?? '';
    }
    const def = STANDARD_COLUMNS.find(c => c.id === colId);
    if (!def) return '';
    return def.getValue(member, formatCurrency);
  };

  const buildExportMatrix = () => {
    const headers = ['S/N', ...activeExportColumns.map(c => c.label)];
    const rows = selectedStaffList.map((member, index) => [
      String(index + 1),
      ...activeExportColumns.map(col => getCellExportValue(member, col.id, col.isCustom))
    ]);
    return { headers, rows };
  };

  const validateBeforeDownload = (): boolean => {
    if (selectedStaffList.length === 0) {
      showToast('Please select at least one staff member to include in the download.', 'error');
      return false;
    }
    if (activeExportColumns.length === 0) {
      showToast('Please check at least one column box to include in the download.', 'error');
      return false;
    }
    return true;
  };

  const handleDownloadPDF = async () => {
    if (!validateBeforeDownload()) return;

    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable')
    ]);

    const { headers, rows } = buildExportMatrix();
    const doc = new jsPDF({
      orientation: activeExportColumns.length > 5 ? 'landscape' : 'portrait',
      unit: 'pt',
      format: 'a4'
    });

    const today = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    const preparedBy = authenticatedManager
      ? `${authenticatedManager.fullName} (${authenticatedManager.uid})`
      : 'Hotel Manager';

    // Top Header Banner
    doc.setFillColor(15, 118, 110); // Manager Teal
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), 72, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(`${scopedBranch} — Staff Salary Payment Schedule`, 32, 32);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Prepared by: ${preparedBy}   |   Date: ${today}   |   Selected Staff: ${selectedStaffList.length}`, 32, 52);

    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: 88,
      margin: { left: 24, right: 24 },
      styles: {
        fontSize: activeExportColumns.length > 9 ? 6.5 : activeExportColumns.length > 6 ? 7.5 : 8.5,
        cellPadding: 4,
        overflow: 'linebreak'
      },
      headStyles: {
        fillColor: [15, 118, 110],
        textColor: 255,
        fontStyle: 'bold'
      },
      alternateRowStyles: {
        fillColor: [244, 248, 247]
      }
    });

    const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 140;
    if (selectedColumnIds.includes('monthlySalary')) {
      doc.setTextColor(20, 40, 35);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text(
        `Total Monthly Salary (${selectedStaffList.length} Staff): ${formatCurrency(totalSelectedSalary)}`,
        24,
        Math.min(finalY + 24, doc.internal.pageSize.getHeight() - 28)
      );
    }

    const fileName = `${sanitizeFileSlug(scopedBranch)}-staff-salary-${new Date().toISOString().slice(0, 10)}.pdf`;
    doc.save(fileName);
    showToast(`Downloaded PDF schedule: ${fileName}`, 'success');
  };

  const handleDownloadExcel = async () => {
    if (!validateBeforeDownload()) return;

    const XLSX = await import('xlsx');

    const { headers } = buildExportMatrix();
    const today = new Date().toISOString().slice(0, 10);
    const preparedBy = authenticatedManager
      ? `${authenticatedManager.fullName} (${authenticatedManager.uid})`
      : 'Hotel Manager';

    const dataRows = selectedStaffList.map((member, idx) => [
      idx + 1,
      ...activeExportColumns.map(col => {
        if (!col.isCustom && col.id === 'monthlySalary') {
          return Number(member.monthlySalary) || 0;
        }
        return getCellExportValue(member, col.id, col.isCustom);
      })
    ]);

    const aoa: Array<Array<string | number>> = [
      [`${scopedBranch} — Staff Salary Payment Schedule`],
      [`Prepared By: ${preparedBy}`, `Generated Date: ${today}`, `Selected Staff: ${selectedStaffList.length}`],
      [],
      headers,
      ...dataRows
    ];

    if (selectedColumnIds.includes('monthlySalary')) {
      const salaryIdx = headers.indexOf('Monthly Salary');
      const totalRow: Array<string | number> = headers.map(() => '');
      totalRow[0] = 'TOTAL';
      if (salaryIdx >= 0) totalRow[salaryIdx] = totalSelectedSalary;
      aoa.push([]);
      aoa.push(totalRow);
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = headers.map((h, i) => {
      if (i === 0) return { wch: 6 };
      const maxLen = Math.max(
        h.length,
        ...dataRows.map(r => String(r[i] ?? '').length)
      );
      return { wch: Math.min(Math.max(maxLen + 3, 14), 38) };
    });

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Staff Salary Schedule');

    const fileName = `${sanitizeFileSlug(scopedBranch)}-staff-salary-${today}.xlsx`;
    XLSX.writeFile(wb, fileName);
    showToast(`Downloaded Excel schedule: ${fileName}`, 'success');
  };

  const applyBankPreset = () => {
    const preset = STANDARD_COLUMNS.filter(c => c.bankPreset).map(c => c.id);
    const customIds = customColumns.map(c => c.id);
    setSelectedColumnIds([...preset, ...customIds]);
  };

  const selectAllColumns = () => {
    setSelectedColumnIds(allColumns.map(c => c.id));
  };

  const clearAllColumns = () => {
    setSelectedColumnIds([]);
  };

  const allVisibleSelected =
    filteredStaff.length > 0 && filteredStaff.every(s => selectedStaffIds.includes(s.id));

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl p-5 sm:p-7 bg-gradient-to-br from-[#06211f] via-[#0b3d39] to-[#0f766e] border border-[#2dd4bf]/40 text-white shadow-xl">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[10px] font-extrabold uppercase tracking-wider">
                <Wallet className="w-3.5 h-3.5" />
                Staff Salary & Payroll Export
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/25 border border-white/20 text-[10px] font-bold">
                <Lock className="w-3 h-3 text-amber-300" />
                <span>{scopedBranch}</span>
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              Staff Account Details & Salary Schedule
            </h1>
            <p className="text-xs text-teal-100 leading-relaxed">
              Review account details of staff assigned to your hotel only, check the exact columns and staff rows you want, add custom columns (e.g. bonus, tax, deduction, narration), and download a clean <strong>PDF</strong> or <strong>Excel</strong> file for your bank or finance department.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={handleDownloadPDF}
              className="px-4 py-2.5 rounded-2xl bg-white hover:bg-teal-50 text-[#0f766e] text-xs font-extrabold shadow-lg flex items-center gap-2 cursor-pointer transition whitespace-nowrap"
            >
              <FileDown className="w-4 h-4 flex-shrink-0" />
              <span>Download PDF</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadExcel}
              className="px-4 py-2.5 rounded-2xl bg-[#facc15] hover:bg-[#eab308] text-[#1a1400] text-xs font-extrabold shadow-lg flex items-center gap-2 cursor-pointer transition whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 flex-shrink-0" />
              <span>Download Excel</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#313f34] shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a8a8a]">Hotel Staff</span>
            <Users className="w-4 h-4 text-[#0f766e]" />
          </div>
          <p className="text-2xl font-black text-[#2c332d] dark:text-white">{branchStaff.length}</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#313f34] shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a8a8a]">Selected Staff</span>
            <CheckSquare className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400">{selectedStaffList.length}</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#313f34] shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a8a8a]">Export Columns</span>
            <Columns3 className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-2xl font-black text-[#2c332d] dark:text-white">
            {activeExportColumns.length}
            <span className="text-xs font-semibold text-[#8a8a8a] ml-1">/ {allColumns.length}</span>
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#313f34] shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a8a8a]">Selected Payroll</span>
            <Landmark className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-lg sm:text-xl font-black text-[#0f766e] dark:text-[#5eead4] truncate">
            {formatCurrency(totalSelectedSalary)}
          </p>
        </div>
      </div>

      {/* Column Selection Checkboxes + Add Custom Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Column Picker */}
        <div className="lg:col-span-8 p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#313f34] shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#2c332d] dark:text-[#f8f5f0] flex items-center gap-2">
              <Columns3 className="w-4 h-4 text-[#0f766e]" />
              <span>Check Columns to Include in PDF / Excel</span>
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={applyBankPreset}
                className="px-2.5 py-1 rounded-lg bg-[#0f766e]/12 hover:bg-[#0f766e]/20 text-[#0f766e] dark:text-[#5eead4] text-[11px] font-bold cursor-pointer transition"
              >
                Bank Preset
              </button>
              <button
                type="button"
                onClick={selectAllColumns}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-bold cursor-pointer transition"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={clearAllColumns}
                className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 text-[11px] font-bold cursor-pointer transition"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {allColumns.map(col => {
              const checked = selectedColumnIds.includes(col.id);
              return (
                <label
                  key={col.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer select-none transition ${
                    checked
                      ? 'bg-[#0f766e] text-white border-[#0f766e] shadow-xs'
                      : 'bg-[#f8f5f0] dark:bg-[#151c17] text-[#3a423c] dark:text-[#c8d4ca] border-[#e2ddd4] dark:border-[#313f34]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleColumn(col.id)}
                    className="sr-only"
                  />
                  {checked ? <CheckSquare className="w-3.5 h-3.5 flex-shrink-0" /> : <Square className="w-3.5 h-3.5 flex-shrink-0 opacity-60" />}
                  <span>{col.label}</span>
                  {col.isCustom && (
                    <button
                      type="button"
                      onClick={e => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleDeleteCustomColumn(col.id);
                      }}
                      title={`Remove custom column ${col.label}`}
                      className="ml-0.5 p-0.5 rounded hover:bg-black/20 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </label>
              );
            })}
          </div>
        </div>

        {/* Add Custom Column Form */}
        <form
          onSubmit={handleAddCustomColumn}
          className="lg:col-span-4 p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#313f34] shadow-sm flex flex-col justify-between gap-3"
        >
          <div className="space-y-1">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#2c332d] dark:text-[#f8f5f0] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#0f766e]" />
              <span>Add Custom Column</span>
            </h2>
            <p className="text-[11px] text-[#7c847d] dark:text-[#a2afa4]">
              Add extra fields (e.g. Bonus, Tax, Deduction, Narration) and fill values directly in the table before downloading.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newColLabel}
              onChange={e => setNewColLabel(e.target.value)}
              placeholder="e.g. Bonus or Narration"
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#151c17] border border-[#e2ddd4] dark:border-[#313f34] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer flex-shrink-0 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </form>
      </div>

      {/* Staff Search + Full Payroll Table */}
      <div className="rounded-3xl bg-white dark:bg-[#1e2721] border border-[#e2ddd4] dark:border-[#313f34] shadow-md overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#ede8e0] dark:border-[#2c392f] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#8a8a8a] absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search staff name, bank, account no, NIN, BVN..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#151c17] border border-[#e2ddd4] dark:border-[#313f34] text-xs focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
            />
          </div>
          <div className="flex items-center gap-2 text-[11px] font-bold text-[#6e746f] dark:text-[#b2bfb4]">
            <span>Read-only account details · Ready for bank/finance export</span>
          </div>
        </div>

        {filteredStaff.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <AlertCircle className="w-8 h-8 mx-auto text-amber-500" />
            <p className="text-sm font-bold text-[#2c332d] dark:text-white">
              No staff records found for {scopedBranch}
            </p>
            <p className="text-xs text-[#8a8a8a]">
              When Reception and hotel staff upgrade their profile with bank account details, they appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse text-xs min-w-[1150px]">
              <thead>
                <tr className="bg-[#f4f1ea] dark:bg-[#141b16] border-b border-[#e2ddd4] dark:border-[#2c392f]">
                  <th className="p-3 sticky left-0 z-10 bg-[#f4f1ea] dark:bg-[#141b16] w-10">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleAllVisibleStaff}
                      aria-label="Select all staff"
                      className="w-4 h-4 accent-[#0f766e] cursor-pointer"
                    />
                  </th>
                  {STANDARD_COLUMNS.map(col => {
                    const checked = selectedColumnIds.includes(col.id);
                    return (
                      <th
                        key={col.id}
                        className={`p-3 font-extrabold text-[10px] uppercase tracking-wider whitespace-nowrap ${
                          checked ? 'text-[#0f766e] dark:text-[#5eead4]' : 'text-[#8a8a8a] opacity-70'
                        }`}
                      >
                        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleColumn(col.id)}
                            className="w-3.5 h-3.5 accent-[#0f766e] cursor-pointer"
                          />
                          <span>{col.label}</span>
                        </label>
                      </th>
                    );
                  })}
                  {customColumns.map(col => {
                    const checked = selectedColumnIds.includes(col.id);
                    return (
                      <th
                        key={col.id}
                        className={`p-3 font-extrabold text-[10px] uppercase tracking-wider whitespace-nowrap bg-teal-50/70 dark:bg-teal-950/30 ${
                          checked ? 'text-[#0f766e] dark:text-[#5eead4]' : 'text-[#8a8a8a] opacity-70'
                        }`}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleColumn(col.id)}
                            className="w-3.5 h-3.5 accent-[#0f766e] cursor-pointer"
                          />
                          <span>{col.label}</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomColumn(col.id)}
                            title={`Delete column ${col.label}`}
                            className="text-red-500 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ede8e0] dark:divide-[#27332a]">
                {filteredStaff.map(member => {
                  const rowChecked = selectedStaffIds.includes(member.id);
                  return (
                    <tr
                      key={member.id}
                      className={`transition ${
                        rowChecked
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/15'
                          : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      <td className="p-3 sticky left-0 z-10 bg-white dark:bg-[#1e2721]">
                        <input
                          type="checkbox"
                          checked={rowChecked}
                          onChange={() => toggleStaffRow(member.id)}
                          aria-label={`Select ${member.name}`}
                          className="w-4 h-4 accent-[#0f766e] cursor-pointer"
                        />
                      </td>
                      <td className="p-3 font-bold text-[#1f2922] dark:text-white whitespace-nowrap">
                        {member.name}
                      </td>
                      <td className="p-3 text-[#5b635c] dark:text-[#b2bfb4] whitespace-nowrap">
                        {member.role || member.category}
                      </td>
                      <td className="p-3 font-mono whitespace-nowrap">{member.phone || '—'}</td>
                      <td className="p-3 font-mono whitespace-nowrap">{member.whatsapp || member.phone || '—'}</td>
                      <td className="p-3 whitespace-nowrap">{member.email || '—'}</td>
                      <td className="p-3 font-mono whitespace-nowrap">{member.nin || '—'}</td>
                      <td className="p-3 font-mono whitespace-nowrap">{member.bvn || '—'}</td>
                      <td className="p-3 font-mono font-bold text-[#0f766e] dark:text-[#5eead4] whitespace-nowrap">
                        {member.accountNumber || '—'}
                      </td>
                      <td className="p-3 font-semibold whitespace-nowrap">{member.bankName || '—'}</td>
                      <td className="p-3 max-w-[200px] truncate" title={member.address || ''}>
                        {member.address || '—'}
                      </td>
                      <td className="p-3 whitespace-nowrap">{member.nextOfKinName || '—'}</td>
                      <td className="p-3 font-mono whitespace-nowrap">{member.nextOfKinPhone || '—'}</td>
                      <td className="p-3 font-mono font-extrabold text-[#2c5530] dark:text-[#86efac] whitespace-nowrap">
                        {formatCurrency(member.monthlySalary || 0)}
                      </td>
                      {customColumns.map(col => (
                        <td key={col.id} className="p-2 bg-teal-50/40 dark:bg-teal-950/20 min-w-[140px]">
                          <input
                            type="text"
                            value={col.values[member.id] ?? ''}
                            onChange={e => handleUpdateCustomCell(col.id, member.id, e.target.value)}
                            placeholder={`Enter ${col.label}...`}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#141c17] border border-[#cbd5d1] dark:border-[#2e443b] text-xs focus:outline-none focus:ring-1 focus:ring-[#0f766e]"
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
