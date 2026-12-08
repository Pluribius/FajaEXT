'use client';

import React from 'react';
import { FileText } from 'lucide-react';
import { AppUser } from '@/lib/types';

export const WorkProofGraph: React.FC<{ users: AppUser[] }> = ({ users }) => {
  const total = users.length;
  const withWorkProof = users.filter((u) => Boolean((u as any).workProofUrl)).length;
  const withoutWorkProof = Math.max(0, total - withWorkProof);
  const pct = total > 0 ? Math.round((withWorkProof / total) * 100) : 0;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between space-y-4 text-slate-900 h-full">
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-indigo-600" />
            <span>Work Proof Graph</span>
          </h3>
          <p className="text-[11px] text-slate-500">Constancias BANAVIH adjuntas</p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-black text-indigo-600 font-mono tabular-nums">{pct}%</span>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {withWorkProof} / {total}
          </span>
        </div>

        <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
          <div
            style={{ width: `${pct}%` }}
            className="h-full bg-indigo-600 rounded-full transition-all duration-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 tabular-nums">
          <div className="p-2 rounded-lg bg-indigo-50 text-indigo-800 font-bold">
            Adjuntas: {withWorkProof}
          </div>
          <div className="p-2 rounded-lg bg-slate-100 text-slate-600 font-bold">
            Pendientes: {withoutWorkProof}
          </div>
        </div>
      </div>
    </div>
  );
};
