'use client';

import React, { useState, useEffect } from 'react';
import { X, FileCheck, ExternalLink, Check, RotateCw, Upload, Crop, FileText, Loader2 } from 'lucide-react';
import { AppUser, VerificationStatus, formatIdNumber } from '@/lib/types';
import { DocumentImage } from '@/lib/DocumentImage';
import { getOriginalDocumentUrl, isPdfDocument } from '@/lib/documentUtils';
import { ImageCropperModal } from '@/components/ui/ImageCropperModal';

interface ReviewDocModalProps {
    reviewingUser: AppUser | null;
    initialDocType?: 'id' | 'work_proof';
    onClose: () => void;
    onReviewDecision: (userId: string, status: VerificationStatus, notes?: string) => void;
    onForceReload?: (userId: string) => void;
    onUpdatePicture?: (userId: string, newPhotoUrl: string, docType?: 'id' | 'work_proof') => Promise<void> | void;
}

export const ReviewDocModal: React.FC<ReviewDocModalProps> = ({
    reviewingUser,
    initialDocType = 'id',
    onClose,
    onReviewDecision,
    onForceReload,
    onUpdatePicture,
}) => {
    const [reviewNotes, setReviewNotes] = useState('');
    const [isReloading, setIsReloading] = useState(false);
    const [activeDocType, setActiveDocType] = useState<'id' | 'work_proof'>(initialDocType);

    const [isCropping, setIsCropping] = useState(false);
    const [isSavingCrop, setIsSavingCrop] = useState(false);
    const [isUploadingNew, setIsUploadingNew] = useState(false);

    useEffect(() => {
        if (reviewingUser) {
            setReviewNotes(reviewingUser.notes || '');
            setActiveDocType(initialDocType);
        }
    }, [reviewingUser, initialDocType]);

    if (!reviewingUser) return null;

    const activeDocUrl = activeDocType === 'id' ? reviewingUser.idPhotoUrl : reviewingUser.workProofUrl;
    const isPdf = isPdfDocument(activeDocUrl);

    const uploadToDriveAndSave = async (dataUrl: string, targetDocType: 'id' | 'work_proof') => {
        if (!onUpdatePicture) return;
        let finalUrl = dataUrl;
        if (dataUrl.startsWith('data:')) {
            const isPdfFile = dataUrl.startsWith('data:application/pdf');
            const driveDocType = targetDocType === 'work_proof' ? 'banavih' : 'cedula';
            const res = await fetch('/api/upload-drive', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    dataUrl,
                    docType: driveDocType,
                    idNumber: reviewingUser.idNumber,
                    fullName: reviewingUser.fullName,
                    extension: isPdfFile ? 'pdf' : 'jpg',
                }),
            });
            const json = await res.json();
            if (!res.ok || !json.success || !json.url) {
                throw new Error(json.error || 'Error al subir el documento a Google Drive.');
            }
            finalUrl = json.url;
        }
        await onUpdatePicture(reviewingUser.id, finalUrl, targetDocType);
    };

    const handleDecision = (status: VerificationStatus) => {
        onReviewDecision(reviewingUser.id, status, reviewNotes || undefined);
        onClose();
    };

    const handleSaveCrop = async (croppedBase64: string) => {
        if (!onUpdatePicture) return;
        setIsSavingCrop(true);
        try {
            await uploadToDriveAndSave(croppedBase64, activeDocType);
            setIsCropping(false);
        } catch (err: any) {
            console.error(err);
            alert(err?.message || 'Error al guardar la imagen recortada.');
        } finally {
            setIsSavingCrop(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[170] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            {/* MODAL CONTAINER: max-h-[90vh] and flex-col prevents cutoffs */}
            <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200">

                {/* HEADER: Fixed at top */}
                <div className="bg-[#0e1b29] text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2">
                        <FileCheck className="w-5 h-5 text-[#d9251d]" />
                        <h3 className="text-sm sm:text-base font-bold">Auditoría de Documento</h3>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* BODY: Scrollable middle area */}
                <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">

                    {/* User Info Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                        <div>
                            <span className="text-slate-500 block font-bold uppercase text-[10px] tracking-wider mb-0.5">Nombre Completo</span>
                            <span className="font-bold text-slate-900 text-sm">{reviewingUser.fullName}</span>
                        </div>
                        <div>
                            <span className="text-slate-500 block font-bold uppercase text-[10px] tracking-wider mb-0.5">Cédula Oficial</span>
                            <span className="font-mono font-bold text-slate-900 text-sm">
                                {formatIdNumber(reviewingUser)}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 block font-bold uppercase text-[10px] tracking-wider mb-0.5">Correo Electrónico</span>
                            <span className="text-slate-800 font-medium">{reviewingUser.email}</span>
                        </div>
                        <div>
                            <span className="text-slate-500 block font-bold uppercase text-[10px] tracking-wider mb-0.5">Teléfono</span>
                            <span className="text-slate-800 font-medium">{reviewingUser.phone || 'No registrado'}</span>
                        </div>
                    </div>

                    {/* Document Viewer Section */}
                    <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            {/* Tabs */}
                            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                                <button
                                    type="button"
                                    onClick={() => setActiveDocType('id')}
                                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${activeDocType === 'id' ? 'bg-white shadow-sm text-[#0e1b29]' : 'text-slate-500 hover:text-slate-800'
                                        }`}
                                >
                                    Cédula
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveDocType('work_proof')}
                                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${activeDocType === 'work_proof' ? 'bg-white shadow-sm text-[#0e1b29]' : 'text-slate-500 hover:text-slate-800'
                                        }`}
                                >
                                    BANAVIH
                                </button>
                            </div>

                            {/* Top Right Actions */}
                            <div className="flex items-center gap-2">
                                {onForceReload && (
                                    <button
                                        type="button"
                                        disabled={isReloading}
                                        onClick={() => {
                                            setIsReloading(true);
                                            onForceReload(reviewingUser.id);
                                            setTimeout(() => setIsReloading(false), 800);
                                        }}
                                        className="text-[11px] text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-1.5 rounded-lg font-bold flex items-center gap-1 transition-colors"
                                        title="Limpiar caché y forzar recarga"
                                    >
                                        <RotateCw className={`w-3.5 h-3.5 ${isReloading ? 'animate-spin' : ''}`} />
                                        <span>Recargar</span>
                                    </button>
                                )}
                                {activeDocUrl && activeDocUrl.startsWith('http') && (
                                    <a
                                        href={getOriginalDocumentUrl(activeDocUrl)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[11px] text-indigo-600 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg font-bold flex items-center gap-1 transition-colors"
                                    >
                                        <ExternalLink className="w-3.5 h-3.5" />
                                        <span>Drive</span>
                                    </a>
                                )}
                            </div>
                        </div>

                        {/* Image Box - Fixed Height to prevent modal blowout */}
                        <div className="relative w-full h-[300px] sm:h-[350px] bg-slate-100 rounded-xl overflow-hidden border border-slate-300 flex items-center justify-center">
                            {activeDocUrl ? (
                                isPdf ? (
                                    <div className="flex flex-col items-center justify-center text-slate-500 p-4 text-center">
                                        <FileText className="w-12 h-12 text-red-500 mb-2" />
                                        <span className="text-sm font-bold text-slate-700">Documento PDF</span>
                                        <a
                                            href={getOriginalDocumentUrl(activeDocUrl)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-colors"
                                        >
                                            <ExternalLink className="w-3.5 h-3.5" />
                                            <span>Abrir PDF en Drive</span>
                                        </a>
                                    </div>
                                ) : (
                                    <DocumentImage
                                        src={activeDocUrl}
                                        alt="Documento"
                                        containerClassName="w-full h-full p-2"
                                        objectFit="contain"
                                        showOpenButton={false} // Using our own custom actions below
                                    />
                                )
                            ) : (
                                <span className="text-xs text-slate-400 font-medium">Documento no cargado</span>
                            )}
                        </div>

                        {/* Document Action Bar (Upload / Crop) */}
                        {onUpdatePicture && (
                            <div className="mt-3 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                                <span className="text-slate-600 text-[11px] font-medium text-center sm:text-left">
                                    ¿La imagen no es correcta, está torcida o tiene fondo?
                                </span>

                                <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                                    {activeDocUrl && !isPdf && (
                                        <button
                                            type="button"
                                            onClick={() => setIsCropping(true)}
                                            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold transition-colors shadow-sm"
                                        >
                                            <Crop className="w-3.5 h-3.5" />
                                            <span>Recortar</span>
                                        </button>
                                    )}

                                    <label className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#0e1b29] hover:bg-slate-800 text-white rounded-lg text-[11px] font-bold cursor-pointer transition-colors shadow-sm ${isUploadingNew ? 'opacity-60 pointer-events-none' : ''}`}>
                                        {isUploadingNew ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                                        <span>{isUploadingNew ? 'Subiendo...' : 'Subir Nueva'}</span>
                                        <input
                                            type="file"
                                            disabled={isUploadingNew}
                                            accept={activeDocType === 'work_proof' ? 'image/png,image/jpeg,image/jpg,image/webp,application/pdf' : 'image/png,image/jpeg,image/jpg,image/webp'}
                                            className="hidden"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                e.target.value = '';
                                                if (file) {
                                                    const targetDocType = activeDocType;
                                                    const reader = new FileReader();
                                                    reader.onload = async () => {
                                                        const dataUrl = reader.result as string;
                                                        setIsUploadingNew(true);
                                                        try {
                                                            await uploadToDriveAndSave(dataUrl, targetDocType);
                                                        } catch (err: any) {
                                                            console.error(err);
                                                            alert(err?.message || 'Error al subir el documento.');
                                                        } finally {
                                                            setIsUploadingNew(false);
                                                        }
                                                    };
                                                    reader.readAsDataURL(file);
                                                }
                                            }}
                                        />
                                    </label>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Admin Note Input */}
                    <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                            Observaciones del Administrador (Opcional)
                        </label>
                        <input
                            type="text"
                            value={reviewNotes}
                            onChange={(e) => setReviewNotes(e.target.value)}
                            placeholder="Ej. Cédula verificada con éxito o foto con reflejos"
                            className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                        />
                    </div>
                </div>

                {/* FOOTER: Fixed at bottom so buttons are always visible */}
                <div className="p-4 sm:p-5 border-t border-slate-200 bg-white shrink-0 flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => handleDecision('rechazado')}
                        className="flex-1 py-3 bg-white hover:bg-red-50 text-red-600 border border-slate-300 hover:border-red-200 font-bold text-xs uppercase rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                        <X className="w-4 h-4" />
                        <span>Rechazar</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleDecision('aprobado')}
                        className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2"
                    >
                        <Check className="w-4 h-4" />
                        <span>Aprobar</span>
                    </button>
                </div>
            </div>

            {/* Cropper Modal */}
            {isCropping && activeDocUrl && (
                <ImageCropperModal
                    imageUrl={activeDocUrl}
                    onClose={() => setIsCropping(false)}
                    onSave={handleSaveCrop}
                    isSaving={isSavingCrop}
                />
            )}
        </div>
    );
};