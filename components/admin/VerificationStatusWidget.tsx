'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, Eye, ShieldAlert, UserCheck } from 'lucide-react';
import { OcrEvaluationResult } from '@/lib/ocrPipeline';

interface VerificationStatusWidgetProps {
  manualVerified: boolean;
  manualVerifiedAt?: string;
  ocrResult: OcrEvaluationResult;
  canToggleVisible: boolean;
  isVisible: boolean;
  onToggleVisible: () => void;
}

export const VerificationStatusWidget: React.FC<VerificationStatusWidgetProps> = ({
  manualVerified,
  manualVerifiedAt,
  ocrResult,
  canToggleVisible,
  isVisible,
  onToggleVisible,
}) => {
  const flagStyles =
    ocrResult.flag === 'green'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
      : ocrResult.flag === 'yellow'
        ? 'bg-amber-50 border-amber-200 text-amber-900'
        : 'bg-red-50 border-red-200 text-red-800';

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs text-slate-800">
      <div className="font-bold uppercase tracking-wider text-[11px] text-slate-600">
        Estado de Verificación & Visibilidad
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="p-2.5 bg-white border border-slate-200 rounded-lg">
          <div className="text-[10px] font-bold uppercase text-slate-400">Verificación Manual Admin</div>
          <div className="font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
            <CheckCircle2 className={`w-3.5 h-3.5 ${manualVerified ? 'text-emerald-600' : 'text-slate-400'}`} />
            <span>{manualVerified ? 'Verificado' : 'Pendiente'}</span>
          </div>
          <div className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">
            {manualVerifiedAt || 'Sin fecha'}
          </div>
        </div>

        <div className="p-2.5 bg-white border border-slate-200 rounded-lg">
          <div className="text-[10px] font-bold uppercase text-slate-400">Verificación OCR</div>
          <div className="font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
            <span>Validación humana requerida</span>
          </div>
          <div className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">
            {ocrResult.verifiedAt} • Revisión {ocrResult.humanReviewsCompleted}/{ocrResult.requiredHumanReviews}
          </div>
        </div>
      </div>

      <div className={`p-2.5 rounded-lg border flex items-start gap-2 ${flagStyles}`}>
        {ocrResult.flag === 'red' ? (
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
        ) : ocrResult.flag === 'yellow' ? (
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
        )}
        <div>
          <strong className="uppercase text-[10px] tracking-wider block">
            Bandera OCR: {ocrResult.flag.toUpperCase()}
          </strong>
          <span>{ocrResult.flagReason}</span>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span className="text-[11px] text-slate-500">
          {canToggleVisible
            ? 'Criterios cumplidos para marcar como visible.'
            : 'Bloqueado: requiere verificación manual y doble revisión humana.'}
        </span>
        <button
          type="button"
          disabled={!canToggleVisible}
          onClick={onToggleVisible}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            isVisible
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-800 text-white hover:bg-slate-700'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{isVisible ? 'Visible en Dashboard' : 'Marcar como Visible'}</span>
        </button>
      </div>
    </div>
  );
};
