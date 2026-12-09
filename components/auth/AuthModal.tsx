'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Mail,
  Lock,
  User,
  Phone,
  CreditCard,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import { useApp } from '@/components/auth/AppContext';
import { DocumentImage } from '@/lib/DocumentImage';
import { validateAndCompressIdImage } from '@/lib/imageValidation';
import { supabase } from '@/lib/supabase';

const COMPANY_OPTIONS = [
  'Otros',
  'Ameriven',
  'Petrozuata',
  'Otepi',
  'Sincor',
  'Costa Norte',
  'Cerro negro',
  'Apoyoman',
];

const REG_DRAFT_KEY = 'fajaext_registration_draft_v1';
const REG_LOCK_KEY = 'fajaext_reg_lock_v1';

export const AuthModal = () => {
  const {
    isAuthModalOpen,
    authModalTab,
    closeAuthModal,
    openAuthModal,
    login,
    register,
    users,
    tickets,
    createTicket,
  } = useApp();

  // 6-Stage Registration State (0..5)
  const [regStage, setRegStage] = useState<number>(0);
  const [acceptedEula, setAcceptedEula] = useState(false);
  const [eulaText, setEulaText] = useState<string>('Cargando términos y condiciones...');
  const [hasScrolledEulaToBottom, setHasScrolledEulaToBottom] = useState(false);
  const [lockedTicketId, setLockedTicketId] = useState<string | null>(null);
  const [partialMatchPhone, setPartialMatchPhone] = useState('');
  const [isPartialMatchView, setIsPartialMatchView] = useState(false);

  useEffect(() => {
    fetch('/api/eula')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.content) setEulaText(json.content);
      })
      .catch(() => { });
  }, []);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registration fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [idType, setIdType] = useState(true); // true = V-, false = E-
  const [idNumber, setIdNumber] = useState('');
  const [company, setCompany] = useState('Ameriven');
  const [idPhotoUrl, setIdPhotoUrl] = useState('');
  const [workProofUrl, setWorkProofUrl] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isRecoveryView, setIsRecoveryView] = useState(false);
  const [recoveryMsg, setRecoveryMsg] = useState<string | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const workProofInputRef = useRef<HTMLInputElement>(null);

  // Restore non-password registration draft & lock state from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const rawDraft = window.localStorage.getItem(REG_DRAFT_KEY);
      if (rawDraft) {
        const d = JSON.parse(rawDraft);
        if (typeof d.regStage === 'number') setRegStage(d.regStage);
        if (typeof d.acceptedEula === 'boolean') setAcceptedEula(d.acceptedEula);
        if (typeof d.email === 'string') setEmail(d.email);
        if (typeof d.idType === 'boolean') setIdType(d.idType);
        if (typeof d.idNumber === 'string') setIdNumber(d.idNumber);
        if (typeof d.fullName === 'string') setFullName(d.fullName);
        if (typeof d.phone === 'string') setPhone(d.phone);
        if (typeof d.company === 'string') setCompany(d.company);
        if (typeof d.idPhotoUrl === 'string') setIdPhotoUrl(d.idPhotoUrl);
        if (typeof d.workProofUrl === 'string') setWorkProofUrl(d.workProofUrl);
      }
      const rawLock = window.localStorage.getItem(REG_LOCK_KEY);
      if (rawLock) {
        setLockedTicketId(rawLock);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Persist non-password registration draft to localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        REG_DRAFT_KEY,
        JSON.stringify({
          regStage,
          acceptedEula,
          email,
          idType,
          idNumber,
          fullName,
          phone,
          company,
          idPhotoUrl,
          workProofUrl,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [regStage, acceptedEula, email, idType, idNumber, fullName, phone, company, idPhotoUrl, workProofUrl]);

  // Check if locked ticket has been closed by an admin (NODO FINAL / Resuelto)
  const isRegistrationLocked = React.useMemo(() => {
    if (!lockedTicketId) return false;
    const found = tickets.find((t) => t.id === lockedTicketId);
    if (found && (found.status === 'Resuelto' || found.nodes?.some((n) => n.type === 'end'))) {
      return false;
    }
    return true;
  }, [lockedTicketId, tickets]);

  const handleStage1Next = () => {
    setErrorMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    const cleanId = idNumber.replace(/\D/g, '');
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Por favor ingresa un correo electrónico válido.');
      return;
    }
    if (!cleanId || cleanId.length < 6) {
      setErrorMsg('El número de cédula debe contener al menos 6 dígitos.');
      return;
    }

    const emailMatch = users.find((u) => u.email.toLowerCase() === cleanEmail);
    const idMatch = users.find((u) => u.idNumber.replace(/\D/g, '') === cleanId);

    if (emailMatch && idMatch && emailMatch.id === idMatch.id) {
      // Exact match: skip Stage 2 and Stage 3, prefill known non-password fields, jump to Stage 4
      setFullName(emailMatch.fullName);
      setPhone(emailMatch.phone || '');
      setIdPhotoUrl(emailMatch.idPhotoUrl || '');
      setRegStage(4);
      return;
    }

    if (emailMatch || idMatch) {
      // Partial match: show contact support lock view
      setIsPartialMatchView(true);
      return;
    }

    // No match: proceed normally to Stage 2
    setRegStage(2);
  };

  const handlePartialMatchTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!partialMatchPhone.trim()) {
      setErrorMsg('Debes ingresar un número de teléfono de contacto.');
      return;
    }

    await createTicket({
      subject: `Coincidencia parcial en registro (${idNumber})`,
      category: 'Documentación',
      priority: 'Alta',
      message: `Coincidencia parcial detectada en Etapa 1. Correo: ${email.trim()}, Cédula: ${idNumber}, Teléfono de contacto: ${partialMatchPhone.trim()}.`,
    });

    const lockId = `LOCK-${Date.now()}`;
    setLockedTicketId(lockId);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(REG_LOCK_KEY, lockId);
    }
    setIsPartialMatchView(false);
  };


  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const result = await validateAndCompressIdImage(file);
    if (!result.valid || !result.dataUrl) {
      setErrorMsg(result.error || 'Imagen inválida.');
      return;
    }
    setIdPhotoUrl(result.dataUrl);
    setErrorMsg(null);
  };

  const handleWorkProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const result = await validateAndCompressIdImage(file);
    if (!result.valid || !result.dataUrl) {
      setErrorMsg(result.error || 'Imagen inválida.');
      return;
    }
    setWorkProofUrl(result.dataUrl);
    setErrorMsg(null);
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
    if (error) {
      setErrorMsg(error.message);
    } else {
      setRecoveryMsg('Se envió un enlace de recuperación a tu correo electrónico.');
    }
  };

  const useSampleId = (samplePath: string) => {
    setIdPhotoUrl(samplePath);
    setErrorMsg(null);
  };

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

    if (res.success) {
      closeAuthModal();
    } else {
      setErrorMsg(res.error || 'Credenciales incorrectas');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validation
    if (!fullName.trim()) {
      setErrorMsg('El nombre legal completo es requerido.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Por favor ingresa un correo electrónico válido.');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('El teléfono de contacto es requerido.');
      return;
    }
    // ID number must be digits
    const cleanId = idNumber.replace(/\D/g, '');
    if (!cleanId || cleanId.length < 6) {
      setErrorMsg('El número de documento de identidad debe contener solo dígitos (mínimo 6 números).');
      return;
    }
    if (!idPhotoUrl) {
      setErrorMsg('Debes subir o adjuntar la fotografía de tu documento de identidad / cédula.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden.');
      return;
    }

    setIsSubmitting(true);
    let finalIdPhotoUrl = idPhotoUrl;
    let finalWorkProofUrl = workProofUrl;

    try {
      if (idPhotoUrl.startsWith('data:')) {
        const uploadRes = await fetch('/api/upload-drive', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            dataUrl: idPhotoUrl,
            docType: 'cedula',
            idNumber: cleanId,
            idType,
            fullName,
            extension: 'jpg',
          }),
        });
        const uploadJson = await uploadRes.json().catch(() => ({}));
        if (!uploadRes.ok || !uploadJson.success || !uploadJson.url) {
          setIsSubmitting(false);
          setErrorMsg(uploadJson.error || 'Error al subir la foto de la cédula a Google Drive.');
          return;
        }
        finalIdPhotoUrl = uploadJson.url;
      }

      if (workProofUrl && workProofUrl.startsWith('data:')) {
        const wpRes = await fetch('/api/upload-drive', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            dataUrl: workProofUrl,
            docType: 'banavih',
            idNumber: cleanId,
            idType,
            fullName,
            extension: 'jpg',
          }),
        });
        const wpJson = await wpRes.json().catch(() => ({}));
        if (!wpRes.ok || !wpJson.success || !wpJson.url) {
          setIsSubmitting(false);
          setErrorMsg(wpJson.error || 'Error al subir la constancia laboral (BANAVIH) a Google Drive.');
          return;
        }
        finalWorkProofUrl = wpJson.url;
      }
    } catch {
      setIsSubmitting(false);
      setErrorMsg('Error de conexión al subir documentos a Google Drive.');
      return;
    }

    const res = await register({
      fullName,
      email,
      phone,
      idNumber: cleanId,
      idType,
      idPhotoUrl: finalIdPhotoUrl,
      workProofUrl: finalWorkProofUrl || undefined,
      company,
      password,
    });
    setIsSubmitting(false);

    if (res.success) {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(REG_DRAFT_KEY);
      }
    } else {
      setErrorMsg(res.error || 'No se pudo completar el registro.');
    }
  };

  const quickDemoLogin = (demoEmail: string) => {
    login(demoEmail);
  };

  return (
    <AnimatePresence>
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90dvh] flex flex-col border border-slate-200 overflow-hidden my-4"
          >
            {/* Header */}
            <div className="bg-[#0e1b29] text-white p-6 relative border-b-4 border-[#d9251d]">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-2.5 h-2.5 bg-[#d9251d] rounded-sm" />
                    <span className="text-xs uppercase tracking-widest text-slate-300 font-bold">
                      PetroLink • Portal Corporativo
                    </span>
                  </div>
                  <h2 className="text-2xl font-black tracking-tight text-white">
                    {authModalTab === 'login' ? 'Iniciar Sesión' : 'Registro de Cliente'}
                  </h2>
                </div>
                <button
                  onClick={closeAuthModal}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Tab navigation */}
              <div className="flex mt-6 bg-slate-900/60 p-1 rounded-lg border border-slate-700/60">
                <button
                  onClick={() => {
                    setErrorMsg(null);
                    openAuthModal('login');
                  }}
                  className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all ${authModalTab === 'login'
                    ? 'bg-[#d9251d] text-white shadow-md'
                    : 'text-slate-300 hover:text-white'
                    }`}
                >
                  Acceso al Sistema
                </button>
                <button
                  onClick={() => {
                    setErrorMsg(null);
                    openAuthModal('register');
                  }}
                  className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all ${authModalTab === 'register'
                    ? 'bg-[#d9251d] text-white shadow-md'
                    : 'text-slate-300 hover:text-white'
                    }`}
                >
                  Registro de Nuevo Usuario
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-6 flex-1 overflow-y-auto">
              {errorMsg && (
                <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {authModalTab === 'login' ? (
                <div className="space-y-6">
                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Correo Electrónico
                      </label>
                      <div className="relative">
                        <Mail className="w-5 h-5 absolute left-3 top-3 text-slate-400" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="tu-correo@petrolink.com"
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#d9251d] focus:border-transparent"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Contraseña
                      </label>
                      <div className="relative">
                        <Lock className="w-5 h-5 absolute left-3 top-3 text-slate-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#d9251d] focus:border-transparent"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                        >
                          {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full min-h-[44px] py-3 bg-[#d9251d] hover:bg-[#b81c15] disabled:opacity-60 text-white font-bold text-sm uppercase tracking-wider rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Iniciando sesión...</span>
                        </>
                      ) : (
                        <>
                          <span>Ingresar al Portal</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    <div className="text-center pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg(null);
                          setRecoveryMsg(null);
                          setIsRecoveryView(true);
                        }}
                        className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    </div>
                  </form>

                  {isRecoveryView && (
                    <form onSubmit={handlePasswordRecovery} className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
                      <div className="font-bold text-slate-900">Recuperar Contraseña</div>
                      {recoveryMsg && (
                        <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 font-semibold">
                          {recoveryMsg}
                        </div>
                      )}
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Ingresa tu correo registrado"
                        className="w-full min-h-[42px] px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setIsRecoveryView(false)}
                          className="min-h-[40px] px-3 py-1.5 border border-slate-300 rounded-lg font-bold text-slate-700 cursor-pointer"
                        >
                          Cerrar
                        </button>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="min-h-[40px] px-4 py-1.5 bg-[#0e1b29] text-white rounded-lg font-bold cursor-pointer"
                        >
                          {isSubmitting ? 'Enviando...' : 'Enviar Enlace'}
                        </button>
                      </div>
                    </form>
                  )}

                </div>
              ) : isRegistrationLocked ? (
                <div className="p-5 bg-amber-50 border-2 border-amber-300 rounded-xl space-y-3 text-xs text-amber-950">
                  <div className="flex items-center gap-2 font-black text-sm text-amber-900">
                    <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
                    <span>Registro Bloqueado por Verificación de Identidad</span>
                  </div>
                  <p>
                    Se detectó una coincidencia parcial en tus datos y se generó automáticamente un ticket de soporte (<span className="font-mono font-bold tabular-nums">{lockedTicketId}</span>).
                    Tu registro permanecerá bloqueado hasta que un administrador cierre el caso con un <strong>NODO FINAL</strong>.
                  </p>
                </div>
              ) : isPartialMatchView ? (
                <form onSubmit={handlePartialMatchTicketSubmit} className="space-y-4 text-slate-700 text-xs">
                  <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 space-y-1">
                    <strong className="block text-sm">Coincidencia Parcial Detectada</strong>
                    <p>
                      Solo uno de los datos ingresados (correo o cédula) coincide con un registro manual previo. Por seguridad, ingresa un teléfono de contacto para abrir un ticket de soporte.
                    </p>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 uppercase mb-1">Correo / Cédula</label>
                    <div className="p-2.5 bg-slate-100 rounded-lg font-mono text-slate-800 tabular-nums">
                      {email} • {idType ? 'V-' : 'E-'}{idNumber}
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 uppercase mb-1">Teléfono de Contacto *</label>
                    <input
                      type="tel"
                      required
                      value={partialMatchPhone}
                      onChange={(e) => setPartialMatchPhone(e.target.value)}
                      placeholder="+58 414-1234567"
                      className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900"
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setIsPartialMatchView(false)}
                      className="min-h-[40px] px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-700 cursor-pointer"
                    >
                      Volver
                    </button>
                    <button
                      type="submit"
                      className="min-h-[40px] px-4 py-2 bg-[#d9251d] hover:bg-[#b81c15] text-white font-bold rounded-lg cursor-pointer"
                    >
                      Crear Ticket y Solicitar Revisión
                    </button>
                  </div>
                </form>
              ) : (
                /* 6-STAGE REGISTRATION FORM (Stages 0 to 5) */
                <form onSubmit={handleRegisterSubmit} className="space-y-4 text-slate-700">
                  {/* Stage Stepper */}
                  <div className="grid grid-cols-6 gap-1.5 pb-2 border-b border-slate-200">
                    {[
                      { s: 0, label: 'EULA' },
                      { s: 1, label: 'ID/Correo' },
                      { s: 2, label: 'Datos' },
                      { s: 3, label: 'Documentos' },
                      { s: 4, label: 'Clave' },
                      { s: 5, label: 'Enviar' },
                    ].map((item) => (
                      <div
                        key={item.s}
                        className={`text-center py-1.5 px-1 rounded-lg text-[10px] font-bold uppercase tabular-nums ${regStage === item.s
                          ? 'bg-[#0e1b29] text-white'
                          : regStage > item.s
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-500'
                          }`}
                      >
                        {item.s}. {item.label}
                      </div>
                    ))}
                  </div>

                  {/* Stage 0: EULA (Loaded from EULA.mkd with Scroll-to-Bottom Lock) */}
                  {regStage === 0 && (
                    <div className="space-y-3 text-xs">
                      <div
                        onScroll={(e) => {
                          const el = e.currentTarget;
                          if (el.scrollTop + el.clientHeight >= el.scrollHeight - 12) {
                            setHasScrolledEulaToBottom(true);
                          }
                        }}
                        className="p-4 bg-slate-50 border border-slate-300 rounded-xl h-56 sm:h-72 overflow-y-auto text-slate-700 whitespace-pre-wrap leading-relaxed"
                      >
                        {eulaText}
                      </div>
                      {!hasScrolledEulaToBottom && (
                        <p className="text-[11px] font-semibold text-amber-700">
                          Desplázate hasta el final del acuerdo (EULA) para habilitar la aceptación.
                        </p>
                      )}
                      <label
                        className={`flex items-center gap-2.5 p-2.5 bg-slate-50 border border-slate-200 rounded-lg min-h-[44px] ${hasScrolledEulaToBottom ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
                          }`}
                      >
                        <input
                          type="checkbox"
                          disabled={!hasScrolledEulaToBottom}
                          checked={acceptedEula}
                          onChange={(e) => setAcceptedEula(e.target.checked)}
                          className="w-4 h-4 rounded text-[#d9251d]"
                        />
                        <span className="font-bold text-slate-800">Acepto los términos y condiciones</span>
                      </label>
                      <button
                        type="button"
                        disabled={!hasScrolledEulaToBottom || !acceptedEula}
                        onClick={() => setRegStage(1)}
                        className="w-full min-h-[42px] py-2.5 bg-[#d9251d] hover:bg-[#b81c15] disabled:bg-slate-300 text-white font-bold text-xs uppercase rounded-lg cursor-pointer disabled:cursor-not-allowed"
                      >
                        Continuar a Etapa 1
                      </button>
                    </div>
                  )}

                  {/* Stage 1: Email and ID */}
                  {regStage === 1 && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Correo Electrónico *</label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="usuario@dominio.com"
                          className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Cédula *</label>
                        <div className="flex gap-2">
                          <select
                            value={idType ? 'V' : 'E'}
                            onChange={(e) => setIdType(e.target.value === 'V')}
                            className="min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-bold text-slate-800"
                          >
                            <option value="V">V-</option>
                            <option value="E">E-</option>
                          </select>
                          <input
                            type="text"
                            inputMode="numeric"
                            dir="ltr"
                            value={idNumber}
                            onChange={(e) => setIdNumber(e.target.value.replace(/\D/g, ''))}
                            placeholder="Ej. 18492043"
                            className="flex-1 min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-mono text-slate-900 tabular-nums"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2 justify-between pt-2">
                        <button type="button" onClick={() => setRegStage(0)} className="min-h-[40px] px-4 py-2 border border-slate-300 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1">
                          <ArrowLeft className="w-3.5 h-3.5" /> Atrás
                        </button>
                        <button type="button" onClick={handleStage1Next} className="min-h-[40px] px-4 py-2 bg-[#d9251d] hover:bg-[#b81c15] text-white rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1">
                          Continuar <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Stage 2: Full Name, Phone and Company */}
                  {regStage === 2 && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Nombre Completo Oficial *</label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Ej. Carlos Eduardo Valbuena"
                          className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Teléfono de Contacto *</label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+58 414-1234567"
                          className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Empresa / Operadora *</label>
                        <select
                          value={company}
                          onChange={(e) => setCompany(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold text-slate-900"
                        >
                          {COMPANY_OPTIONS.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex gap-2 justify-between pt-2">
                        <button type="button" onClick={() => setRegStage(1)} className="min-h-[40px] px-4 py-2 border border-slate-300 rounded-lg text-xs font-bold cursor-pointer">Atrás</button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!fullName.trim() || !phone.trim()) {
                              setErrorMsg('Nombre completo y teléfono son requeridos.');
                              return;
                            }
                            setErrorMsg(null);
                            setRegStage(3);
                          }}
                          className="min-h-[40px] px-4 py-2 bg-[#d9251d] text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Continuar
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Stage 3: ID Document & Work Proof Loading */}
                  {regStage === 3 && (
                    <div className="space-y-3">
                      <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
                      <input type="file" ref={workProofInputRef} onChange={handleWorkProofUpload} accept="image/*" className="hidden" />

                      {idPhotoUrl ? (
                        <div className="p-3 bg-slate-50 border-2 border-emerald-500/50 rounded-lg flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-16 h-12 rounded bg-slate-200 overflow-hidden border border-slate-300">
                              <DocumentImage src={idPhotoUrl} alt="Cédula Adjunta" objectFit="cover" showLoadingSpinner={false} />
                            </div>
                            <span className="text-xs font-bold text-emerald-700">Cédula cargada</span>
                          </div>
                          <button type="button" onClick={() => fileInputRef.current?.click()} className="min-h-[40px] px-3 text-xs font-bold text-[#d9251d] cursor-pointer">Cambiar</button>
                        </div>
                      ) : (
                        <div onClick={() => fileInputRef.current?.click()} className="p-4 border-2 border-dashed border-slate-300 hover:border-[#d9251d] bg-slate-50 rounded-lg cursor-pointer text-center">
                          <Upload className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                          <div className="text-xs font-bold text-slate-700">1. Subir foto de tu cédula (PNG, JPG)</div>
                        </div>
                      )}

                      {workProofUrl ? (
                        <div className="p-3 bg-slate-50 border-2 border-indigo-500/50 rounded-lg flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-16 h-12 rounded bg-slate-200 overflow-hidden border border-slate-300">
                              <DocumentImage src={workProofUrl} alt="Constancia BANAVIH" objectFit="cover" showLoadingSpinner={false} />
                            </div>
                            <span className="text-xs font-bold text-indigo-700">Constancia BANAVIH cargada</span>
                          </div>
                          <button type="button" onClick={() => workProofInputRef.current?.click()} className="min-h-[40px] px-3 text-xs font-bold text-[#d9251d] cursor-pointer">Cambiar</button>
                        </div>
                      ) : (
                        <div onClick={() => workProofInputRef.current?.click()} className="p-4 border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50 rounded-lg cursor-pointer text-center">
                          <Upload className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                          <div className="text-xs font-bold text-slate-700">2. Subir constancia laboral / BANAVIH (PNG, JPG)</div>
                        </div>
                      )}
                      <div className="flex gap-2 justify-between pt-2">
                        <button type="button" onClick={() => setRegStage(2)} className="min-h-[40px] px-4 py-2 border border-slate-300 rounded-lg text-xs font-bold cursor-pointer">Atrás</button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!idPhotoUrl) {
                              setErrorMsg('Debes adjuntar la foto de tu documento.');
                              return;
                            }
                            setErrorMsg(null);
                            setRegStage(4);
                          }}
                          className="min-h-[40px] px-4 py-2 bg-[#d9251d] text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Continuar
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Stage 4: Password Confirmation with Visibility Toggles */}
                  {regStage === 4 && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Contraseña (mín. 6 caracteres) *</label>
                        <div className="relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full min-h-[44px] pl-3 pr-10 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Confirmar Contraseña *</label>
                        <div className="relative">
                          <input
                            type={showConfirmPassword ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full min-h-[44px] pl-3 pr-10 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div className="flex gap-2 justify-between pt-2">
                        <button type="button" onClick={() => setRegStage(3)} className="min-h-[40px] px-4 py-2 border border-slate-300 rounded-lg text-xs font-bold cursor-pointer">Atrás</button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!password || password.length < 6 || password !== confirmPassword) {
                              setErrorMsg('Verifica que ambas contraseñas coincidan y tengan al menos 6 caracteres.');
                              return;
                            }
                            setErrorMsg(null);
                            setRegStage(5);
                          }}
                          className="min-h-[40px] px-4 py-2 bg-[#d9251d] text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Revisar Datos
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Stage 5: Review and Submit (with Dual Document Previews) */}
                  {regStage === 5 && (
                    <div className="space-y-3 text-xs">
                      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                        <div><strong>Nombre:</strong> {fullName}</div>
                        <div><strong>Correo:</strong> {email}</div>
                        <div className="tabular-nums"><strong>Cédula:</strong> {idType ? 'V-' : 'E-'}{idNumber}</div>
                        <div className="tabular-nums"><strong>Teléfono:</strong> {phone}</div>
                        <div><strong>Empresa:</strong> {company}</div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg">
                          <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Cédula</span>
                          <div className="w-full h-20 rounded overflow-hidden bg-slate-200">
                            <DocumentImage src={idPhotoUrl} alt="Cédula" objectFit="cover" showLoadingSpinner={false} />
                          </div>
                        </div>
                        <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg">
                          <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Constancia BANAVIH</span>
                          <div className="w-full h-20 rounded overflow-hidden bg-slate-200">
                            {workProofUrl ? (
                              <DocumentImage src={workProofUrl} alt="BANAVIH" objectFit="cover" showLoadingSpinner={false} />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400">Sin adjunto</div>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2 justify-between pt-2">
                        <button type="button" onClick={() => setRegStage(4)} className="min-h-[40px] px-4 py-2 border border-slate-300 rounded-lg text-xs font-bold cursor-pointer">Atrás</button>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="min-h-[42px] px-5 py-2 bg-[#d9251d] hover:bg-[#b81c15] disabled:opacity-50 text-white rounded-lg text-xs font-bold uppercase inline-flex items-center gap-2 cursor-pointer"
                        >
                          {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                          <span>{isSubmitting ? 'Registrando...' : 'Finalizar Registro'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
