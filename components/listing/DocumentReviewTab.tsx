'use client';

import React, { useState, useMemo } from 'react';
import { FileCheck, CheckCircle2, Check, X, RotateCw, FileText, Image as ImageIcon } from 'lucide-react';
import { AppUser, VerificationStatus, formatIdNumber } from '@/lib/types';
import { DocumentImage } from '@/lib/DocumentImage';
import { ReviewDocModal } from '@/components/listing/ReviewDocModal';
import { isPdfDocument } from '@/lib/documentUtils';


export const DocumentReviewTab: React.FC<any> = ({
    users, reviewUserStatus, bulkReviewUserStatus, forceReloadUserPictures, onUpdatePicture,
}) => {
    // NEW: Sub-tab state to switch between ID and Work Proof
    const [docType, setDocType] = useState<'id' | 'work_proof'>('id');
    const [reviewingUserId, setReviewingUserId] = useState<string | null>(null);
    const [reloadingId, setReloadingId] = useState<string | null>(null);

    const reviewingUser = useMemo(
        () => users.find((u: AppUser) => u.id === reviewingUserId) || null,
        [users, reviewingUserId]
    );
    const pendingUsers = useMemo(() => users.filter((u: AppUser) => u.status === 'pendiente'), [users]);

    return (
        <div className="space-y-6">
            {/* Header & Sub-tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                    <h3 className="text-lg font-black text-[#0e1b29]">Cola de Validación</h3>
                    <p className="text-xs text-slate-500">Revisa que los documentos coincidan con los datos registrados.</p>
                </div>

                {/* Sub-tab Switcher */}
                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                    <button
                        onClick={() => setDocType('id')}
                        className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${docType === 'id' ? 'bg-white shadow-sm text-[#0e1b29]' : 'text-slate-500'}`}
                    >
                        <ImageIcon className="w-3.5 h-3.5" /> Cédulas
                    </button>
                    <button
                        onClick={() => setDocType('work_proof')}
                        className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${docType === 'work_proof' ? 'bg-white shadow-sm text-[#0e1b29]' : 'text-slate-500'}`}
                    >
                        <FileText className="w-3.5 h-3.5" /> Comprobantes (BANAVIH)
                    </button>
                </div>
            </div>

            {/* Review Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pendingUsers.map((u: AppUser) => {
                    const activeUrl = docType === 'id' ? u.idPhotoUrl : u.workProofUrl;
                    const isPdf = isPdfDocument(activeUrl);

                    return (
                        <div key={u.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col">
                            <div className="flex justify-between items-start mb-2">
                                <div>
                                    <h4 className="font-bold text-slate-900 text-sm truncate">{u.fullName}</h4>
                                    <span className="text-[10px] font-mono text-slate-500">{formatIdNumber(u)}</span>
                                </div>
                                {!activeUrl && (
                                    <span className="px-2 py-0.5 bg-red-50 text-red-600 text-[10px] font-bold rounded border border-red-200">
                                        Faltante
                                    </span>
                                )}
                            </div>

                            {/* Document Preview Box */}
                            <div
                                onClick={() => setReviewingUserId(u.id)}
                                className="relative aspect-[16/10] bg-slate-100 rounded-lg overflow-hidden border border-slate-200 flex items-center justify-center mb-3 cursor-pointer hover:border-indigo-400 transition-colors"
                                title="Abrir visor de documento"
                            >
                                {activeUrl ? (
                                    isPdf ? (
                                        <div className="text-center">
                                            <FileText className="w-8 h-8 text-red-500 mx-auto mb-1" />
                                            <span className="text-[10px] font-bold text-slate-500">Archivo PDF</span>
                                        </div>
                                    ) : (
                                        <DocumentImage src={activeUrl} alt="Documento" containerClassName="w-full h-full" objectFit="contain" />
                                    )
                                ) : (
                                    <span className="text-[10px] text-slate-400">No cargado</span>
                                )}
                            </div>

                            {/* Action Buttons */}
                            <div className="mt-auto pt-2 flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setReviewingUserId(u.id)}
                                    className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-lg text-center cursor-pointer"
                                >
                                    Revisar Doc
                                </button>
                                <button
                                    onClick={() => reviewUserStatus(u.id, 'aprobado', `Aprobado desde cola de revisión (${docType})`)}
                                    className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                                >
                                    <Check className="w-3.5 h-3.5" /> Aprobar
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {pendingUsers.length === 0 && (
                <div className="text-center py-12 text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                    <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                    <p className="text-sm font-bold">Todo al día</p>
                    <p className="text-xs">No hay usuarios pendientes de validación.</p>
                </div>
            )}

            <ReviewDocModal
                reviewingUser={reviewingUser}
                initialDocType={docType}
                onClose={() => setReviewingUserId(null)}
                onReviewDecision={reviewUserStatus}
                onForceReload={forceReloadUserPictures ? (userId) => forceReloadUserPictures([userId]) : undefined}
                onUpdatePicture={onUpdatePicture}
            />
        </div>
    );
};