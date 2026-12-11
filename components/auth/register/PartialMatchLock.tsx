'use client';

import React, { useState } from 'react';
import { ShieldAlert, ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';
import { useApp } from '@/components/auth/AppContext';

export const PartialMatchLock = ({ onBack }: { onBack: () => void }) => {
    const { createTicket } = useApp();
    const [phone, setPhone] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [msg, setMsg] = useState<{ success: boolean; text: string } | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!phone.trim()) return;

        setIsSubmitting(true);
        await createTicket({
            subject: 'Coincidencia parcial en registro',
            category: 'Documentación',
            priority: 'Alta',
            message: `Intento de registro con coincidencia parcial. Teléfono de contacto: ${phone}.`,
        });

        setMsg({ success: true, text: 'Ticket creado exitosamente. Un administrador revisará tu caso.' });
        setIsSubmitting(false);
    };

    return (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900">
                    <strong className="block text-sm mb-1">Coincidencia Detectada</strong>
                    <p>Los datos ingresados (correo o cédula) coinciden parcialmente con un registro existente. Por seguridad, necesitamos verificar tu identidad.</p>
                </div>
            </div>

            {msg ? (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col items-center gap-2 text-center">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mb-1" />
                    <p className="text-sm font-bold text-emerald-800">{msg.text}</p>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Teléfono de Contacto *</label>
                        <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+58 414-1234567"
                            className="w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00439c]"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={isSubmitting || !phone.trim()}
                        className="w-full min-h-[44px] bg-[#d9251d] hover:bg-[#b81c15] text-white font-bold text-sm uppercase tracking-wider rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                        {isSubmitting ? 'Enviando...' : 'Solicitar Revisión'}
                    </button>
                </form>
            )}

            <button
                type="button"
                onClick={onBack}
                className="w-full flex items-center justify-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors py-2"
            >
                <ArrowLeft className="w-3.5 h-3.5" /> Volver al inicio
            </button>
        </div>
    );
};