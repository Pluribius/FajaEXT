import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export const Step2_PersonalData = ({ fullName, setFullName, phone, setPhone, company, setCompany, onNext, onBack }: any) => (
    <div className="space-y-3">
        <div>
            <label className="block text-xs font-bold uppercase mb-1">Nombre Completo *</label>
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
            <label className="block text-xs font-bold uppercase mb-1">Teléfono *</label>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
            <label className="block text-xs font-bold uppercase mb-1">Empresa *</label>
            <select value={company} onChange={(e) => setCompany(e.target.value)} className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold">
                {['Otros', 'Ameriven', 'Petrozuata', 'Otepi', 'Sincor', 'Costa Norte', 'Cerro negro', 'Apoyoman'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
        </div>
        <div className="flex gap-2 justify-between pt-2">
            <button type="button" onClick={onBack} className="min-h-[40px] px-4 py-2 border rounded-lg text-xs font-bold">Atrás</button>
            <button type="button" onClick={onNext} className="min-h-[40px] px-4 py-2 bg-[#d9251d] text-white rounded-lg text-xs font-bold">Continuar</button>
        </div>
    </div>
);