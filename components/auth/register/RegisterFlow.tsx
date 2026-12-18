'use client';

import React, { useState, useEffect, useRef } from 'react';
import { MailCheck, RefreshCw } from 'lucide-react';
import { useApp } from '@/components/auth/AppContext';
import { validateAndCompressIdImage } from '@/lib/imageValidation';
import { Step0_EULA } from './Step0_EULA';
import { Step1_Identity } from './Step1_Identity';
import { Step2_PersonalData } from './Step2_PersonalData';
import { Step3_Documents } from './Step3_Documents';
import { Step4_Password } from './Step4_Password';
import { Step5_Review } from './Step5_Review';
import { PartialMatchLock } from './PartialMatchLock'; // <--- Imported

const REG_DRAFT_KEY = 'fajaext_registration_draft_v1';

export const RegisterFlow = () => {
    const { register, updateUser, resendConfirmation, openAuthModal, users } = useApp();
    const [regStage, setRegStage] = useState<number>(0);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isPartialMatch, setIsPartialMatch] = useState(false); // <--- Partial match state
    const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<string | null>(null);
    const [resendStatus, setResendStatus] = useState<string | null>(null);
    const [isResending, setIsResending] = useState(false);

    // Form State
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [phone, setPhone] = useState('');
    const [idType, setIdType] = useState(true);
    const [idNumber, setIdNumber] = useState('');
    const [company, setCompany] = useState('Ameriven');
    const [idPhotoUrl, setIdPhotoUrl] = useState('');
    const [workProofUrl, setWorkProofUrl] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const fileInputRef = useRef<HTMLInputElement>(null);
    const workProofInputRef = useRef<HTMLInputElement>(null);

    // Draft Persistence
    useEffect(() => {
        try {
            const rawDraft = localStorage.getItem(REG_DRAFT_KEY);
            if (rawDraft) {
                const d = JSON.parse(rawDraft);
                if (typeof d.regStage === 'number') setRegStage(d.regStage);
                if (typeof d.email === 'string') setEmail(d.email);
                if (typeof d.idType === 'boolean') setIdType(d.idType);
                if (typeof d.idNumber === 'string') setIdNumber(d.idNumber);
                if (typeof d.fullName === 'string') setFullName(d.fullName);
                if (typeof d.phone === 'string') setPhone(d.phone);
                if (typeof d.company === 'string') setCompany(d.company);
            }
        } catch { }
    }, []);

    useEffect(() => {
        try {
            // Keep selected document files in memory only; never persist Base64 previews or trigger Drive uploads early
            localStorage.setItem(REG_DRAFT_KEY, JSON.stringify({
                regStage, email, idType, idNumber, fullName, phone, company,
            }));
        } catch { }
    }, [regStage, email, idType, idNumber, fullName, phone, company]);

    // File Handlers
    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        const result = await validateAndCompressIdImage(file);
        if (!result.valid || !result.dataUrl) return setErrorMsg(result.error || 'Imagen inválida.');
        setIdPhotoUrl(result.dataUrl);
        setErrorMsg(null);
    };

    const handleWorkProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        if (file.type === 'application/pdf') {
            if (file.size > 5 * 1024 * 1024) return setErrorMsg('El PDF es demasiado grande (máx 5MB).');
            const reader = new FileReader();
            reader.onload = () => { setWorkProofUrl(reader.result as string); setErrorMsg(null); };
            reader.readAsDataURL(file);
            return;
        }

        const result = await validateAndCompressIdImage(file);
        if (!result.valid || !result.dataUrl) return setErrorMsg(result.error || 'Imagen inválida.');
        setWorkProofUrl(result.dataUrl);
        setErrorMsg(null);
    };

    const handleNextFromStage1 = () => {
        const cleanEmail = email.trim().toLowerCase();
        const cleanId = idNumber.replace(/\D/g, '');
        if (!cleanEmail || !cleanEmail.includes('@')) return setErrorMsg('Correo inválido.');
        if (!cleanId || cleanId.length < 6) return setErrorMsg('Cédula inválida.');

        const emailMatch = users.find((u) => u.email.toLowerCase() === cleanEmail);
        const idMatch = users.find((u) => u.idNumber.replace(/\D/g, '') === cleanId);

        if (emailMatch && idMatch && emailMatch.id === idMatch.id) {
            // Exact match: prefill and skip to password stage
            setFullName(emailMatch.fullName);
            setPhone(emailMatch.phone || '');
            setIdPhotoUrl(emailMatch.idPhotoUrl || '');
            setRegStage(4);
            return;
        }

        // Partial match: show lock view
        if (emailMatch || idMatch) {
            setIsPartialMatch(true);
            return;
        }

        // No match: proceed normally
        setRegStage(2);
    };

    const handleFinalSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg(null);

        if (!fullName || !email || !phone || !idPhotoUrl || !password) return setErrorMsg('Faltan campos requeridos.');
        if (password !== confirmPassword) return setErrorMsg('Las contraseñas no coinciden.');

        setIsSubmitting(true);

        // 1. Register user first; NEVER upload to Google Drive unless registration succeeds
        const res = await register({
            fullName,
            email,
            phone,
            idNumber,
            idType,
            idPhotoUrl: '',
            workProofUrl: '',
            company,
            password,
        });

        if (!res.success) {
            setIsSubmitting(false);
            return setErrorMsg(res.error || 'Error al registrar.');
        }

        localStorage.removeItem(REG_DRAFT_KEY);

        // 2. Registration succeeded — upload held documents to Drive and attach via server route
        const createdUserId = res.userId;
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
                        idNumber,
                        fullName,
                        extension: 'jpg',
                    }),
                });
                const json = await uploadRes.json();
                if (!uploadRes.ok || !json.success) throw new Error(json.error || 'Error subiendo cédula');
                finalIdPhotoUrl = json.url;
            }
            if (workProofUrl && workProofUrl.startsWith('data:')) {
                const isPdf = workProofUrl.startsWith('data:application/pdf') || workProofUrl.includes('pdf');
                const uploadRes = await fetch('/api/upload-drive', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        dataUrl: workProofUrl,
                        docType: 'banavih',
                        idNumber,
                        fullName,
                        extension: isPdf ? 'pdf' : 'jpg',
                    }),
                });
                const json = await uploadRes.json();
                if (!uploadRes.ok || !json.success) throw new Error(json.error || 'Error subiendo BANAVIH');
                finalWorkProofUrl = json.url;
            }

            if (createdUserId && (finalIdPhotoUrl || finalWorkProofUrl)) {
                await fetch('/api/auth/attach-documents', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        userId: createdUserId,
                        email: email.trim().toLowerCase(),
                        ...(finalIdPhotoUrl && !finalIdPhotoUrl.startsWith('data:') ? { idPhotoUrl: finalIdPhotoUrl } : {}),
                        ...(finalWorkProofUrl && !finalWorkProofUrl.startsWith('data:') ? { workProofUrl: finalWorkProofUrl } : {}),
                    }),
                });

                if (!res.requiresEmailConfirmation) {
                    await updateUser(createdUserId, {
                        ...(finalIdPhotoUrl ? { idPhotoUrl: finalIdPhotoUrl } : {}),
                        ...(finalWorkProofUrl ? { workProofUrl: finalWorkProofUrl } : {}),
                    });
                }
            }
        } catch (err: any) {
            console.error('[RegisterFlow] Post-registration Drive upload error:', err);
        } finally {
            setIsSubmitting(false);
        }

        if (res.requiresEmailConfirmation) {
            setPendingConfirmationEmail(email.trim().toLowerCase());
        }
    };

    const handleResendConfirmation = async () => {
        if (!pendingConfirmationEmail) return;
        setIsResending(true);
        setResendStatus(null);
        const res = await resendConfirmation(pendingConfirmationEmail);
        setIsResending(false);
        setResendStatus(res.success ? (res.message || 'Enlace reenviado.') : (res.error || 'No se pudo reenviar.'));
    };

    if (pendingConfirmationEmail) {
        return (
            <div className="space-y-4 text-center py-4 animate-in fade-in">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto text-emerald-600">
                    <MailCheck className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-black text-[#0e1b29]">¡Revisa tu correo electrónico!</h3>
                <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                    Enviamos un enlace de confirmación a <strong className="text-slate-900">{pendingConfirmationEmail}</strong>.
                    Una vez que confirmes tu correo, podrás iniciar sesión en tu portal.
                </p>
                {resendStatus && (
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700">
                        {resendStatus}
                    </div>
                )}
                <div className="flex flex-col gap-2 pt-2">
                    <button
                        type="button"
                        onClick={() => openAuthModal('login')}
                        className="w-full min-h-[44px] py-2.5 bg-[#0e1b29] hover:bg-slate-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                        Ir a Iniciar Sesión
                    </button>
                    <button
                        type="button"
                        disabled={isResending}
                        onClick={handleResendConfirmation}
                        className="w-full min-h-[40px] py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} />
                        <span>{isResending ? 'Reenviando...' : 'Reenviar correo de confirmación'}</span>
                    </button>
                </div>
            </div>
        );
    }

    // If partial match is detected, render the lock view instead of the wizard
    if (isPartialMatch) {
        return <PartialMatchLock onBack={() => setIsPartialMatch(false)} />;
    }

    return (
        <form onSubmit={handleFinalSubmit} className="space-y-4 text-slate-700">
            {errorMsg && (
                <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-start gap-2.5">
                    <span>{errorMsg}</span>
                </div>
            )}

            <div className="grid grid-cols-6 gap-1.5 pb-2 border-b border-slate-200">
                {['EULA', 'ID/Correo', 'Datos', 'Documentos', 'Clave', 'Enviar'].map((label, index) => (
                    <div
                        key={index}
                        className={`flex flex-col items-center justify-center text-center py-2 px-1 rounded-lg text-[10px] font-bold uppercase tabular-nums transition-colors ${regStage === index
                            ? 'bg-[#0e1b29] text-white'
                            : regStage > index
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                    >
                        <span>{index}.</span>
                        <span className="leading-tight mt-0.5">{label}</span>
                    </div>
                ))}
            </div>

            {regStage === 0 && <Step0_EULA onNext={() => setRegStage(1)} />}
            {regStage === 1 && <Step1_Identity email={email} setEmail={setEmail} idType={idType} setIdType={setIdType} idNumber={idNumber} setIdNumber={setIdNumber} onNext={handleNextFromStage1} onBack={() => setRegStage(0)} />}
            {regStage === 2 && <Step2_PersonalData fullName={fullName} setFullName={setFullName} phone={phone} setPhone={setPhone} company={company} setCompany={setCompany} onNext={() => setRegStage(3)} onBack={() => setRegStage(1)} />}
            {regStage === 3 && <Step3_Documents idPhotoUrl={idPhotoUrl} setFileInputRef={fileInputRef} workProofUrl={workProofUrl} setWorkProofInputRef={workProofInputRef} handleFileUpload={handleFileUpload} handleWorkProofUpload={handleWorkProofUpload} onNext={() => setRegStage(4)} onBack={() => setRegStage(2)} />}
            {regStage === 4 && <Step4_Password password={password} setPassword={setPassword} confirmPassword={confirmPassword} setConfirmPassword={setConfirmPassword} onNext={() => setRegStage(5)} onBack={() => setRegStage(3)} />}
            {regStage === 5 && <Step5_Review email={email} fullName={fullName} idType={idType} idNumber={idNumber} phone={phone} company={company} idPhotoUrl={idPhotoUrl} workProofUrl={workProofUrl} onBack={() => setRegStage(4)} isSubmitting={isSubmitting} />}
        </form>
    );
};