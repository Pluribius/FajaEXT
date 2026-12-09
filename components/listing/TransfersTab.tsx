'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Building2, CheckCircle2, CreditCard, PlusCircle, Send, Trash2 } from 'lucide-react';
import { AppUser, formatIdNumber } from '@/lib/types';

const VENEZUELAN_BANKS: { code: string; name: string }[] = [
  { code: '0001', name: 'Banco Central de Venezuela (BCV)' },
  { code: '0102', name: 'Banco de Venezuela (BDV)' },
  { code: '0104', name: 'Banco Venezolano de Crédito (BVC)' },
  { code: '0105', name: 'Banco Mercantil' },
  { code: '0108', name: 'BBVA Provincial' },
  { code: '0114', name: 'Bancaribe' },
  { code: '0115', name: 'Banco Exterior' },
  { code: '0128', name: 'Banco Caroní' },
  { code: '0134', name: 'Banesco' },
  { code: '0137', name: 'Banco Sofitasa' },
  { code: '0138', name: 'Banco Plaza' },
  { code: '0146', name: 'Bangente' },
  { code: '0151', name: 'BFC Banco Fondo Común' },
  { code: '0156', name: '100% Banco' },
  { code: '0157', name: 'DelSur Banco Universal' },
  { code: '0163', name: 'Banco del Tesoro' },
  { code: '0166', name: 'Banco Agrícola de Venezuela' },
  { code: '0168', name: 'Bancrecer' },
  { code: '0169', name: 'R4 Banco Microfinanciero' },
  { code: '0171', name: 'Banco Activo' },
  { code: '0172', name: 'Bancamiga' },
  { code: '0173', name: 'Banco Internacional de Desarrollo' },
  { code: '0174', name: 'Banplus' },
  { code: '0175', name: 'Banco Digital de los Trabajadores' },
  { code: '0177', name: 'BANFANB' },
  { code: '0178', name: 'N58 Banco Digital' },
  { code: '0191', name: 'Banco Nacional de Crédito (BNC)' },
  { code: '0601', name: 'Instituto Municipal de Crédito Popular' },
];

type PaymentState = 'unassigned' | 'pending' | 'in_review' | 'completed' | 'approved';

interface BankAccount {
  id: string;
  phone_prefix: string;
  phone_number: string;
  id_type: 'V' | 'E' | 'P' | 'R' | 'J' | 'G';
  id_number: number;
  bank: string;
  currency: string;
}

interface FeeRecord {
  id: string;
  payment_state: PaymentState;
  bank_account_id?: string | null;
  confirmation_code?: string | null;
  receipt_url?: string | null;
}

function getSpanishPaymentFlag(state?: string) {
  switch (state) {
    case 'pending':
      return {
        label: 'pendiente',
        cls: 'bg-amber-50 text-amber-800 border border-amber-200',
      };
    case 'in_review':
      return {
        label: 'en revision',
        cls: 'bg-indigo-50 text-indigo-800 border border-indigo-200',
      };
    case 'completed':
    case 'approved':
      return {
        label: 'realizado',
        cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      };
    default:
      return {
        label: 'sin asignar',
        cls: 'bg-slate-100 text-slate-600 border border-slate-200',
      };
  }
}

interface TransfersTabProps {
  users: AppUser[];
  adminId?: string;
}

export const TransfersTab: React.FC<TransfersTabProps> = ({ users, adminId }) => {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [feeRecords, setFeeRecords] = useState<Record<string, FeeRecord>>({});
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [feeSearch, setFeeSearch] = useState('');
  const [feeSort, setFeeSort] = useState<'name-asc' | 'name-desc' | 'id-asc' | 'id-desc'>('name-asc');

  // Updated Bank Account Form State
  const [phonePrefix, setPhonePrefix] = useState('0414');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [idType, setIdType] = useState<'V' | 'E' | 'P' | 'R' | 'J' | 'G'>('V');
  const [idNumber, setIdNumber] = useState('');
  const [bankCode, setBankCode] = useState('0134');

  const approvedUsers = useMemo(() => {
    const q = feeSearch.trim().toLowerCase();
    return users
      .filter((u) => u.status === 'aprobado')
      .filter(
        (u) =>
          !q ||
          u.fullName.toLowerCase().includes(q) ||
          u.idNumber.toLowerCase().includes(q) ||
          formatIdNumber(u).toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (feeSort === 'name-asc') return a.fullName.localeCompare(b.fullName, 'es');
        if (feeSort === 'name-desc') return b.fullName.localeCompare(a.fullName, 'es');
        const numA = parseInt(a.idNumber.replace(/\D/g, ''), 10) || 0;
        const numB = parseInt(b.idNumber.replace(/\D/g, ''), 10) || 0;
        return feeSort === 'id-asc' ? numA - numB : numB - numA;
      });
  }, [users, feeSearch, feeSort]);

  const loadData = async () => {
    try {
      const [accRes, feeRes] = await Promise.all([
        fetch('/api/admin/bank-accounts', { cache: 'no-store' }),
        fetch('/api/admin/fee-payments', { cache: 'no-store' }),
      ]);
      if (accRes.ok) {
        const accJson = await accRes.json();
        const list = accJson.accounts || [];
        setAccounts(list);
        if (list.length > 0 && !selectedBankId) setSelectedBankId(list[0].id);
      }
      if (feeRes.ok) {
        const feeJson = await feeRes.json();
        const map: Record<string, FeeRecord> = {};
        (feeJson.records || []).forEach((r: FeeRecord) => {
          map[r.id] = r;
        });
        setFeeRecords(map);
      }
    } catch {
      // Ignore network errors
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!/^\d{4}$/.test(phonePrefix)) {
      setFormError('El prefijo debe tener exactamente 4 dígitos.');
      return;
    }
    if (!/^\d{7}$/.test(phoneNumber)) {
      setFormError('El teléfono debe tener exactamente 7 dígitos.');
      return;
    }
    const parsedId = Number(idNumber);
    if (!Number.isInteger(parsedId) || parsedId <= 0 || parsedId >= 99999999) {
      setFormError('La cédula/RIF debe ser un entero entre 1 y 99999998.');
      return;
    }

    const res = await fetch('/api/admin/bank-accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone_prefix: phonePrefix,
        phone_number: phoneNumber,
        id_type: idType,
        id_number: parsedId,
        bank: bankCode,
        currency: 'USD',
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success) {
      setPhoneNumber('');
      setIdNumber('');
      await loadData();
    } else {
      setFormError(json.error || 'No se pudo guardar la cuenta.');
    }
  };

  const handleDeleteAccount = async (id: string) => {
    await fetch(`/api/admin/bank-accounts?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    await loadData();
  };

  const handleSendBankDetails = async (userId: string) => {
    if (!selectedBankId) return;
    await fetch('/api/admin/fee-payments', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        paymentState: 'pending',
        bankAccountId: selectedBankId,
      }),
    });
    await loadData();
  };

  const handleConfirmPayment = async (userId: string) => {
    await fetch('/api/admin/fee-payments', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        paymentState: 'completed',
        confirmedBy: adminId,
      }),
    });
    await loadData();
  };

  return (
    <div className="space-y-5 text-slate-900">
      {/* Multi-Bank Account Manager */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-600" />
            <span>Cuentas Bancarias para Tarifa de Procesamiento ($30.00)</span>
          </h3>
          <p className="text-xs text-slate-500">
            Registra cuentas Pago Móvil / bancarias para enviar datos de pago a usuarios aprobados.
          </p>
        </div>

        {formError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs font-semibold text-red-700">
            {formError}
          </div>
        )}

        <form onSubmit={handleAddAccount} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
          <input
            type="text"
            maxLength={4}
            value={phonePrefix}
            onChange={(e) => setPhonePrefix(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="Prefijo (0414)"
            className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono tabular-nums"
          />
          <input
            type="text"
            maxLength={7}
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 7))}
            placeholder="Teléfono (7 dígitos)"
            className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono tabular-nums"
          />
          <select
            value={idType}
            onChange={(e) => setIdType(e.target.value as any)}
            className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-bold"
          >
            {['V', 'E', 'P', 'R', 'J', 'G'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            max={99999998}
            value={idNumber}
            onChange={(e) => setIdNumber(e.target.value.replace(/\D/g, ''))}
            placeholder="Cédula / RIF"
            className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono tabular-nums"
          />
          <select
            value={bankCode}
            onChange={(e) => setBankCode(e.target.value)}
            className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-semibold"
          >
            {VENEZUELAN_BANKS.map((b) => (
              <option key={b.code} value={b.code}>
                {b.code} – {b.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="min-h-[40px] px-4 py-2 bg-[#0e1b29] hover:bg-slate-800 text-white font-bold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Agregar Cuenta</span>
          </button>
        </form>

        {accounts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {accounts.map((acc) => {
              const bankObj = VENEZUELAN_BANKS.find((b) => b.code === acc.bank);
              return (
                <div
                  key={acc.id}
                  onClick={() => setSelectedBankId(acc.id)}
                  className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 cursor-pointer ${
                    selectedBankId === acc.id
                      ? 'bg-indigo-50 border-indigo-400'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">
                      {acc.bank} — {bankObj?.name || 'Banco'}
                    </div>
                    <div className="font-mono text-[11px] text-slate-700 tabular-nums">
                      {acc.id_type}-{acc.id_number} • {acc.phone_prefix}-{acc.phone_number}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteAccount(acc.id);
                    }}
                    className="min-w-[36px] min-h-[36px] p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Approved Users $30 Fee Cancellation Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-emerald-600" />
            <span>Usuarios Aprobados — Cancelación de Tarifa ($30.00)</span>
            <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
              ({approvedUsers.length})
            </span>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={feeSearch}
              onChange={(e) => setFeeSearch(e.target.value)}
              placeholder="Buscar por nombre o cédula..."
              className="min-h-[40px] md:min-h-[36px] px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
            />
            <select
              value={feeSort}
              onChange={(e) => setFeeSort(e.target.value as any)}
              className="min-h-[40px] md:min-h-[36px] px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800"
            >
              <option value="name-asc">Nombre: A → Z</option>
              <option value="name-desc">Nombre: Z → A</option>
              <option value="id-asc">Cédula: Menor a Mayor</option>
              <option value="id-desc">Cédula: Mayor a Menor</option>
            </select>
          </div>
        </div>

        {/* Desktop & Tablet Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0e1b29] text-slate-100 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Usuario</th>
                <th className="py-3 px-4">Cédula</th>
                <th className="py-3 px-4">Estado Pago</th>
                <th className="py-3 px-4">Código / Recibo</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {approvedUsers.map((u) => {
                const rec = feeRecords[u.id];
                const flag = getSpanishPaymentFlag(rec?.payment_state);
                return (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{u.fullName}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-700">{formatIdNumber(u)}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${flag.cls}`}>
                        {flag.label}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 tabular-nums">
                      {rec?.confirmation_code || '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={!selectedBankId}
                          onClick={() => handleSendBankDetails(u.id)}
                          className="min-h-[36px] px-3 py-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Enviar Datos</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmPayment(u.id)}
                          className="min-h-[36px] px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Confirmar $30</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {approvedUsers.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    No hay usuarios aprobados disponibles.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Condensed Mobile Cards (< 768px) */}
        <div className="md:hidden divide-y divide-slate-200">
          {approvedUsers.map((u) => {
            const rec = feeRecords[u.id];
            const flag = getSpanishPaymentFlag(rec?.payment_state);
            return (
              <div key={u.id} className="p-3.5 space-y-2.5 bg-white">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 text-sm truncate">{u.fullName}</div>
                    <div className="font-mono text-xs text-slate-600 tabular-nums">{formatIdNumber(u)}</div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${flag.cls}`}>
                    {flag.label}
                  </span>
                </div>
                <div className="text-xs text-slate-600 font-mono tabular-nums">
                  Código: {rec?.confirmation_code || '—'}
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!selectedBankId}
                    onClick={() => handleSendBankDetails(u.id)}
                    className="min-h-[40px] px-3 py-2 bg-indigo-600 disabled:opacity-40 text-white rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Enviar Datos</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmPayment(u.id)}
                    className="min-h-[40px] px-3 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirmar $30</span>
                  </button>
                </div>
              </div>
            );
          })}
          {approvedUsers.length === 0 && (
            <div className="py-10 px-4 text-center text-xs text-slate-400">
              No hay usuarios aprobados disponibles.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
