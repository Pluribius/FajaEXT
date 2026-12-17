'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2, CreditCard, Lock, Unlock, RotateCcw, Loader2,
  DollarSign, ChevronLeft, ChevronRight, ArrowUp, ArrowDown, ArrowUpDown, XCircle, Pencil, X
} from 'lucide-react';
import { AppUser, PaymentBatch, formatIdNumber } from '@/lib/types';
import { MultiBatchFilter, matchesBatchFilter } from './MultiBatchFilter';

type PaymentState = 'unassigned' | 'pending' | 'pending_review' | 'approved' | 'rejected';

interface FeeRecord {
  id: string;
  payment_state: PaymentState;
  allow_unverified_payment?: boolean;
  reference_code?: string | null;
  payment_method?: 'pago_movil' | 'zelle' | null;
  payment_date?: string | null;
  confirmed_at?: string | null;
}

const PAGE_SIZE = 25;

// Helper to establish priority for status sorting
function getStatusPriority(state?: string) {
  switch (state) {
    case 'pending': return 1;        // Por Pagar
    case 'unassigned': return 2;     // Sin Asignar
    case 'pending_review': return 3; // En Revisión
    case 'rejected': return 4;       // Rechazado
    default: return 5;
  }
}

function getSpanishPaymentFlag(state?: string) {
  switch (state) {
    case 'pending':
      return { label: 'por pagar', cls: 'bg-blue-50 text-blue-800 border border-blue-200' };
    case 'pending_review':
      return { label: 'en revision', cls: 'bg-amber-50 text-amber-800 border border-amber-200' };
    case 'approved':
      return { label: 'realizado', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' };
    case 'rejected':
      return { label: 'rechazado', cls: 'bg-red-50 text-red-800 border border-red-200' };
    default:
      return { label: 'sin asignar', cls: 'bg-slate-100 text-slate-600 border border-slate-200' };
  }
}

function getRowColor(state?: string) {
  switch (state) {
    case 'pending': return 'border-l-4 border-l-blue-500';
    case 'pending_review': return 'border-l-4 border-l-amber-400';
    default: return 'border-l-4 border-l-transparent';
  }
}

function renderFlag(method?: string | null) {
  if (method === 'pago_movil') return <span title="Pago Móvil (VES)" className="text-lg leading-none">🇻🇪</span>;
  if (method === 'zelle') return <span title="Zelle (USD)" className="text-lg leading-none">🇺🇸</span>;
  return <span className="text-slate-300">—</span>;
}

function formatDate(dateString?: string | null) {
  if (!dateString) return '—';
  const d = new Date(dateString);
  if (dateString.length === 10) d.setUTCHours(12, 0, 0);
  return d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' });
}

interface TransfersTabProps {
  users: AppUser[];
  adminId?: string;
  batches?: PaymentBatch[];
}

type SortOption =
  | 'name-asc' | 'name-desc'
  | 'date-desc' | 'date-asc'
  | 'id-asc' | 'id-desc'
  | 'status-asc' | 'status-desc';

export const TransfersTab: React.FC<TransfersTabProps> = ({ users, adminId, batches = [] }) => {
  const [feeRecords, setFeeRecords] = useState<Record<string, FeeRecord>>({});
  const [feeSearch, setFeeSearch] = useState('');
  const [selectedBatches, setSelectedBatches] = useState<string[]>([]);
  const [feeSort, setFeeSort] = useState<SortOption>('name-asc');
  const [confirmedSort, setConfirmedSort] = useState<SortOption>('date-desc');

  const [processingIds, setProcessingIds] = useState<Record<string, boolean>>({});

  const [pendingPage, setPendingPage] = useState(1);
  const [approvedPage, setApprovedPage] = useState(1);

  const [editingPayment, setEditingPayment] = useState<{
    userId: string;
    fullName: string;
    reference_code: string;
    payment_method: 'pago_movil' | 'zelle' | '';
    payment_date: string;
  } | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    const q = feeSearch.trim().toLowerCase();
    return users.filter(
      (u) =>
        (!q ||
          u.fullName.toLowerCase().includes(q) ||
          u.idNumber.toLowerCase().includes(q) ||
          formatIdNumber(u).toLowerCase().includes(q)) &&
        matchesBatchFilter(u.batchId, selectedBatches)
    );
  }, [users, feeSearch, selectedBatches]);

  useEffect(() => {
    setPendingPage(1);
    setApprovedPage(1);
  }, [feeSearch, selectedBatches, feeSort, confirmedSort]);

  const pendingAndReviewUsers = useMemo(() => {
    return filteredUsers
      .filter(u => feeRecords[u.id]?.payment_state !== 'approved')
      .sort((a, b) => {
        const recA = feeRecords[a.id];
        const recB = feeRecords[b.id];
        switch (feeSort) {
          case 'name-asc': return a.fullName.localeCompare(b.fullName, 'es');
          case 'name-desc': return b.fullName.localeCompare(a.fullName, 'es');
          case 'date-desc': return (b.createdAt || '').localeCompare(a.createdAt || '');
          case 'date-asc': return (a.createdAt || '').localeCompare(b.createdAt || '');
          case 'id-asc': return (parseInt(a.idNumber.replace(/\D/g, ''), 10) || 0) - (parseInt(b.idNumber.replace(/\D/g, ''), 10) || 0);
          case 'id-desc': return (parseInt(b.idNumber.replace(/\D/g, ''), 10) || 0) - (parseInt(a.idNumber.replace(/\D/g, ''), 10) || 0);
          case 'status-asc': return getStatusPriority(recA?.payment_state) - getStatusPriority(recB?.payment_state);
          case 'status-desc': return getStatusPriority(recB?.payment_state) - getStatusPriority(recA?.payment_state);
          default: return 0;
        }
      });
  }, [filteredUsers, feeRecords, feeSort]);

  const approvedUsers = useMemo(() => {
    return filteredUsers
      .filter(u => feeRecords[u.id]?.payment_state === 'approved')
      .sort((a, b) => {
        const recA = feeRecords[a.id];
        const recB = feeRecords[b.id];
        switch (confirmedSort) {
          case 'name-asc': return a.fullName.localeCompare(b.fullName, 'es');
          case 'name-desc': return b.fullName.localeCompare(a.fullName, 'es');
          case 'date-desc': return (recB?.confirmed_at || '').localeCompare(recA?.confirmed_at || '');
          case 'date-asc': return (recA?.confirmed_at || '').localeCompare(recB?.confirmed_at || '');
          case 'id-asc': return (parseInt(a.idNumber.replace(/\D/g, ''), 10) || 0) - (parseInt(b.idNumber.replace(/\D/g, ''), 10) || 0);
          case 'id-desc': return (parseInt(b.idNumber.replace(/\D/g, ''), 10) || 0) - (parseInt(a.idNumber.replace(/\D/g, ''), 10) || 0);
          default: return 0;
        }
      });
  }, [filteredUsers, feeRecords, confirmedSort]);

  const pendingTotalPages = Math.ceil(pendingAndReviewUsers.length / PAGE_SIZE);
  const paginatedPending = pendingAndReviewUsers.slice((pendingPage - 1) * PAGE_SIZE, pendingPage * PAGE_SIZE);

  const approvedTotalPages = Math.ceil(approvedUsers.length / PAGE_SIZE);
  const paginatedApproved = approvedUsers.slice((approvedPage - 1) * PAGE_SIZE, approvedPage * PAGE_SIZE);

  const loadFeeRecords = async () => {
    try {
      const feeRes = await fetch('/api/admin/fee-payments', { cache: 'no-store' });
      if (feeRes.ok) {
        const feeJson = await feeRes.json();
        const map: Record<string, FeeRecord> = {};
        (feeJson.records || []).forEach((r: FeeRecord) => {
          map[r.id] = r;
        });
        setFeeRecords(map);
      }
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    loadFeeRecords();
  }, []);

  const handleClearPayment = async (userId: string) => {
    if (!confirm('¿Estás seguro de anular este pago? Se borrarán los datos de la transferencia del usuario.')) return;

    setProcessingIds(prev => ({ ...prev, [userId]: true }));
    try {
      await fetch('/api/admin/fee-payments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, paymentState: 'unassigned' }), // Reverts to unassigned
      });
      await loadFeeRecords();
    } finally {
      setProcessingIds(prev => ({ ...prev, [userId]: false }));
    }
  };

  const openEditPayment = (u: AppUser) => {
    const rec = feeRecords[u.id];
    setEditError(null);
    setEditingPayment({
      userId: u.id,
      fullName: u.fullName,
      reference_code: rec?.reference_code || u.reference_code || '',
      payment_method: rec?.payment_method || '',
      payment_date: rec?.payment_date ? String(rec.payment_date).slice(0, 10) : '',
    });
  };

  const handleSavePaymentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;
    setEditError(null);
    setIsSavingEdit(true);
    try {
      const res = await fetch('/api/admin/fee-payments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: editingPayment.userId,
          reference_code: editingPayment.reference_code.trim() || null,
          payment_method: editingPayment.payment_method || null,
          payment_date: editingPayment.payment_date || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setEditError(json.error || 'Error al actualizar los datos del pago.');
        return;
      }
      if (json.record) {
        setFeeRecords((prev) => ({ ...prev, [editingPayment.userId]: json.record }));
      }
      await loadFeeRecords();
      setEditingPayment(null);
    } catch (err: any) {
      setEditError(err?.message || 'Error de conexión al guardar.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleToggleOverride = async (userId: string, allow: boolean) => {
    setFeeRecords(prev => ({
      ...prev,
      [userId]: { ...prev[userId], allow_unverified_payment: allow }
    }));

    await fetch('/api/admin/fee-payments', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, allowUnverifiedPayment: allow }),
    });
    await loadFeeRecords();
  };

  const handleConfirmPayment = async (userId: string) => {
    setProcessingIds(prev => ({ ...prev, [userId]: true }));
    try {
      await fetch('/api/admin/fee-payments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, paymentState: 'approved', confirmedBy: adminId }),
      });
      await loadFeeRecords();
    } finally {
      setProcessingIds(prev => ({ ...prev, [userId]: false }));
    }
  };

  const handleRevertPayment = async (userId: string) => {
    if (!confirm('¿Estás seguro de revertir este pago a "En Revisión"?')) return;
    setProcessingIds(prev => ({ ...prev, [userId]: true }));
    try {
      await fetch('/api/admin/fee-payments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, paymentState: 'pending_review' }),
      });
      await loadFeeRecords();
    } finally {
      setProcessingIds(prev => ({ ...prev, [userId]: false }));
    }
  };

  const handleSortClick = (column: 'name' | 'id' | 'date' | 'status') => {
    if (column === 'name') setFeeSort(prev => prev === 'name-asc' ? 'name-desc' : 'name-asc');
    if (column === 'id') setFeeSort(prev => prev === 'id-asc' ? 'id-desc' : 'id-asc');
    if (column === 'date') setFeeSort(prev => prev === 'date-desc' ? 'date-asc' : 'date-desc');
    if (column === 'status') setFeeSort(prev => prev === 'status-asc' ? 'status-desc' : 'status-asc');
  };

  const handleConfirmedSortClick = (column: 'name' | 'id' | 'date') => {
    if (column === 'name') setConfirmedSort(prev => prev === 'name-asc' ? 'name-desc' : 'name-asc');
    if (column === 'id') setConfirmedSort(prev => prev === 'id-asc' ? 'id-desc' : 'id-asc');
    if (column === 'date') setConfirmedSort(prev => prev === 'date-desc' ? 'date-asc' : 'date-desc');
  };

  const totalRecaudado = approvedUsers.length * 30;

  const renderPagination = (currentPage: number, totalPages: number, onPageChange: (p: number) => void, totalRecords: number) => {
    if (totalPages <= 1) return null;
    const startRecord = (currentPage - 1) * PAGE_SIZE + 1;
    const endRecord = Math.min(currentPage * PAGE_SIZE, totalRecords);

    return (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 border-t border-slate-200 bg-slate-50/50">
        <span className="text-[11px] text-slate-500 font-medium">
          Mostrando <span className="font-bold text-slate-700">{startRecord}</span>–<span className="font-bold text-slate-700">{endRecord}</span> de <span className="font-bold text-slate-700">{totalRecords}</span> registros
        </span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="min-h-[32px] px-2 py-1 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
              if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                return (
                  <button
                    key={page}
                    onClick={() => onPageChange(page)}
                    className={`min-w-[32px] min-h-[32px] px-2 py-1 rounded-lg text-xs font-bold transition-colors ${currentPage === page
                      ? 'bg-[#0e1b29] text-white border border-[#0e1b29]'
                      : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-50'
                      }`}
                  >
                    {page}
                  </button>
                );
              }
              if (page === currentPage - 2 || page === currentPage + 2) {
                return <span key={page} className="text-slate-400 px-1">...</span>;
              }
              return null;
            })}
          </div>

          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="min-h-[32px] px-2 py-1 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 text-slate-900 pb-10">

      {/* SECTION 1: PENDING & IN REVIEW */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-visible">
        <div className="p-3 sm:p-4 border-b border-slate-200 bg-slate-50/70 rounded-t-xl space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5 min-w-0">
              <CreditCard className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="truncate">Pagos Pendientes / En Revisión</span>
            </div>
            <span className="text-[11px] font-mono font-bold text-slate-600 tabular-nums bg-slate-200/80 px-2 py-0.5 rounded-full shrink-0">
              {pendingAndReviewUsers.length}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={feeSearch}
              onChange={(e) => setFeeSearch(e.target.value)}
              placeholder="Buscar nombre o cédula..."
              className="min-h-[38px] w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
            <MultiBatchFilter
              batches={batches}
              selectedBatches={selectedBatches}
              onChange={setSelectedBatches}
              className="w-full"
              buttonClassName="w-full min-h-[38px] bg-white"
            />
            <select
              value={feeSort}
              onChange={(e) => setFeeSort(e.target.value as SortOption)}
              className="min-h-[38px] w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800"
            >
              <option value="name-asc">Nombre: A → Z</option>
              <option value="name-desc">Nombre: Z → A</option>
              <option value="date-desc">Registro: Más recientes</option>
              <option value="date-asc">Registro: Más antiguos</option>
              <option value="id-asc">Cédula: Menor</option>
              <option value="id-desc">Cédula: Mayor</option>
              <option value="status-asc">Estado: Pendiente → Rechazado</option>
              <option value="status-desc">Estado: Rechazado → Pendiente</option>
            </select>
          </div>
        </div>

        {/* Desktop Pending Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0e1b29] text-slate-100 uppercase tracking-wider text-[11px]">
                <th className="py-2.5 px-3 w-12 text-center">Moneda</th>

                <th onClick={() => handleSortClick('name')} className="py-2.5 px-3 cursor-pointer hover:bg-slate-800 transition-colors group">
                  <div className="flex items-center gap-1.5">
                    Usuario
                    {feeSort === 'name-asc' ? <ArrowUp className="w-3 h-3 text-indigo-400" /> :
                      feeSort === 'name-desc' ? <ArrowDown className="w-3 h-3 text-indigo-400" /> :
                        <ArrowUpDown className="w-3 h-3 text-slate-500 group-hover:text-slate-300" />}
                  </div>
                </th>

                <th onClick={() => handleSortClick('id')} className="py-2.5 px-3 cursor-pointer hover:bg-slate-800 transition-colors group">
                  <div className="flex items-center gap-1.5">
                    Cédula
                    {feeSort === 'id-asc' ? <ArrowUp className="w-3 h-3 text-indigo-400" /> :
                      feeSort === 'id-desc' ? <ArrowDown className="w-3 h-3 text-indigo-400" /> :
                        <ArrowUpDown className="w-3 h-3 text-slate-500 group-hover:text-slate-300" />}
                  </div>
                </th>

                <th onClick={() => handleSortClick('date')} className="py-2.5 px-3 cursor-pointer hover:bg-slate-800 transition-colors group">
                  <div className="flex items-center gap-1.5">
                    Registro
                    {feeSort === 'date-desc' ? <ArrowDown className="w-3 h-3 text-indigo-400" /> :
                      feeSort === 'date-asc' ? <ArrowUp className="w-3 h-3 text-indigo-400" /> :
                        <ArrowUpDown className="w-3 h-3 text-slate-500 group-hover:text-slate-300" />}
                  </div>
                </th>

                <th onClick={() => handleSortClick('status')} className="py-2.5 px-3 cursor-pointer hover:bg-slate-800 transition-colors group">
                  <div className="flex items-center gap-1.5">
                    Estado
                    {feeSort === 'status-asc' ? <ArrowUp className="w-3 h-3 text-indigo-400" /> :
                      feeSort === 'status-desc' ? <ArrowDown className="w-3 h-3 text-indigo-400" /> :
                        <ArrowUpDown className="w-3 h-3 text-slate-500 group-hover:text-slate-300" />}
                  </div>
                </th>

                <th className="py-2.5 px-3">Código / Recibo</th>
                <th className="py-2.5 px-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {paginatedPending.map((u) => {
                const rec = feeRecords[u.id];
                const state = rec?.payment_state || 'unassigned';
                const flag = getSpanishPaymentFlag(state);
                const isOverridden = rec?.allow_unverified_payment ?? u.allowUnverifiedPayment;
                const isProcessing = processingIds[u.id];

                return (
                  <tr key={u.id} className={`hover:bg-slate-50 transition-colors ${getRowColor(state)}`}>
                    <td className="py-2.5 px-3 text-center align-middle">
                      {renderFlag(rec?.payment_method)}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900 max-w-[180px] truncate align-middle">
                      {u.fullName}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap align-middle">
                      {formatIdNumber(u)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap align-middle text-[11px]">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="py-2.5 px-3 align-middle">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${flag.cls}`}>
                        {flag.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600 tabular-nums text-[11px] align-middle">
                      {rec?.reference_code || '—'}
                    </td>
                    <td className="py-2.5 px-3 align-middle">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => openEditPayment(u)}
                          title="Editar datos de transferencia"
                          className="min-h-[32px] px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleClearPayment(u.id)}
                          title="Anular Pago (Borrar datos de transferencia)"
                          className="min-h-[32px] px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                        >
                          {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                          <span>Anular</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleOverride(u.id, !isOverridden)}
                          title={isOverridden ? "Bloquear acceso al pago" : "Habilitar pago (Override)"}
                          className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap border transition-colors ${isOverridden
                            ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                            }`}
                        >
                          {isOverridden ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                          <span>{isOverridden ? 'Desbloqueado' : 'Bloqueado'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleConfirmPayment(u.id)}
                          className="min-h-[32px] w-[100px] flex justify-center items-center px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-[11px] font-bold gap-1 cursor-pointer whitespace-nowrap"
                        >
                          {isProcessing ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                          <span>Confirmar</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {pendingAndReviewUsers.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No hay pagos pendientes.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Pending Cards */}
        <div className="md:hidden divide-y divide-slate-200">
          {paginatedPending.map((u) => {
            const rec = feeRecords[u.id];
            const state = rec?.payment_state || 'unassigned';
            const flag = getSpanishPaymentFlag(state);
            const isOverridden = rec?.allow_unverified_payment ?? u.allowUnverifiedPayment;
            const isProcessing = processingIds[u.id];

            return (
              <div key={u.id} className={`p-3 space-y-2 bg-white ${getRowColor(state)}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-slate-900 text-sm leading-tight truncate flex items-center gap-1.5">
                      {renderFlag(rec?.payment_method)} {u.fullName}
                    </div>
                    <div className="font-mono text-[11px] text-slate-600 tabular-nums mt-0.5">
                      {formatIdNumber(u)} • {formatDate(u.createdAt)}
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 whitespace-nowrap ${flag.cls}`}>
                    {flag.label}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1.5">
                  <span className="text-slate-500 font-semibold uppercase tracking-wide">Código</span>
                  <span className="font-mono text-slate-700 tabular-nums font-bold truncate">
                    {rec?.reference_code || '—'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => openEditPayment(u)}
                    className="min-h-[38px] px-2 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Editar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleOverride(u.id, !isOverridden)}
                    className={`min-h-[38px] px-1 py-1.5 rounded-lg text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer border ${isOverridden ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                  >
                    {isOverridden ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                    <span>{isOverridden ? 'Desbloqueado' : 'Bloqueado'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleClearPayment(u.id)}
                    className="min-h-[38px] px-1 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-lg text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {isProcessing ? <Loader2 className="w-3 h-3 animate-spin" /> : <XCircle className="w-3 h-3" />}
                    <span>Anular</span>
                  </button>

                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleConfirmPayment(u.id)}
                    className="min-h-[38px] px-1 py-1.5 bg-emerald-600 text-white rounded-lg text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {isProcessing ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                    <span>Confirmar</span>
                  </button>
                </div>
              </div>
            );
          })}
          {pendingAndReviewUsers.length === 0 && (
            <div className="py-10 px-4 text-center text-xs text-slate-400">
              No hay pagos pendientes.
            </div>
          )}
        </div>

        {renderPagination(pendingPage, pendingTotalPages, setPendingPage, pendingAndReviewUsers.length)}
      </div>

      {/* SECTION 2: CONFIRMED PAYMENTS */}
      <div className="bg-white rounded-xl border border-emerald-200 shadow-sm overflow-visible mt-8">
        <div className="p-3 sm:p-4 border-b border-emerald-200 bg-emerald-50/50 rounded-t-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs sm:text-sm font-bold text-emerald-900 flex items-center gap-1.5 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="truncate">Historial de Pagos Confirmados</span>
            </div>
            <p className="text-[11px] text-emerald-700 mt-0.5">Usuarios que han completado la tarifa de procesamiento.</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg shadow-sm flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-200" />
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-emerald-200 leading-none">Total Recaudado</span>
                <span className="text-sm font-black tabular-nums leading-tight">${totalRecaudado.toFixed(2)}</span>
              </div>
            </div>

            <select
              value={confirmedSort}
              onChange={(e) => setConfirmedSort(e.target.value as SortOption)}
              className="min-h-[38px] px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-semibold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="date-desc">Verificación: Reciente</option>
              <option value="date-asc">Verificación: Antigua</option>
              <option value="name-asc">Nombre: A → Z</option>
              <option value="name-desc">Nombre: Z → A</option>
              <option value="id-asc">Cédula: Menor</option>
              <option value="id-desc">Cédula: Mayor</option>
            </select>
          </div>
        </div>

        {/* Desktop Confirmed Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-emerald-900 text-emerald-50 uppercase tracking-wider text-[11px]">
                <th className="py-2.5 px-3 w-12 text-center">Moneda</th>

                <th onClick={() => handleConfirmedSortClick('name')} className="py-2.5 px-3 cursor-pointer hover:bg-emerald-800 transition-colors group">
                  <div className="flex items-center gap-1.5">
                    Usuario
                    {confirmedSort === 'name-asc' ? <ArrowUp className="w-3 h-3 text-emerald-300" /> :
                      confirmedSort === 'name-desc' ? <ArrowDown className="w-3 h-3 text-emerald-300" /> :
                        <ArrowUpDown className="w-3 h-3 text-emerald-600 group-hover:text-emerald-400" />}
                  </div>
                </th>

                <th onClick={() => handleConfirmedSortClick('id')} className="py-2.5 px-3 cursor-pointer hover:bg-emerald-800 transition-colors group">
                  <div className="flex items-center gap-1.5">
                    Cédula
                    {confirmedSort === 'id-asc' ? <ArrowUp className="w-3 h-3 text-emerald-300" /> :
                      confirmedSort === 'id-desc' ? <ArrowDown className="w-3 h-3 text-emerald-300" /> :
                        <ArrowUpDown className="w-3 h-3 text-emerald-600 group-hover:text-emerald-400" />}
                  </div>
                </th>

                <th className="py-2.5 px-3">Fecha Pago</th>

                <th onClick={() => handleConfirmedSortClick('date')} className="py-2.5 px-3 cursor-pointer hover:bg-emerald-800 transition-colors group">
                  <div className="flex items-center gap-1.5">
                    F. Verificado
                    {confirmedSort === 'date-desc' ? <ArrowDown className="w-3 h-3 text-emerald-300" /> :
                      confirmedSort === 'date-asc' ? <ArrowUp className="w-3 h-3 text-emerald-300" /> :
                        <ArrowUpDown className="w-3 h-3 text-emerald-600 group-hover:text-emerald-400" />}
                  </div>
                </th>

                <th className="py-2.5 px-3">Referencia</th>
                <th className="py-2.5 px-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-100 bg-emerald-50/10">
              {paginatedApproved.map((u) => {
                const rec = feeRecords[u.id];
                const isProcessing = processingIds[u.id];

                return (
                  <tr key={u.id} className="hover:bg-emerald-50/50 transition-colors">
                    <td className="py-2.5 px-3 text-center align-middle">
                      {renderFlag(rec?.payment_method)}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900 max-w-[180px] truncate align-middle">
                      {u.fullName}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap align-middle">
                      {formatIdNumber(u)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap align-middle">
                      {formatDate(rec?.payment_date)}
                    </td>
                    <td className="py-2.5 px-3 text-emerald-700 font-semibold whitespace-nowrap align-middle">
                      {formatDate(rec?.confirmed_at)}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600 tabular-nums text-[11px] align-middle">
                      {rec?.reference_code || '—'}
                    </td>
                    <td className="py-2.5 px-3 align-middle text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => openEditPayment(u)}
                          title="Editar datos de transferencia"
                          className="min-h-[32px] px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors disabled:opacity-50"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleRevertPayment(u.id)}
                          title="Revertir a En Revisión"
                          className="min-h-[32px] px-2.5 py-1 bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors disabled:opacity-50"
                        >
                          {isProcessing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />}
                          <span>Revertir</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {approvedUsers.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-emerald-700/50">
                    Aún no hay pagos confirmados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Confirmed Cards */}
        <div className="md:hidden divide-y divide-emerald-100 bg-emerald-50/10">
          {paginatedApproved.map((u) => {
            const rec = feeRecords[u.id];
            const isProcessing = processingIds[u.id];

            return (
              <div key={u.id} className="p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-slate-900 text-sm leading-tight truncate flex items-center gap-1.5">
                      {renderFlag(rec?.payment_method)} {u.fullName}
                    </div>
                    <div className="font-mono text-[11px] text-slate-600 tabular-nums mt-0.5">
                      {formatIdNumber(u)}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 whitespace-nowrap bg-emerald-100 text-emerald-800 border border-emerald-200">
                    realizado
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] bg-white border border-emerald-100 rounded-lg p-2.5">
                  <div>
                    <span className="text-slate-500 font-semibold uppercase block text-[9px]">Ref</span>
                    <span className="font-mono text-slate-700 font-bold truncate block">{rec?.reference_code || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-semibold uppercase block text-[9px]">F. Verificación</span>
                    <span className="text-emerald-700 font-bold block">{formatDate(rec?.confirmed_at)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => openEditPayment(u)}
                    className="min-h-[38px] px-2 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleRevertPayment(u.id)}
                    className="min-h-[38px] px-2 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                    <span>Revertir</span>
                  </button>
                </div>
              </div>
            );
          })}
          {approvedUsers.length === 0 && (
            <div className="py-10 px-4 text-center text-xs text-emerald-700/50">
              Aún no hay pagos confirmados.
            </div>
          )}
        </div>

        {renderPagination(approvedPage, approvedTotalPages, setApprovedPage, approvedUsers.length)}
      </div>

      {/* EDIT PAYMENT MODAL */}
      {editingPayment && (
        <div className="fixed inset-0 z-[170] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-[#0e1b29] text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Pencil className="w-4 h-4 text-[#d9251d] shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold truncate">Editar Pago</h3>
                  <p className="text-[11px] text-slate-300 truncate">{editingPayment.fullName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingPayment(null)}
                className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePaymentEdit} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-5 overflow-y-auto space-y-4 text-xs">
                {editError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 font-semibold">
                    {editError}
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1.5">
                    Código / Recibo de Transferencia
                  </label>
                  <input
                    type="text"
                    value={editingPayment.reference_code}
                    onChange={(e) =>
                      setEditingPayment((prev) => prev ? { ...prev, reference_code: e.target.value } : null)
                    }
                    placeholder="Ej. 12345678"
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1.5">
                    Tipo de Transferencia
                  </label>
                  <select
                    value={editingPayment.payment_method}
                    onChange={(e) =>
                      setEditingPayment((prev) =>
                        prev ? { ...prev, payment_method: e.target.value as 'pago_movil' | 'zelle' | '' } : null
                      )
                    }
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                  >
                    <option value="">Sin especificar</option>
                    <option value="pago_movil">🇻🇪 Pago Móvil (VE)</option>
                    <option value="zelle">🇺🇸 Zelle (US)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1.5">
                    Fecha del Pago
                  </label>
                  <input
                    type="date"
                    value={editingPayment.payment_date}
                    onChange={(e) =>
                      setEditingPayment((prev) => prev ? { ...prev, payment_date: e.target.value } : null)
                    }
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="p-4 border-t border-slate-200 bg-white shrink-0 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditingPayment(null)}
                  disabled={isSavingEdit}
                  className="flex-1 min-h-[42px] py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold text-xs uppercase rounded-xl transition-colors disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="flex-1 min-h-[42px] py-2 bg-[#0e1b29] hover:bg-slate-800 text-white font-bold text-xs uppercase rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSavingEdit && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isSavingEdit ? 'Guardando...' : 'Guardar Cambios'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};