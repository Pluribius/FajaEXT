'use client';

import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';
import { useApp } from '@/components/auth/AppContext';
import { supabase } from '@/lib/supabase';

export const LoginForm = () => {
    const { login, closeAuthModal, resendConfirmation } = useApp();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isRecoveryView, setIsRecoveryView] = useState(false);
    const [recoveryMsg, setRecoveryMsg] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const [resendMsg, setResendMsg] = useState<string | null>(null);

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
            setErrorMsg('Ingresa tu correo electrónico.');
            return;
        }
        setIsSubmitting(true);
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
        setIsSubmitting(false);
        if (error) setErrorMsg(error.message);
        else setRecoveryMsg('Enlace enviado a tu correo.');
    };

    return (
        <div className="space-y-5">
            {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs space-y-2">
                    <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" /> <span>{errorMsg}</span>
                    </div>
                    {errorMsg.toLowerCase().includes('confirmado') && email.includes('@') && (
                        <button
                            type="button"
                            disabled={isResending}
                            onClick={async () => {
                                setIsResending(true);
                                setResendMsg(null);
                                const r = await resendConfirmation(email.trim());
                                setIsResending(false);
                                setResendMsg(r.success ? (r.message || 'Enlace reenviado.') : (r.error || 'Error al reenviar.'));
                            }}
                            className="text-[11px] font-bold underline text-red-800 hover:text-red-950 cursor-pointer disabled:opacity-50"
                        >
                            {isResending ? 'Reenviando...' : 'Reenviar correo de confirmación'}
                        </button>
                    )}
                    {resendMsg && <p className="text-[11px] font-semibold text-emerald-700">{resendMsg}</p>}
                </div>
            )}

            {!isRecoveryView ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Correo Electrónico</label>
                        <div className="relative">
                            <Mail className="w-5 h-5 absolute left-4 top-3.5 text-slate-400" />
                            <input
                                type="email"
                                autoComplete="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="tu-correo@fajaext.com"
                                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0e1b29] focus:border-transparent transition-all"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Contraseña</label>
                        <div className="relative">
                            <Lock className="w-5 h-5 absolute left-4 top-3.5 text-slate-400" />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full pl-12 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0e1b29] focus:border-transparent transition-all"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-3.5 text-slate-400 hover:text-slate-600"
                            >
                                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="button"
                            onClick={() => setIsRecoveryView(true)}
                            className="text-xs font-bold text-[#0e1b29] hover:text-[#d9251d] transition-colors"
                        >
                            ¿Olvidaste tu contraseña?
                        </button>
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-3.5 bg-[#0e1b29] hover:bg-[#1a2c3f] text-white font-bold text-sm rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
                    >
                        {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Iniciar Sesión'}
                    </button>
                </form>
            ) : (
                <form onSubmit={handlePasswordRecovery} className="space-y-4 animate-in fade-in">
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 mb-2">
                        Ingresa tu correo para recibir un enlace de recuperación.
                    </div>

                    {recoveryMsg && (
                        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs font-bold text-center">
                            {recoveryMsg}
                        </div>
                    )}

                    <div>
                        <div className="relative">
                            <Mail className="w-5 h-5 absolute left-4 top-3.5 text-slate-400" />
                            <input
                                type="email"
                                autoComplete="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Ingresa tu correo registrado"
                                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0e1b29]"
                            />
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setIsRecoveryView(false)}
                            className="flex-1 py-3.5 border border-slate-300 text-slate-700 rounded-xl font-bold text-sm hover:bg-slate-50 transition-colors"
                        >
                            Volver
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex-1 py-3.5 bg-[#d9251d] hover:bg-[#b81c15] text-white rounded-xl font-bold text-sm transition-colors"
                        >
                            {isSubmitting ? 'Enviando...' : 'Enviar Enlace'}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
};