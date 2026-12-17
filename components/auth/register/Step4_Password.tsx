import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export const Step4_Password = ({ password, setPassword, confirmPassword, setConfirmPassword, onNext, onBack }: any) => {
    const [show1, setShow1] = useState(false);
    const [show2, setShow2] = useState(false);
    return (
        <div className="space-y-3">
            <div>
                <label className="block text-xs font-bold uppercase mb-1">Contraseña *</label>
                <div className="relative">
                    <input type={show1 ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full min-h-[44px] pl-3 pr-10 py-2 border rounded-lg text-sm" />
                    <button type="button" onClick={() => setShow1(!show1)} className="absolute right-3 top-1/2 -translate-y-1/2">{show1 ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                </div>
            </div>
            <div>
                <label className="block text-xs font-bold uppercase mb-1">Confirmar Contraseña *</label>
                <div className="relative">
                    <input type={show2 ? 'text' : 'password'} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full min-h-[44px] pl-3 pr-10 py-2 border rounded-lg text-sm" />
                    <button type="button" onClick={() => setShow2(!show2)} className="absolute right-3 top-1/2 -translate-y-1/2">{show2 ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                </div>
            </div>
            <div className="flex gap-2 justify-between pt-2">
                <button type="button" onClick={onBack} className="min-h-[40px] px-4 py-2 border rounded-lg text-xs font-bold">Atrás</button>
                <button type="button" onClick={onNext} className="min-h-[40px] px-4 py-2 bg-[#d9251d] text-white rounded-lg text-xs font-bold">Revisar Datos</button>
            </div>
        </div>
    );
};