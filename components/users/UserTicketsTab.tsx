'use client';

import React from 'react';
import { PlusCircle } from 'lucide-react';
import { SupportTicket } from '@/lib/types';

interface UserTicketsTabProps {
  myTickets: SupportTicket[];
  onOpenTicketModal: () => void;
}

export const UserTicketsTab: React.FC<UserTicketsTabProps> = ({
  myTickets,
  onOpenTicketModal,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider tabular-nums text-[#0c141d]">
            Mis Tickets de Soporte ({myTickets.length})
          </h3>
          <p className="text-xs text-[#3a4c60]">
            Seguimiento de consultas, reportes técnicos y solicitudes de corrección de datos.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenTicketModal}
          className="min-h-[40px] px-3.5 py-1.5 bg-[#e60000] hover:bg-[#cc0000] text-white text-xs font-bold uppercase rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Nuevo Ticket</span>
        </button>
      </div>

      {myTickets.length === 0 ? (
        <div className="text-center py-10 text-xs text-[#3a4c60]">
          No tienes tickets abiertos. Si requieres asistencia o corregir tus datos, haz clic en &quot;Nuevo Ticket&quot;.
        </div>
      ) : (
        <div className="space-y-3">
          {myTickets.map((t) => (
            <div key={t.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded font-bold tabular-nums bg-white text-[#00439c] border border-slate-200">
                    #{t.id.slice(0, 8)}
                  </span>
                  <h4 className="font-bold text-sm text-[#0c141d]">{t.subject}</h4>
                </div>
                <div className="flex items-center gap-1.5 text-[10px]">
                  <span className="px-2 py-0.5 rounded font-bold bg-white text-[#3a4c60] border border-slate-200">
                    {t.category}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded font-bold border ${
                      t.status === 'Resuelto'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-[#3a4c60]">{t.message}</p>
              {t.adminReply && (
                <div className="mt-2 p-2.5 rounded-lg border bg-emerald-50 border-emerald-200 text-emerald-950">
                  <strong className="block text-[10px] text-emerald-700 uppercase font-black mb-0.5">
                    Respuesta de Administración:
                  </strong>
                  {t.adminReply}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
