import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export const Step1_Identity = ({ email, setEmail, idType, setIdType, idNumber, setIdNumber, onNext, onBack }: any) => (
    <div className="space-y-3">
        <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Correo Electrónico *</label>
            <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00439c]"
            />
        </div>
        <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Cédula *</label>
            <div className="flex gap-2">
                <select
                    value={idType ? 'V' : 'E'}
                    onChange={(e) => setIdType(e.target.value === 'V')}
                    className="min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#00439c]"
                >
                    <option value="V">V-</option>
                    <option value="E">E-</option>
                </select>
                <input
                    type="text"
                    inputMode="numeric"
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value.replace(/\D/g, ''))}
                    className="flex-1 min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#00439c]"
                />
            </div>
        </div>
        <div className="flex gap-2 justify-between pt-2">
            <button type="button" onClick={onBack} className="min-h-[44px] px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> Atrás
            </button>
            <button type="button" onClick={onNext} className="min-h-[44px] px-4 py-2 bg-[#d9251d] hover:bg-[#b81c15] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1">
                Continuar <ArrowRight className="w-3.5 h-3.5" />
            </button>
        </div>
    </div>
);