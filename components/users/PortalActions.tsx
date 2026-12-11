import React from 'react';
import { Check, AlertCircle } from 'lucide-react';

export const PortalActions = ({ step1, step2, step3, step4, onOpenTicket }: any) => {
    return (
        <div className="bg-[#0e1b29] rounded-2xl p-6 shadow-2xl text-white border-2 border-white/20 flex-1 flex flex-col justify-between relative overflow-hidden">
            {!step4 && <div className="absolute inset-0 bg-[#d9251d]/5 animate-pulse pointer-events-none"></div>}

            <div className="relative z-10">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xs font-bold text-slate-400 uppercase">Acciones Requeridas</h3>
                    <span className="text-xs font-bold text-[#d9251d] bg-red-500/10 px-2 py-0.5 rounded-full">
                        {!step4 ? 'En Proceso' : 'Completado'}
                    </span>
                </div>

                <div className="space-y-5 mb-6">
                    <div className="flex items-start gap-3">
                        <div className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center ${step2 ? 'bg-emerald-500 border-emerald-500' : 'border-slate-500 bg-slate-800'}`}>{step2 && <Check className="w-3 h-3 text-white" />}</div>
                        <div><p className={`text-sm font-bold ${step2 ? 'text-slate-400 line-through' : 'text-white'}`}>Validar Documentos</p><p className="text-[11px] text-slate-400">Sube tu cédula y BANAVIH para revisión.</p></div>
                    </div>
                    <div className="flex items-start gap-3">
                        <div className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center ${step3 ? 'bg-emerald-500 border-emerald-500' : 'border-slate-500 bg-slate-800'}`}>{step3 && <Check className="w-3 h-3 text-white" />}</div>
                        <div><p className={`text-sm font-bold ${step3 ? 'text-slate-400 line-through' : 'text-white'}`}>Realizar Pago</p><p className="text-[11px] text-slate-400">Adjunta el comprobante de $30.00.</p></div>
                    </div>
                    <div className="flex items-start gap-3">
                        <div className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center ${step4 ? 'bg-emerald-500 border-emerald-500' : 'border-slate-500 bg-slate-800'}`}>{step4 && <Check className="w-3 h-3 text-white" />}</div>
                        <div><p className={`text-sm font-bold ${step4 ? 'text-slate-400 line-through' : 'text-white'}`}>Exportación Final</p><p className="text-[11px] text-slate-400">Un admin exportará tu perfil.</p></div>
                    </div>
                </div>
            </div>

            <button onClick={onOpenTicket} className="relative z-10 w-full py-3 bg-[#d9251d] hover:bg-red-700 text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2">
                <AlertCircle className="w-4 h-4" /> Crear Ticket de Soporte
            </button>
        </div>
    );
};