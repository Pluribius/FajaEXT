'use client';

import React, { useEffect, useState } from 'react';
import { DollarSign } from 'lucide-react';

export const IncomeGraph: React.FC = () => {
  const [confirmedCount, setConfirmedCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    fetch('/api/admin/fee-payments', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json && Array.isArray(json.records)) {
          setConfirmedCount(
            json.records.filter(
              (r: any) => r.payment_state === 'completed' || r.payment_state === 'approved'
            ).length
          );
          setPendingCount(
            json.records.filter((r: any) => r.payment_state === 'in_review').length
          );
        }
      })
      .catch(() => {});
  }, []);

  const totalUsd = confirmedCount * 30;
  const pendingUsd = pendingCount * 30;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between space-y-4 text-slate-900 h-full">
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-emerald-600" />
            <span>Income Graph ($30 Fee)</span>
          </h3>
          <p className="text-[11px] text-slate-500">Ingresos confirmados por trámite</p>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <div className="text-[11px] font-bold uppercase text-slate-400">Confirmado</div>
          <div className="text-2xl font-black text-emerald-600 font-mono tabular-nums">
            ${totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">{confirmedCount} pagos confirmados</div>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <div className="text-[11px] font-bold uppercase text-slate-400">Por Confirmar</div>
          <div className="text-lg font-bold text-amber-600 font-mono tabular-nums">
            ${pendingUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">{pendingCount} en revisión</div>
        </div>
      </div>
    </div>
  );
};
