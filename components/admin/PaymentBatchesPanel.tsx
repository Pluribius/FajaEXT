'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, CreditCard, Lock, PlusCircle } from 'lucide-react';
import { AppUser, PaymentBatch } from '@/lib/types';

const BATCHES_STORAGE_KEY = 'fajaext_payment_batches_v1';

const DEFAULT_BATCHES: PaymentBatch[] = [
  { id: 'LOTE-2026-01', name: 'Lote Nómina 2026-01 (Activo)', status: 'open', createdAt: '2026-11-01' },
  { id: 'LOTE-2026-02', name: 'Lote Nómina 2026-02 (Paralelo)', status: 'open', createdAt: '2026-11-15' },
  { id: 'LOTE-2026-00', name: 'Lote Histórico 2026-00', status: 'closed', createdAt: '2026-10-01' },
];

interface PaymentBatchesPanelProps {
  users: AppUser[];
  onAssignUserBatch: (userId: string, batchId: string) => void;
}

export const PaymentBatchesPanel: React.FC<PaymentBatchesPanelProps> = ({
  users,
  onAssignUserBatch,
}) => {
  const [batches, setBatches] = useState<PaymentBatch[]>(DEFAULT_BATCHES);
  const [currentOpenBatchId, setCurrentOpenBatchId] = useState<string>('LOTE-2026-01');
  const [newBatchName, setNewBatchName] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(BATCHES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { batches?: PaymentBatch[]; currentOpenBatchId?: string };
        if (Array.isArray(parsed.batches) && parsed.batches.length > 0) {
          setBatches(parsed.batches);
        }
        if (parsed.currentOpenBatchId) {
          setCurrentOpenBatchId(parsed.currentOpenBatchId);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        BATCHES_STORAGE_KEY,
        JSON.stringify({ batches, currentOpenBatchId })
      );
    } catch {
      // Ignore storage errors
    }
  }, [batches, currentOpenBatchId]);

  const openBatches = useMemo(() => batches.filter((b) => b.status === 'open'), [batches]);
  const closedBatches = useMemo(() => batches.filter((b) => b.status === 'closed'), [batches]);
  const unapprovedCount = useMemo(() => users.filter((u) => u.status !== 'aprobado').length, [users]);

  const batchUserCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    users.forEach((u) => {
      if (u.status === 'aprobado') {
        const bId = u.batchId || currentOpenBatchId;
        counts[bId] = (counts[bId] || 0) + 1;
      }
    });
    return counts;
  }, [users, currentOpenBatchId]);

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBatchName.trim()) return;
    const id = `LOTE-${new Date().getFullYear()}-${String(batches.length + 1).padStart(2, '0')}`;
    const created: PaymentBatch = {
      id,
      name: newBatchName.trim(),
      status: 'open',
      createdAt: new Date().toISOString().split('T')[0],
    };
    setBatches((prev) => [created, ...prev]);
    setNewBatchName('');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4 text-slate-900">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-indigo-600" />
            <span>Gestión de Lotes de Pago (Abiertos y Cerrados)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Selecciona el lote abierto por defecto para nuevas aprobaciones. Los lotes cerrados no permiten edición.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Lote Abierto Actual:
          </label>
          <select
            value={currentOpenBatchId}
            onChange={(e) => setCurrentOpenBatchId(e.target.value)}
            className="min-h-[40px] md:min-h-[36px] px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          >
            {openBatches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.id} — {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Open & Closed Batches Summary Log */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Lotes Abiertos ({openBatches.length})</span>
            </span>
          </div>
          <div className="space-y-2">
            {openBatches.map((b) => (
              <div
                key={b.id}
                className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${b.id === currentOpenBatchId
                    ? 'bg-indigo-50 border-indigo-300'
                    : 'bg-white border-slate-200'
                  }`}
              >
                <div className="min-w-0">
                  <div className="font-mono font-bold text-slate-900 truncate">{b.id}</div>
                  <div className="text-[11px] text-slate-500 truncate">{b.name}</div>
                </div>
                <span className="font-mono font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full tabular-nums shrink-0">
                  {batchUserCounts[b.id] || 0} usuarios
                </span>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateBatch} className="flex gap-2 pt-1">
            <input
              type="text"
              value={newBatchName}
              onChange={(e) => setNewBatchName(e.target.value)}
              placeholder="Nuevo lote abierto..."
              className="flex-1 min-h-[40px] md:min-h-[34px] px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
            />
            <button
              type="submit"
              className="min-h-[40px] md:min-h-[34px] px-3 py-1.5 bg-[#0e1b29] hover:bg-slate-800 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Crear</span>
            </button>
          </form>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Lotes Cerrados ({closedBatches.length})</span>
          </span>
          <div className="space-y-2">
            {closedBatches.map((b) => (
              <div
                key={b.id}
                className="p-2.5 rounded-lg border border-slate-200 bg-slate-100/80 text-xs flex items-center justify-between gap-2 opacity-80"
              >
                <div className="min-w-0">
                  <div className="font-mono font-bold text-slate-700 truncate">{b.id}</div>
                  <div className="text-[11px] text-slate-500 truncate">{b.name}</div>
                </div>
                <span className="font-mono font-bold text-slate-700 bg-slate-200 px-2 py-0.5 rounded-full tabular-nums shrink-0">
                  {batchUserCounts[b.id] || 0} usuarios
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
