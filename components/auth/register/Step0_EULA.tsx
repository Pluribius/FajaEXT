import React, { useState, useEffect } from 'react';

export const Step0_EULA = ({ onNext }: { onNext: () => void }) => {
    const [eulaText, setEulaText] = useState('Cargando términos...');
    const [hasScrolled, setHasScrolled] = useState(false);
    const [accepted, setAccepted] = useState(false);

    useEffect(() => {
        fetch('/api/eula').then(r => r.json()).then(json => { if (json?.content) setEulaText(json.content); }).catch(() => { });
    }, []);

    return (
        <div className="space-y-3 text-xs">
            <div onScroll={(e) => { const el = e.currentTarget; if (el.scrollTop + el.clientHeight >= el.scrollHeight - 12) setHasScrolled(true); }} className="p-4 bg-slate-50 border border-slate-300 rounded-xl h-56 sm:h-72 overflow-y-auto whitespace-pre-wrap">
                {eulaText}
            </div>
            <label className={`flex items-center gap-2.5 p-2.5 bg-slate-50 border border-slate-200 rounded-lg min-h-[44px] ${hasScrolled ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}>
                <input type="checkbox" disabled={!hasScrolled} checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="w-4 h-4 rounded text-[#d9251d]" />
                <span className="font-bold text-slate-800">Acepto los términos y condiciones</span>
            </label>
            <button type="button" disabled={!hasScrolled || !accepted} onClick={onNext} className="w-full min-h-[42px] py-2.5 bg-[#d9251d] disabled:bg-slate-300 text-white font-bold text-xs uppercase rounded-lg">
                Continuar a Etapa 1
            </button>
        </div>
    );
};