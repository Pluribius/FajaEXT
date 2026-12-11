'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '@/components/auth/AppContext';
import { SupportTicket, getUserUID } from '@/lib/types';
import { supabase } from '@/lib/supabase'; // Added to fetch batch info

// Component Imports
import { PortalHero } from './PortalHero';
import { PortalProgressBar } from './PortalProgressBar';
import { PortalInfoTable } from './PortalInfoTable';
import { PortalDocuments } from './PortalDocuments';
import { PortalPayment } from './PortalPayment';
import { PortalActions } from './PortalActions';

// Missing files from your folder - make sure these exist!
import { UserSecurityForms } from './UserSecurityForms';
import { UserTicketsTab } from './UserTicketsTab';
import { UserDocumentTab } from './UserDocumentTab';
import { UserNewsTab } from './UserNewsTab';
import { PhotoZoomModal } from './PhotoZoomModal';
import { NewTicketModal } from './NewTicketModal';

export type UserPortalTab = 'resumen' | 'documento' | 'noticias' | 'soporte';

export const ClientPortal = () => {
    const { currentUser, news, tickets, createTicket, updateUser, refreshSupabaseUsers } = useApp();

    // ==========================================
    // 1. ALL HOOKS DECLARED AT THE TOP
    // ==========================================
    const [mounted, setMounted] = useState(false);

    // Modals
    const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
    const [selectedPhotoModal, setSelectedPhotoModal] = useState<string | null>(null);
    const [isEditingEmail, setIsEditingEmail] = useState(false);
    const [isEditingPassword, setIsEditingPassword] = useState(false);

    // Upload State
    const docFileInputRef = useRef<HTMLInputElement | null>(null);
    const workProofInputRef = useRef<HTMLInputElement | null>(null);
    const [isUploadingDoc, setIsUploadingDoc] = useState(false);
    const [docUploadMsg, setDocUploadMsg] = useState<{ success: boolean; text: string } | null>(null);

    // Batch Info
    const [batchInfo, setBatchInfo] = useState<{ name: string; status: string } | null>(null);

    // ==========================================
    // 2. ALL EFFECTS
    // ==========================================
    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (currentUser?.batchId) {
            supabase
                .from('payment_batches')
                .select('name, status')
                .eq('id', currentUser.batchId)
                .single()
                .then(({ data }) => {
                    if (data) setBatchInfo(data);
                });
        }
    }, [currentUser?.batchId]);

    // ==========================================
    // 3. EARLY RETURN
    // ==========================================
    if (!currentUser || !mounted) return null;

    // ==========================================
    // 4. LOGIC & HANDLERS
    // ==========================================

    // Progress Logic
    const step1Complete = Boolean(currentUser.idNumber && currentUser.email);
    const step2Complete = currentUser.status === 'aprobado';
    const paymentState = currentUser.payment_state;
    const step3Complete = paymentState === 'approved' || paymentState === 'completed';
    const step4Complete = Boolean(currentUser.export_status);
    const idPrefix = currentUser.idType === false ? 'E' : 'V';

    // Document Upload Handler
    const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'id' | 'work_proof') => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploadingDoc(true);
        setDocUploadMsg(null);

        const reader = new FileReader();
        reader.onload = async () => {
            try {
                const uploadRes = await fetch('/api/upload-drive', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ dataUrl: reader.result, docType: type === 'id' ? 'cedula' : 'banavih', idNumber: currentUser.idNumber, fullName: currentUser.fullName, extension: 'jpg' }),
                });
                const uploadJson = await uploadRes.json();
                if (!uploadRes.ok || !uploadJson.success) throw new Error(uploadJson.error);

                if (type === 'id') await updateUser(currentUser.id, { idPhotoUrl: uploadJson.url });
                else await updateUser(currentUser.id, { workProofUrl: uploadJson.url } as any);

                setDocUploadMsg({ success: true, text: 'Documento actualizado correctamente.' });
            } catch (err: any) {
                setDocUploadMsg({ success: false, text: err.message || 'Error al subir documento.' });
            } finally {
                setIsUploadingDoc(false);
                e.target.value = '';
            }
        };
        reader.readAsDataURL(file);
    };

    // Payment Upload Handler
    const handlePaymentUpload = async (metadata: {
        referenceCode: string;
        method: 'pago_movil' | 'zelle';
        amountPaid: number;
        currency: 'VES' | 'USD';
        paymentDate: string;
        exchangeRateUsed: number | null;
    }) => {
        try {
            const res = await fetch('/api/payment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: currentUser.id, ...metadata })
            });

            const json = await res.json();

            if (!res.ok || !json.success) {
                return { success: false, error: json.error || 'Error al procesar el pago.' };
            }

            await refreshSupabaseUsers();
            return { success: true };

        } catch (err: any) {
            return { success: false, error: err.message };
        }
    };

    // ==========================================
    // 5. RENDER
    // ==========================================
    return (
        <div className="min-h-screen bg-[#0e1b29] text-white font-sans pb-20">
            <PortalHero
                currentUser={currentUser}
                step2Complete={step2Complete}
                step3Complete={step3Complete}
                step4Complete={step4Complete}
                batchInfo={batchInfo}
                onEditPassword={() => setIsEditingPassword(true)}
                onEditEmail={() => setIsEditingEmail(true)}
                onEditPhone={() => alert("Phone modal to be implemented")}
            />

            <main className="relative z-20 max-w-[1200px] mx-auto px-6 -mt-8">
                <PortalProgressBar
                    step1={step1Complete} step2={step2Complete} step3={step3Complete} step4={step4Complete}
                />

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    <div className="lg:col-span-7 flex flex-col space-y-6">
                        <PortalInfoTable
                            currentUser={currentUser}
                            idPrefix={idPrefix}
                            isLocked={step2Complete}
                            onSave={async (updates: any) => { await updateUser(currentUser.id, updates); }}
                        />
                        <PortalPayment
                            currentUser={currentUser}
                            step3Complete={step3Complete}
                            onUpload={handlePaymentUpload}
                        />
                    </div>

                    <div className="lg:col-span-5 flex flex-col space-y-6">
                        <PortalActions
                            step1={step1Complete} step2={step2Complete} step3={step3Complete} step4={step4Complete}
                            onOpenTicket={() => setIsTicketModalOpen(true)}
                        />
                        <PortalDocuments
                            currentUser={currentUser}
                            isUploading={isUploadingDoc}
                            uploadMsg={docUploadMsg}
                            onUpload={handleDocUpload}
                            docRef={docFileInputRef}
                            workProofRef={workProofInputRef}
                        />
                    </div>
                </div>
            </main>

            <UserSecurityForms
                isEditingEmail={isEditingEmail}
                onCloseEmail={() => setIsEditingEmail(false)}
                isEditingPassword={isEditingPassword}
                onClosePassword={() => setIsEditingPassword(false)}
                currentEmail={currentUser.email}
                newEmail={''} onNewEmailChange={() => { }}
                onSubmitEmail={() => { }} onResendEmail={() => { }} isSubmittingEmail={false} resendCooldown={0} emailMsg={null}
                newPassword={''} onNewPasswordChange={() => { }}
                confirmPassword={''} onConfirmPasswordChange={() => { }}
                onSubmitPassword={() => { }} isSubmittingPassword={false} passwordMsg={null}
            />

            {selectedPhotoModal && (
                <PhotoZoomModal imageUrl={selectedPhotoModal} onClose={() => setSelectedPhotoModal(null)} />
            )}

            {isTicketModalOpen && (
                <NewTicketModal
                    onClose={() => setIsTicketModalOpen(false)}
                    onSubmit={(data: any) => createTicket(data)}
                />
            )}
        </div>
    );
};