'use client';

import React, { useState } from 'react';
import {
    Phone,
    Mail,
    CheckCircle2,
    Clock,
    MoreVertical,
    Key,
    Hash,
    ExternalLink,
    Copy,
    Paperclip,
    Check,
    Building2,
    DollarSign,
    AlertCircle
} from 'lucide-react';

export default function BricklineDashboardPreview() {
    const bgImageUrl = "/images/HAMACA.jpg";
    const [activeDocTab, setActiveDocTab] = useState<'id' | 'work_proof'>('id');
    const [copied, setCopied] = useState(false);
    const [fileAttached, setFileAttached] = useState<string | null>(null);

    // Payment Widget State
    const [paymentMethod, setPaymentMethod] = useState<'local' | 'zelle'>('local');
    const [paymentStatus, setPaymentStatus] = useState<'unpaid' | 'pending' | 'approved'>('unpaid');

    const openModal = (type: string) => {
        alert(`Opening ${type} modal`);
    };

    const handleCopyDetails = () => {
        let details = "";
        if (paymentMethod === 'local') {
            details = `Tipo: Pago Móvil\nBanco: Banesco (0134)\nTeléfono: (0424)-2781828\nCédula: V-27.391.500\nMonto: Bs. 1.200,00`;
        } else {
            details = `Tipo: Zelle\nEmail: pagos@fajaext.com\nNombre: FajaExt Corp\nMonto: $30.00`;
        }
        navigator.clipboard.writeText(details);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleSubmitPayment = () => {
        // Simulate API call
        setPaymentStatus('pending');
    };

    return (
        <div className="min-h-screen bg-[#0e1b29] text-white font-sans pb-20">

            {/* 1. HERO SECTION */}
            <div className="relative w-full h-[400px] overflow-hidden">
                <img
                    src={bgImageUrl}
                    alt="Consorcio Petrolero Hamaca"
                    className="absolute inset-0 w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e1b29] via-[#0e1b29]/60 to-black/30"></div>

                <header className="relative z-10 px-6 py-4 flex items-center justify-between border-b border-white/10">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#d9251d] flex items-center justify-center text-white font-black text-xl">
                            F
                        </div>
                        <span className="font-black text-xl tracking-tight text-white">FAJA<span className="text-[#d9251d]">EXT</span></span>
                    </div>

                    <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-white/70">
                        <a href="#" className="text-white border-b-2 border-[#d9251d] pb-1">Expediente</a>
                        <a href="#" className="hover:text-white transition-colors">Noticias</a>
                        <a href="#" className="hover:text-white transition-colors">Soporte</a>
                    </nav>

                    <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md text-white flex items-center justify-center text-xs font-bold border border-white/20">
                            RT
                        </div>
                    </div>
                </header>

                <div className="relative z-10 max-w-[1200px] mx-auto px-6 pt-16 flex justify-between items-end">
                    <div>
                        <div className="text-xs font-bold text-white/60 uppercase tracking-widest mb-2 flex items-center gap-2">
                            Mi Portal <span className="text-white/30">/</span> Expediente
                        </div>
                        <h1 className="text-5xl font-black tracking-tight text-white mb-2 drop-shadow-md">
                            Registro Test.
                        </h1>
                        <p className="text-2xl text-white/80 font-medium tracking-tight drop-shadow-sm">
                            En validación oficial, registrado desde Octubre.
                        </p>

                        <div className="flex flex-wrap items-center gap-3 mt-6">
                            <span className="flex items-center gap-1.5 px-3 py-1.5 bg-[#d9251d] text-white rounded-full text-xs font-bold shadow-lg border border-[#0e1b29]/20">
                                <Clock className="w-3.5 h-3.5" /> En Validación
                            </span>
                            <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 backdrop-blur-md text-white rounded-full text-xs font-semibold border border-white/20">
                                UID: REF-AUD-400894
                            </span>
                            <span className="text-white/30">•</span>
                            <span className="flex items-center gap-1.5 text-sm text-white/90 font-medium">
                                <Phone className="w-4 h-4 text-white/60" /> 414-1234567
                            </span>
                            <span className="text-white/30">•</span>
                            <span className="flex items-center gap-1.5 text-sm text-white/90 font-medium">
                                <Mail className="w-4 h-4 text-white/60" /> fajaext@gmail.com
                            </span>
                        </div>
                    </div>

                    <div className="hidden md:flex items-center gap-2 mb-2">
                        <button
                            onClick={() => openModal('password_change')}
                            className="w-10 h-10 rounded-full bg-white border border-[#0e1b29]/30 flex items-center justify-center text-[#0e1b29] hover:bg-gray-200 transition-colors shadow-sm"
                            title="Cambiar Contraseña"
                        >
                            <Key className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => openModal('email_change')}
                            className="w-10 h-10 rounded-full bg-white border border-[#0e1b29]/30 flex items-center justify-center text-[#0e1b29] hover:bg-gray-200 transition-colors shadow-sm"
                            title="Cambiar Correo"
                        >
                            <Mail className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => openModal('number_change')}
                            className="w-10 h-10 rounded-full bg-white border border-[#0e1b29]/30 flex items-center justify-center text-[#0e1b29] hover:bg-gray-200 transition-colors shadow-sm"
                            title="Cambiar Teléfono"
                        >
                            <Hash className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-[#0e1b29] to-transparent z-10 pointer-events-none"></div>
            </div>

            {/* 2. FLOATING DASHBOARD CONTENT */}
            <main className="relative z-20 max-w-[1200px] mx-auto px-6 -mt-8">

                {/* Progress Bar */}
                <div className="bg-[#0e1b29] rounded-full p-1.5 flex items-center shadow-2xl mb-8 border border-white/20 overflow-hidden">
                    <div className="flex-1 flex items-center justify-between px-4 sm:px-6">
                        <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-full bg-[#d9251d] flex items-center justify-center text-white shadow-sm">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                            </div>
                            <span className="text-xs font-bold text-white whitespace-nowrap">Registro</span>
                        </div>
                        <div className="flex-1 h-px bg-white/20 mx-4"></div>
                        <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-full bg-[#d9251d] flex items-center justify-center text-white text-[10px] font-bold shadow-sm">
                                2
                            </div>
                            <span className="text-xs font-bold text-white whitespace-nowrap">Validación</span>
                        </div>
                        <div className="flex-1 h-px bg-white/20 mx-4"></div>
                        <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-full bg-[#00439c] flex items-center justify-center text-white text-[10px] font-bold shadow-[0_0_8px_#00439c] border border-white/20">
                                3
                            </div>
                            <span className="text-xs font-bold text-white whitespace-nowrap">Pago</span>
                        </div>
                        <div className="flex-1 h-px bg-white/20 mx-4"></div>
                        <div className="flex items-center gap-2 opacity-50">
                            <div className="w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center text-slate-400 text-[10px] font-bold border border-white/10">
                                4
                            </div>
                            <span className="text-xs font-bold text-slate-400 whitespace-nowrap">Exportación</span>
                        </div>
                    </div>
                </div>

                {/* Grid Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">

                    {/* Left Column */}
                    <div className="lg:col-span-7 flex flex-col space-y-6">

                        {/* Main Info Card */}
                        <div className="bg-white rounded-2xl p-6 shadow-lg border border-white/10">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Ficha del Titular</h3>
                                <MoreVertical className="w-4 h-4 text-slate-400" />
                            </div>

                            <div className="space-y-4">
                                <div className="flex justify-between border-b border-[#0e1b29]/10 pb-3">
                                    <span className="text-sm text-slate-500">Nombre Legal</span>
                                    <span className="text-sm font-bold text-[#0e1b29]">Registro Test</span>
                                </div>
                                <div className="flex justify-between border-b border-[#0e1b29]/10 pb-3">
                                    <span className="text-sm text-slate-500">Cédula</span>
                                    <span className="text-sm font-bold text-[#0e1b29]">V-123456</span>
                                </div>
                                <div className="flex justify-between border-b border-[#0e1b29]/10 pb-3">
                                    <span className="text-sm text-slate-500">Empresa</span>
                                    <span className="text-sm font-bold text-[#0e1b29]">Otros</span>
                                </div>
                                <div className="flex justify-between pb-1">
                                    <span className="text-sm text-slate-500">Lote Asignado</span>
                                    <span className="text-sm font-bold text-[#d9251d]">Lote Inicial 01</span>
                                </div>
                            </div>
                        </div>

                        {/* PAYMENT WIDGET */}
                        <div className="bg-white rounded-2xl p-6 shadow-lg border border-white/10 flex-1 flex flex-col">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Datos de Pago</h3>
                                {paymentStatus === 'unpaid' && (
                                    <span className="px-2 py-0.5 bg-[#d9251d] text-white text-[10px] font-bold rounded shadow-sm">Pendiente de Pago</span>
                                )}
                            </div>

                            {paymentStatus === 'unpaid' ? (
                                <>
                                    {/* Tabs for Local vs Zelle */}
                                    <div className="flex gap-2 mb-4 bg-slate-100 p-1 rounded-xl border border-[#0e1b29]/10">
                                        <button
                                            onClick={() => setPaymentMethod('local')}
                                            className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-lg transition-colors ${paymentMethod === 'local' ? 'bg-white shadow-sm text-[#0e1b29] border border-[#0e1b29]/20' : 'text-slate-500 hover:text-slate-700'
                                                }`}
                                        >
                                            <img src="https://upload.wikimedia.org/wikipedia/commons/7/7b/Flag_of_Venezuela_%28state%29.svg" alt="VE" className="w-4 h-3 object-cover rounded-sm" />
                                            Pago Móvil (Bs.)
                                        </button>
                                        <button
                                            onClick={() => setPaymentMethod('zelle')}
                                            className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-lg transition-colors ${paymentMethod === 'zelle' ? 'bg-white shadow-sm text-[#0e1b29] border border-[#0e1b29]/20' : 'text-slate-500 hover:text-slate-700'
                                                }`}
                                        >
                                            <DollarSign className="w-4 h-4 text-emerald-600" />
                                            Zelle (USD)
                                        </button>
                                    </div>

                                    {/* Bank Details Box */}
                                    <div className="bg-slate-50 rounded-xl p-4 border border-[#0e1b29]/10 mb-6 relative group">
                                        <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-sm">
                                            {paymentMethod === 'local' ? (
                                                <>
                                                    <div>
                                                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-0.5">Banco</p>
                                                        <p className="font-bold text-[#0e1b29] flex items-center gap-1.5">
                                                            <Building2 className="w-4 h-4 text-[#00439c]" /> Banesco (0134)
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-0.5">Teléfono</p>
                                                        <p className="font-bold text-[#0e1b29]">(0424)-2781828</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-0.5">Cédula / RIF</p>
                                                        <p className="font-bold text-[#0e1b29]">V-27.391.500</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-0.5">Monto</p>
                                                        <p className="font-bold text-[#d9251d]">Bs. 1.200,00</p>
                                                    </div>
                                                </>
                                            ) : (
                                                <>
                                                    <div>
                                                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-0.5">Banco</p>
                                                        <p className="font-bold text-[#0e1b29] flex items-center gap-1.5">
                                                            <Building2 className="w-4 h-4 text-[#00439c]" /> Zelle
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-0.5">Correo</p>
                                                        <p className="font-bold text-[#0e1b29]">pagos@fajaext.com</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-0.5">Nombre</p>
                                                        <p className="font-bold text-[#0e1b29]">FajaExt Corp</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-0.5">Monto</p>
                                                        <p className="font-bold text-[#d9251d]">$30.00</p>
                                                    </div>
                                                </>
                                            )}
                                        </div>

                                        <button
                                            onClick={handleCopyDetails}
                                            className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center bg-white border border-slate-200 rounded-lg shadow-sm text-slate-500 hover:text-[#00439c] hover:border-[#00439c] transition-colors"
                                            title="Copiar datos"
                                        >
                                            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                                        </button>
                                    </div>

                                    {/* Upload Bar */}
                                    <div className="mt-auto">
                                        <p className="text-xs font-bold text-[#0e1b29] mb-2">Adjuntar comprobante de transferencia</p>
                                        <div className="flex items-center gap-2">
                                            <div className="relative flex-1">
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0];
                                                        if (file) setFileAttached(file.name);
                                                    }}
                                                />
                                                <div className="flex items-center gap-3 w-full bg-[#00529b] border border-[#004380] rounded-xl px-4 py-3 hover:bg-[#004380] transition-colors shadow-sm">
                                                    <Paperclip className={`w-5 h-5 ${fileAttached ? 'text-white' : 'text-blue-200'}`} />
                                                    <span className={`text-sm truncate ${fileAttached ? 'text-white font-bold' : 'text-blue-100'}`}>
                                                        {fileAttached ? fileAttached : "Seleccionar imagen (JPG, PNG)"}
                                                    </span>
                                                </div>
                                            </div>
                                            <button
                                                onClick={handleSubmitPayment}
                                                className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all shadow-sm border ${fileAttached
                                                    ? 'bg-[#d9251d] hover:bg-red-700 text-white border-[#b81c15]'
                                                    : 'bg-slate-200 text-slate-400 border-slate-300 cursor-not-allowed'
                                                    }`}
                                                disabled={!fileAttached}
                                                title="Enviar comprobante"
                                            >
                                                <Check className="w-6 h-6" />
                                            </button>
                                        </div>
                                    </div>

                                </>
                            ) : (
                                // PAYMENT COMPLETE STATE
                                <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${paymentStatus === 'approved' ? 'bg-emerald-100' : 'bg-amber-100'
                                        }`}>
                                        {paymentStatus === 'approved'
                                            ? <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                                            : <Clock className="w-8 h-8 text-amber-600" />
                                        }
                                    </div>

                                    <h4 className="text-lg font-black text-[#0e1b29] mb-2">
                                        {paymentStatus === 'approved' ? '¡Pago Aprobado!' : 'Comprobante Enviado'}
                                    </h4>

                                    <p className="text-sm text-slate-500 max-w-xs mb-6">
                                        {paymentStatus === 'approved'
                                            ? 'Tu pago ha sido verificado y aprobado exitosamente por el administrador. Tu expediente está listo para el siguiente paso.'
                                            : 'Tu comprobante ha sido recibido. Un administrador lo revisará y aprobará en las próximas horas hábiles.'
                                        }
                                    </p>

                                    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border ${paymentStatus === 'approved'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-amber-50 text-amber-700 border-amber-200'
                                        }`}>
                                        {paymentStatus === 'approved' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                                        {paymentStatus === 'approved' ? 'Revisado y Aprobado' : 'Pendiente por Revisión'}
                                    </div>
                                </div>
                            )}
                        </div>

                    </div>

                    {/* Right Column */}
                    <div className="lg:col-span-5 flex flex-col space-y-6">

                        {/* ID Document Preview */}
                        <div className="bg-white rounded-2xl p-6 shadow-lg border border-white/10">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Documentos Digitalizados</h3>
                                <span className="px-2 py-0.5 bg-red-50 text-[#d9251d] border border-red-200 text-[10px] font-bold rounded">Pendiente</span>
                            </div>

                            <div className="flex gap-2 mb-4 bg-slate-100 p-1 rounded-xl border border-[#0e1b29]/10">
                                <button
                                    onClick={() => setActiveDocTab('id')}
                                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${activeDocTab === 'id'
                                        ? 'bg-white shadow-sm text-[#0e1b29] border border-[#0e1b29]/20'
                                        : 'text-slate-500 hover:text-slate-700'
                                        }`}
                                >
                                    Cédula
                                </button>
                                <button
                                    onClick={() => setActiveDocTab('work_proof')}
                                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${activeDocTab === 'work_proof'
                                        ? 'bg-white shadow-sm text-[#0e1b29] border border-[#0e1b29]/20'
                                        : 'text-slate-500 hover:text-slate-700'
                                        }`}
                                >
                                    Comprobante
                                </button>
                            </div>

                            <div className="w-full h-48 bg-slate-50 rounded-xl mb-4 border border-[#0e1b29]/20 flex items-center justify-center text-slate-400 relative overflow-hidden group">
                                {activeDocTab === 'id' ? (
                                    <span>[Imagen de la Cédula]</span>
                                ) : (
                                    <span>[Imagen del Comprobante BANAVIH]</span>
                                )}
                                <div className="absolute inset-0 bg-[#0e1b29]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                                    <button className="px-3 py-1.5 bg-white text-[#0e1b29] rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-lg border border-[#0e1b29]/20">
                                        <ExternalLink className="w-3 h-3" /> Ver Completo
                                    </button>
                                </div>
                            </div>

                            <button className="w-full py-2.5 bg-[#00439c] hover:bg-[#00337a] text-white text-sm font-bold rounded-xl transition-colors shadow-sm border border-[#0e1b29]/30">
                                Actualizar Documento
                            </button>
                        </div>

                        {/* Dark Task/Action Card */}
                        <div className="bg-[#0e1b29] rounded-2xl p-6 shadow-2xl text-white border border-white/20 flex-1 flex flex-col justify-between">
                            <div>
                                <div className="flex justify-between items-center mb-6">
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Acciones Requeridas</h3>
                                    <span className="text-xs font-bold text-[#d9251d] bg-red-500/10 px-2 py-0.5 rounded-full">
                                        {paymentStatus === 'unpaid' ? '2 Pendientes' : '1 Pendiente'}
                                    </span>
                                </div>

                                <div className="space-y-4 mb-6">
                                    <div className="flex items-start gap-3">
                                        <div className="mt-0.5 w-4 h-4 rounded border border-slate-500 shrink-0"></div>
                                        <div>
                                            <p className="text-sm font-bold text-white">Subir comprobante BANAVIH</p>
                                            <p className="text-[11px] text-slate-400">Requerido para validación</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <div className={`mt-0.5 w-4 h-4 rounded border shrink-0 flex items-center justify-center ${paymentStatus === 'unpaid' ? 'border-slate-500' : 'bg-emerald-500 border-emerald-500'
                                            }`}>
                                            {paymentStatus !== 'unpaid' && <Check className="w-3 h-3 text-white" />}
                                        </div>
                                        <div>
                                            <p className={`text-sm font-bold ${paymentStatus !== 'unpaid' ? 'text-slate-400 line-through' : 'text-white'}`}>
                                                Realizar pago de trámite
                                            </p>
                                            <p className="text-[11px] text-slate-400">Monto: $30.00</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <button className="w-full flex items-center justify-center gap-2 py-3 bg-[#d9251d] hover:bg-red-700 text-white text-sm font-bold rounded-xl transition-colors shadow-sm border border-white/10">
                                <AlertCircle className="w-4 h-4" /> Crear Ticket de Soporte
                            </button>
                        </div>

                    </div>

                </div>
            </main>
        </div>
    );
}