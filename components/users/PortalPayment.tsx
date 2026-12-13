'use client';

import React, { useState, useEffect } from 'react';
import {
    Building2, Copy, Check, Clock, CheckCircle2, AlertCircle, Lock, Edit3
} from 'lucide-react';
import { AppUser } from '@/lib/types';
import { getDailyExchangeRate } from '@/lib/currency';

interface PortalPaymentProps {
    currentUser: AppUser;
    step3Complete: boolean;
    onUpload: (metadata: {
        referenceCode: string;
        method: 'pago_movil' | 'zelle';
        amountPaid: number;
        currency: 'VES' | 'USD';
        paymentDate: string;
        exchangeRateUsed: number | null;
    }) => Promise<{ success: boolean; error?: string }>;
}

export const PortalPayment: React.FC<PortalPaymentProps> = ({
    currentUser,
    step3Complete,
    onUpload
}) => {
    // --- State ---
    // 1. Initialize method based on what's saved in the DB (if any)
    const [method, setMethod] = useState<'local' | 'zelle'>(
        currentUser.payment_method === 'zelle' ? 'zelle' : 'local'
    );

    // 2. Initialize status
    const [status, setStatus] = useState<'unpaid' | 'pending' | 'approved'>(
        currentUser.payment_state === 'approved' || currentUser.payment_state === 'completed' ? 'approved' :
            currentUser.payment_state === 'pending_review' ? 'pending' :
                'unpaid'
    );

    // 3. Initialize form fields with current DB values (Fixes the "Cannot redeclare" error by having only ONE declaration)
    const [referenceCode, setReferenceCode] = useState(currentUser.reference_code || '');
    const [paymentDate, setPaymentDate] = useState(
        currentUser.payment_date || new Date().toISOString().split('T')[0]
    );

    // UI State
    const [copied, setCopied] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Exchange Rate State
    const [exchangeRate, setExchangeRate] = useState<number | null>(null);
    const [rateDate, setRateDate] = useState<string>('');
    const [isLoadingRate, setIsLoadingRate] = useState(true);

    // Security Check
    const canAccessPayment = currentUser.status === 'aprobado' || Boolean(currentUser.allowUnverifiedPayment);

    // --- Effects ---
    useEffect(() => {
        let mounted = true;
        getDailyExchangeRate().then((res) => {
            if (mounted && res.success && res.rate) {
                setExchangeRate(res.rate);
                setRateDate(new Date().toLocaleDateString('es-VE'));
            }
            if (mounted) setIsLoadingRate(false);
        });
        return () => { mounted = false; };
    }, []);

    useEffect(() => {
        if (step3Complete) setStatus('approved');
    }, [step3Complete]);

    // --- Calculations ---
    const amountUSD = 30.00;
    const amountVES = exchangeRate ? (amountUSD * exchangeRate).toFixed(2) : '...';
    const currentAmount = method === 'local' ? Number(amountVES) : amountUSD;
    const currentCurrency = method === 'local' ? 'VES' : 'USD';

    // --- Handlers ---
    const handleCopyDetails = () => {
        const text = method === 'local'
            ? `Pago Móvil\nBanco: ${process.env.NEXT_PUBLIC_BANK_NAME || 'Banesco'}\nTeléfono: ${process.env.NEXT_PUBLIC_BANK_PHONE || '(0424)-2781828'}\nCédula: ${process.env.NEXT_PUBLIC_BANK_ID || 'V-27.391.500'}\nMonto: Bs. ${amountVES}\nFecha: ${paymentDate}`
            : `Zelle\nEmail: ${process.env.NEXT_PUBLIC_ZELLE_EMAIL || 'pagos@fajaext.com'}\nNombre: ${process.env.NEXT_PUBLIC_ZELLE_NAME || 'FajaExt Corp'}\nMonto: $${amountUSD.toFixed(2)}\nFecha: ${paymentDate}`;

        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleSubmit = async () => {
        setErrorMsg(null);

        if (method === 'local' && !exchangeRate) {
            setErrorMsg('Esperando la tasa de cambio...');
            return;
        }
        if (!referenceCode.trim() || referenceCode.length < 4) {
            setErrorMsg('Ingresa un número de referencia válido.');
            return;
        }

        setIsSubmitting(true);
        setStatus('pending');

        const res = await onUpload({
            referenceCode: referenceCode.trim(),
            method: method === 'local' ? 'pago_movil' : 'zelle',
            amountPaid: currentAmount,
            currency: currentCurrency,
            paymentDate,
            exchangeRateUsed: method === 'local' ? exchangeRate : null,
        });

        setIsSubmitting(false);

        if (!res.success) {
            setStatus('unpaid');
            setErrorMsg(res.error || 'Error al procesar el pago.');
        }
    };

    const handleEditTransfer = () => {
        setStatus('unpaid');
        setErrorMsg(null);
        // Since state is already initialized from currentUser, we don't need to set it again here.
    };

    // --- Render Helpers ---
    const isZelle = method === 'zelle';
    const accentColor = isZelle ? 'text-[#6f42c1]' : 'text-[#00439c]';
    const accentBg = isZelle ? 'bg-[#6f42c1]' : 'bg-[#00439c]';
    const accentBorder = isZelle ? 'border-[#6f42c1]' : 'border-[#00439c]';
    const accentRing = isZelle ? 'focus:border-[#6f42c1]' : 'focus:border-[#00439c]';

    // ... (The rest of your return JSX remains exactly the same) ...

    return (
        <div className="bg-white rounded-2xl p-6 shadow-lg border border-white/10 flex-1 flex flex-col text-[#0e1b29]">
            {/* Header */}
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Datos de Pago</h3>
                {status === 'unpaid' && canAccessPayment && (
                    <span className="px-2 py-0.5 bg-[#d9251d] text-white text-[10px] font-bold rounded shadow-sm">Pendiente</span>
                )}
                {status === 'pending' && (
                    <span className="px-2 py-0.5 bg-amber-500 text-white text-[10px] font-bold rounded shadow-sm">En Revisión</span>
                )}
                {status === 'approved' && (
                    <span className="px-2 py-0.5 bg-emerald-500 text-white text-[10px] font-bold rounded shadow-sm">Aprobado</span>
                )}
            </div>

            {/* 1. LOCKED STATE */}
            {!canAccessPayment && (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                    <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                        <Lock className="w-8 h-8 text-slate-400" />
                    </div>
                    <h4 className="text-lg font-black text-[#0e1b29] mb-2">Pago Bloqueado</h4>
                    <p className="text-sm text-slate-500 max-w-xs mb-4">
                        Tu cuenta está en proceso de validación. Una vez que un administrador apruebe tus documentos, los datos bancarios se desbloquearán aquí.
                    </p>
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border bg-slate-50 text-slate-500 border-slate-200">
                        <Clock className="w-4 h-4" /> Esperando Aprobación
                    </div>
                </div>
            )}

            {/* 2. UNPAID STATE */}
            {canAccessPayment && status === 'unpaid' && (
                <div className="flex-1 flex flex-col">
                    {/* ADD THIS NOTICE */}
                    {currentUser.status !== 'aprobado' && (
                        <div className="mb-4 p-2.5 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-lg flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>Pago habilitado por un administrador mientras tu expediente sigue en revisión.</span>
                        </div>
                    )}
                    <p className="text-xs text-slate-500 mb-4">
                        Para procesar tu trámite, realiza un pago de <strong className="text-[#0e1b29]">$30.00</strong> utilizando cualquiera de los siguientes métodos y registra tu código de referencia.
                    </p>

                    {/* Tabs */}
                    <div className="flex gap-2 mb-4 bg-slate-100 p-1 rounded-xl border border-[#0e1b29]/10">
                        <button
                            onClick={() => setMethod('local')}
                            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors ${method === 'local' ? `bg-white shadow-sm ${accentColor} ${accentBorder} border` : 'text-slate-500'}`}
                        >
                            Pago Móvil (Bs.)
                        </button>
                        <button
                            onClick={() => setMethod('zelle')}
                            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors ${method === 'zelle' ? `bg-white shadow-sm ${accentColor} ${accentBorder} border` : 'text-slate-500'}`}
                        >
                            Zelle (USD)
                        </button>
                    </div>

                    {/* Bank Details Box */}
                    <div className={`rounded-xl p-4 border mb-4 relative ${isZelle ? 'bg-purple-50/50 border-purple-100' : 'bg-blue-50/50 border-blue-100'}`}>
                        <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-sm">
                            {method === 'local' ? (
                                <>
                                    <div>
                                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-0.5">Banco</p>
                                        <p className="font-bold flex items-center gap-1.5">
                                            <Building2 className="w-4 h-4 text-[#00439c]" />
                                            {process.env.NEXT_PUBLIC_BANK_NAME || 'Banesco'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-0.5">Teléfono</p>
                                        <p className="font-bold">{process.env.NEXT_PUBLIC_BANK_PHONE || '(0424)-2781828'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-0.5">Cédula</p>
                                        <p className="font-bold">{process.env.NEXT_PUBLIC_BANK_ID || 'V-27.391.500'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-0.5">Monto (Bs.)</p>
                                        <p className="font-bold text-[#d9251d]">
                                            {isLoadingRate ? 'Calculando...' : `Bs. ${amountVES}`}
                                        </p>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div>
                                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-0.5">Banco</p>
                                        <p className="font-bold flex items-center gap-1.5">
                                            <Building2 className="w-4 h-4 text-[#6f42c1]" /> Zelle
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-0.5">Correo</p>
                                        <p className="font-bold">{process.env.NEXT_PUBLIC_ZELLE_EMAIL || 'pagos@fajaext.com'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-0.5">Nombre</p>
                                        <p className="font-bold">{process.env.NEXT_PUBLIC_ZELLE_NAME || 'FajaExt Corp'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-0.5">Monto (USD)</p>
                                        <p className="font-bold text-[#d9251d]">${amountUSD.toFixed(2)}</p>
                                    </div>
                                </>
                            )}
                        </div>
                        <button
                            onClick={handleCopyDetails}
                            className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center bg-white border border-slate-200 rounded-lg shadow-sm hover:text-slate-700 transition-colors"
                            title="Copiar datos"
                        >
                            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                        </button>

                        {method === 'local' && exchangeRate && (
                            <p className="text-[10px] text-slate-400 mt-3 pt-3 border-t border-blue-100">
                                Tasa BCV aplicada ({rateDate}): {exchangeRate.toFixed(2)} Bs/USD
                            </p>
                        )}
                    </div>

                    {/* Error Message */}
                    {errorMsg && (
                        <div className="mb-4 p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
                        </div>
                    )}

                    {/* Form Inputs */}
                    <div className="space-y-3 mb-4 mt-auto">
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[11px] font-bold text-slate-500 uppercase mb-1 block">Fecha del Pago</label>
                                <input
                                    type="date"
                                    value={paymentDate}
                                    max={new Date().toISOString().split('T')[0]}
                                    onChange={(e) => setPaymentDate(e.target.value)}
                                    className={`w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none ${accentRing}`}
                                />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-500 uppercase mb-1 block">Número de Referencia</label>
                                <input
                                    type="text"
                                    value={referenceCode}
                                    onChange={(e) => setReferenceCode(e.target.value)}
                                    placeholder="Ej. 12345678"
                                    className={`w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none ${accentRing}`}
                                />
                            </div>
                        </div>

                        <button
                            onClick={handleSubmit}
                            disabled={isSubmitting || !referenceCode || !paymentDate}
                            className={`w-full py-3 rounded-xl flex items-center justify-center gap-2 font-bold text-sm transition-all shadow-sm ${isSubmitting || !referenceCode || !paymentDate
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                : `${accentBg} hover:opacity-90 text-white cursor-pointer`
                                }`}
                        >
                            {isSubmitting ? <Clock className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
                            {isSubmitting ? 'Procesando...' : 'Registrar Pago'}
                        </button>
                    </div>
                </div>
            )}

            {(status === 'pending' || status === 'approved') && (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${status === 'approved' ? 'bg-emerald-100' : 'bg-amber-100'}`}>
                        {status === 'approved'
                            ? <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                            : <Clock className="w-8 h-8 text-amber-600" />
                        }
                    </div>
                    <h4 className="text-lg font-black text-[#0e1b29] mb-2">
                        {status === 'approved' ? '¡Pago Confirmado!' : 'Verificando Transferencia'}
                    </h4>
                    <p className="text-sm text-slate-500 max-w-xs mb-6">
                        {status === 'approved'
                            ? 'Hemos confirmado la recepción de tu pago. Tu proceso continúa.'
                            : 'Tu código de referencia ha sido registrado. Un administrador está verificando la transacción en el banco. Este proceso puede tardar unas horas.'}
                    </p>

                    {status === 'pending' && (
                        <div className="flex flex-col items-center gap-3 w-full">
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border bg-amber-50 text-amber-700 border-amber-200">
                                <Clock className="w-4 h-4" /> Pendiente por Revisión
                            </div>

                            {/* NEW: Edit Button */}
                            <button
                                onClick={handleEditTransfer}
                                className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors border border-slate-200"
                            >
                                <Edit3 className="w-3.5 h-3.5" />
                                Corregir Datos de Transferencia
                            </button>
                        </div>
                    )}

                    {status === 'approved' && (
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border bg-emerald-50 text-emerald-700 border-emerald-200">
                            <CheckCircle2 className="w-4 h-4" /> Confirmado
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};