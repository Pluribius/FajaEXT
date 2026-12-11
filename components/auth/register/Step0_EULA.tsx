import React, { useState, useEffect } from 'react';

export const Step0_EULA = ({ onNext }: { onNext: () => void }) => {
    const [eulaText, setEulaText] = useState('Cargando...');
    const [hasScrolled, setHasScrolled] = useState(false);
    const [accepted, setAccepted] = useState(false);

    useEffect(() => {
        fetch('/api/eula').then(r => r.json()).then(json => { if (json?.content) setEulaText(json.content); }).catch(() => { });
    }, []);

    return (
        <div className="space-y-4 text-xs animate-in fade-in">
            <div
                onScroll={(e) => { const el = e.currentTarget; if (el.scrollTop + el.clientHeight >= el.scrollHeight - 12) setHasScrolled(true); }}
                className="p-4 bg-slate-50 border border-slate-200 rounded-xl h-48 overflow-y-auto whitespace-pre-wrap text-slate-600 leading-relaxed"
            >
                {eulaText}
            </div>
            <label className={`flex items-start gap-3 p-3.5 border rounded-xl transition-all ${hasScrolled ? 'cursor-pointer bg-slate-50 border-slate-300 hover:bg-slate-100' : 'opacity-50 cursor-not-allowed bg-slate-50 border-slate-200'}`}>
                <input
                    type="checkbox"
                    disabled={!hasScrolled}
                    checked={accepted}
                    onChange={(e) => setAccepted(e.target.checked)}
                    className="w-5 h-5 rounded-md text-[#d9251d] mt-0.5"
                />
                <span className="font-bold text-slate-800 leading-tight">Acepto los términos, condiciones y políticas de privacidad.</span>
            </label>
            <button
                type="button"
                disabled={!hasScrolled || !accepted}
                onClick={onNext}
                className="w-full py-3.5 bg-[#0e1b29] hover:bg-[#1a2c3f] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl transition-all mt-2"
            >
                Aceptar y Continuar
            </button>
        </div>
    );
};