'use client';

import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { useApp } from '@/components/auth/AppContext';
import { supabase } from '@/lib/supabase';

export const LoginForm = () => {
    const { login, closeAuthModal } = useApp();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isRecoveryView, setIsRecoveryView] = useState(false);
    const [recoveryMsg, setRecoveryMsg] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleLoginSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg(null);
        if (!email || !password) {
            setErrorMsg('Por favor ingresa tu correo y contraseña.');
            return;
        }
        setIsSubmitting(true);
        const res = await login(email, password);
        setIsSubmitting(false);
        if (res.success) closeAuthModal();
        else setErrorMsg(res.error || 'Credenciales incorrectas');
    };

    const handlePasswordRecovery = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg(null);
        setRecoveryMsg(null);
        if (!email.trim() || !email.includes('@')) {
            setErrorMsg('Ingresa tu correo electrónico para recuperar tu contraseña.');
            return;
        }
        setIsSubmitting(true);
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
        setIsSubmitting(false);
        if (error) setErrorMsg(error.message);
        else setRecoveryMsg('Se envió un enlace de recuperación a tu correo electrónico.');
    };

    return (
        <div className="space-y-6">
            {errorMsg && (
                <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
                    <span>{errorMsg}</span>
                </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Correo Electrónico</label>
                    <div className="relative">
                        <Mail className="w-5 h-5 absolute left-3 top-3 text-slate-400" />
                        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu-correo@petrolink.com" className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#d9251d]" />
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Contraseña</label>
                    <div className="relative">
                        <Lock className="w-5 h-5 absolute left-3 top-3 text-slate-400" />
                        <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#d9251d]" />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-3 text-slate-400 hover:text-slate-600">
                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                    </div>
                </div>
                <button type="submit" disabled={isSubmitting} className="w-full min-h-[44px] py-3 bg-[#d9251d] hover:bg-[#b81c15] disabled:opacity-60 text-white font-bold text-sm uppercase tracking-wider rounded-lg shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer">
                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                    <span>{isSubmitting ? 'Iniciando sesión...' : 'Ingresar al Portal'}</span>
                </button>
                <div className="text-center pt-1">
                    <button type="button" onClick={() => { setErrorMsg(null); setRecoveryMsg(null); setIsRecoveryView(true); }} className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer">
                        ¿Olvidaste tu contraseña?
                    </button>
                </div>
            </form>

            {isRecoveryView && (
                <form onSubmit={handlePasswordRecovery} className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
                    <div className="font-bold text-slate-900">Recuperar Contraseña</div>
                    {recoveryMsg && <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 font-semibold">{recoveryMsg}</div>}
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Ingresa tu correo registrado" className="w-full min-h-[42px] px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900" />
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setIsRecoveryView(false)} className="min-h-[40px] px-3 py-1.5 border border-slate-300 rounded-lg font-bold text-slate-700 cursor-pointer">Cerrar</button>
                        <button type="submit" disabled={isSubmitting} className="min-h-[40px] px-4 py-1.5 bg-[#0e1b29] text-white rounded-lg font-bold cursor-pointer">{isSubmitting ? 'Enviando...' : 'Enviar Enlace'}</button>
                    </div>
                </form>
            )}
        </div>
    );
};