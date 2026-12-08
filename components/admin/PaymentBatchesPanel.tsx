'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit2,
  Lock,
  PlusCircle,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { AppUser, PaymentBatch } from '@/lib/types';
import { shouldBatchAutoClose } from '@/lib/paymentBatches';

interface PaymentBatchesPanelProps {
  users: AppUser[];
  onAssignUserBatch: (userId: string, batchId: string) => void;
}

export const PaymentBatchesPanel: React.FC<PaymentBatchesPanelProps> = ({
  users,
}) => {
  const [batches, setBatches] = useState<PaymentBatch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Create-Batch Modal Form State
  const [newName, setNewName] = useState('');
  const [newMaxUsers, setNewMaxUsers] = useState('');
  const [newAutoCloseDate, setNewAutoCloseDate] = useState('');
  const [newCombiner, setNewCombiner] = useState<'AND' | 'OR'>('OR');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Inline Rename State
  const [editingBatchId, setEditingBatchId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  // Delete Confirmation State
  const [deletingBatch, setDeletingBatch] = useState<PaymentBatch | null>(null);

  const fetchBatches = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/payment-batches', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.batches)) {
          setBatches(json.batches);
        }
      }
    } catch {
      // Keep empty state cleanly
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBatches();
  }, []);

  const openBatch = useMemo(() => batches.find((b) => b.status === 'open') || null, [batches]);
  const closedBatches = useMemo(() => batches.filter((b) => b.status === 'closed'), [batches]);
  const unapprovedCount = useMemo(() => users.filter((u) => u.status !== 'aprobado').length, [users]);

  const batchUserCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    users.forEach((u) => {
      if (u.status === 'aprobado' && u.batchId) {
        counts[u.batchId] = (counts[u.batchId] || 0) + 1;
      }
    });
    return counts;
  }, [users]);

  // Evaluate auto-close rules for currently open batch
  useEffect(() => {
    if (!openBatch) return;
    const count = batchUserCounts[openBatch.id] || 0;
    if (shouldBatchAutoClose(openBatch, count)) {
      fetch('/api/admin/payment-batches', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: openBatch.id, status: 'closed' }),
      }).then(() => fetchBatches());
    }
  }, [openBatch, batchUserCounts]);

  const handleOpenCreateModalForNewBatch = () => {
    const nextNumber = batches.length + 1;
    setNewName(`Lote Nómina ${String(nextNumber).padStart(2, '0')}`);
    setCreateError(null);
    setIsCreateModalOpen(true);
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!newName.trim() || isSubmitting) {
      setCreateError('El nombre del lote es obligatorio.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/admin/payment-batches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim(),
          maxUsers: newMaxUsers ? Number(newMaxUsers) : null,
          autoCloseAt: newAutoCloseDate || null,
          ruleCombiner: newCombiner,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        setNewName('');
        setNewMaxUsers('');
        setNewAutoCloseDate('');
        setNewCombiner('OR');
        setIsCreateModalOpen(false);
        await fetchBatches();
      } else {
        setCreateError(json.error || 'No se pudo crear el lote en Supabase.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error de red al crear el lote.';
      setCreateError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (batch: PaymentBatch, nextStatus: 'open' | 'closed') => {
    await fetch('/api/admin/payment-batches', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: batch.id, status: nextStatus }),
    });
    await fetchBatches();
  };

  const handleSaveRename = async (batchId: string) => {
    if (!editingName.trim()) return;
    await fetch('/api/admin/payment-batches', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: batchId, name: editingName.trim() }),
    });
    setEditingBatchId(null);
    await fetchBatches();
  };

  const handleConfirmDelete = async () => {
    if (!deletingBatch) return;
    await fetch(`/api/admin/payment-batches?id=${encodeURIComponent(deletingBatch.id)}`, {
      method: 'DELETE',
    });
    setDeletingBatch(null);
    await fetchBatches();
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4 text-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-indigo-600" />
            <span>Grupos de Pago</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Solo puede existir un lote abierto a la vez. Los lotes cerrados bloquean nuevas asignaciones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!openBatch && (
            <button
              type="button"
              onClick={handleOpenCreateModalForNewBatch}
              className="min-h-[40px] md:min-h-[36px] px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Unlock className="w-4 h-4" />
              <span>Abrir Nuevo Lote</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setCreateError(null);
              setIsCreateModalOpen(true);
            }}
            className="min-h-[40px] md:min-h-[36px] px-4 py-2 bg-[#d9251d] hover:bg-[#b81c15] text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Crear Lote de Pago</span>
          </button>
        </div>
      </div>

      {/* Unapproved Users Notice */}
      {/*<div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-3 text-xs text-amber-900">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>Usuarios no aprobados:</strong> Permanecen sin lote asignado hasta su aprobación.
          </span>
        </div>
        <span className="font-mono font-bold bg-amber-100 px-2.5 py-0.5 rounded-full tabular-nums shrink-0">
          {unapprovedCount} pendientes
        </span>
      </div>*/}

      {isLoading ? (
        <div className="py-8 text-center text-xs text-slate-500">Cargando lotes de pago...</div>
      ) : batches.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
          <p>No hay lotes de pago registrados en la base de datos. Crea o abre un lote para comenzar.</p>
          <button
            type="button"
            onClick={handleOpenCreateModalForNewBatch}
            className="min-h-[38px] px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Unlock className="w-4 h-4" />
            <span>Abrir Nuevo Lote</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Single Open Batch Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Lote Abierto Actual ({openBatch ? 1 : 0})</span>
            </span>

            {openBatch ? (
              <div className="p-3 rounded-lg border border-indigo-300 bg-indigo-50/70 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {editingBatchId === openBatch.id ? (
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="flex-1 min-h-[36px] px-2.5 py-1 bg-white border border-slate-300 rounded text-xs font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRename(openBatch.id)}
                          className="px-2.5 py-1 bg-indigo-600 text-white rounded text-xs font-bold cursor-pointer"
                        >
                          Guardar
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="font-bold text-slate-900 truncate">{openBatch.name}</div>
                        <div className="font-mono text-[10px] text-slate-500 truncate tabular-nums">
                          UID: {openBatch.id}
                        </div>
                      </>
                    )}
                  </div>
                  <span className="font-mono font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full tabular-nums shrink-0">
                    {batchUserCounts[openBatch.id] || 0} usuarios
                  </span>
                </div>

                {(openBatch.maxUsers || openBatch.autoCloseAt) && (
                  <div className="text-[11px] text-slate-600 tabular-nums flex flex-wrap gap-2">
                    {openBatch.maxUsers && <span>Máx: {openBatch.maxUsers}</span>}
                    {openBatch.autoCloseAt && <span>Cierre: {openBatch.autoCloseAt}</span>}
                    {openBatch.maxUsers && openBatch.autoCloseAt && (
                      <span className="font-bold">({openBatch.ruleCombiner})</span>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBatchId(openBatch.id);
                      setEditingName(openBatch.name);
                    }}
                    className="min-h-[36px] px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit2 className="w-3 h-3" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(openBatch, 'closed')}
                    className="min-h-[36px] px-2.5 py-1 bg-slate-800 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Lock className="w-3 h-3" /> Cerrar Lote
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingBatch(openBatch)}
                    className="min-h-[36px] px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Eliminar
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 text-xs text-slate-600 bg-white rounded-lg border border-slate-200 space-y-3">
                <p>
                  No hay ningún lote abierto actualmente. Abre un lote cerrado o abre un nuevo lote para asignar usuarios.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenCreateModalForNewBatch}
                    className="min-h-[36px] px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Abrir Nuevo Lote</span>
                  </button>
                  {closedBatches[0] && (
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(closedBatches[0], 'open')}
                      className="min-h-[36px] px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Reabrir {closedBatches[0].name}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Closed Batches List */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              <span>Lotes Cerrados ({closedBatches.length})</span>
            </span>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {closedBatches.map((b) => (
                <div
                  key={b.id}
                  className="p-2.5 rounded-lg border border-slate-200 bg-white text-xs space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      {editingBatchId === b.id ? (
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="flex-1 min-h-[34px] px-2 py-1 bg-slate-50 border border-slate-300 rounded text-xs font-bold"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveRename(b.id)}
                            className="px-2 py-1 bg-indigo-600 text-white rounded text-xs font-bold cursor-pointer"
                          >
                            Guardar
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="font-bold text-slate-800 truncate">{b.name}</div>
                          <div className="font-mono text-[10px] text-slate-400 truncate tabular-nums">
                            {b.id}
                          </div>
                        </>
                      )}
                    </div>
                    <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full tabular-nums shrink-0">
                      {batchUserCounts[b.id] || 0} usuarios
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBatchId(b.id);
                        setEditingName(b.name);
                      }}
                      className="min-h-[34px] px-2 py-1 bg-slate-50 border border-slate-200 rounded text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" /> Renombrar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(b, 'open')}
                      className="min-h-[34px] px-2 py-1 bg-emerald-50 border border-emerald-200 rounded text-[11px] font-bold text-emerald-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Unlock className="w-3 h-3" /> Reabrir
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingBatch(b)}
                      className="min-h-[34px] px-2 py-1 bg-red-50 border border-red-200 rounded text-[11px] font-bold text-red-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Create-Batch Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-[#0e1b29] text-white p-4 flex items-center justify-between border-b-4 border-[#d9251d]">
              <h3 className="text-sm font-bold uppercase tracking-wider">Abrir Nuevo Lote de Pago</h3>
              <button type="button" onClick={() => setIsCreateModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBatch} className="p-5 space-y-4 text-xs">
              {createError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 font-semibold">
                  {createError}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Nombre del Lote *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ej. Lote Nómina Diciembre 2026"
                  className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    Máx. Usuarios (Opcional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={newMaxUsers}
                    onChange={(e) => setNewMaxUsers(e.target.value)}
                    placeholder="Sin límite"
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Fecha Cierre (Opcional)</span>
                  </label>
                  <input
                    type="date"
                    value={newAutoCloseDate}
                    onChange={(e) => setNewAutoCloseDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 tabular-nums"
                  />
                </div>
              </div>

              {newMaxUsers && newAutoCloseDate && (
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    Regla de Cierre Automático
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setNewCombiner('OR')}
                      className={`min-h-[40px] px-3 py-2 rounded-lg font-bold border cursor-pointer ${newCombiner === 'OR'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-300'
                        }`}
                    >
                      OR (Cualquiera)
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewCombiner('AND')}
                      className={`min-h-[40px] px-3 py-2 rounded-lg font-bold border cursor-pointer ${newCombiner === 'AND'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-300'
                        }`}
                    >
                      AND (Ambas)
                    </button>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[40px] px-4 py-2 bg-[#d9251d] hover:bg-[#b81c15] text-white rounded-lg font-bold cursor-pointer"
                >
                  {isSubmitting ? 'Abriendo...' : 'Crear y Abrir Lote'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingBatch && (
        <div className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-sm w-full border border-red-200 shadow-2xl p-5 space-y-4 text-xs">
            <h4 className="text-sm font-bold text-red-700">¿Eliminar Lote de Pago?</h4>
            <p className="text-slate-600">
              Se eliminará el lote <strong>{deletingBatch.name}</strong>. Los usuarios asignados quedarán sin lote asignado.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingBatch(null)}
                className="min-h-[40px] px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[40px] px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold cursor-pointer"
              >
                Confirmar Eliminación
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};