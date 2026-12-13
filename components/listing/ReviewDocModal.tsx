'use client';

import React, { useState, useEffect } from 'react';
import { X, FileCheck, ExternalLink, Check, CheckCircle2, RotateCw, Upload, Crop, Loader2 } from 'lucide-react';
import { AppUser, VerificationStatus, formatIdNumber } from '@/lib/types';
import { DocumentImage } from '@/lib/DocumentImage';
import { getOriginalDocumentUrl } from '@/lib/documentUtils';
import { ImageCropperModal } from '@/components/ui/ImageCropperModal'; // Adjust path if needed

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

    // Crop State
    const [isCropping, setIsCropping] = useState(false);
    const [isSavingCrop, setIsSavingCrop] = useState(false);

    useEffect(() => {
        if (reviewingUser) {
            setReviewNotes(reviewingUser.notes || '');
            setActiveDocType(initialDocType);
        }
    }, [reviewingUser, initialDocType]);

    if (!reviewingUser) return null;

    const activeDocUrl = activeDocType === 'id' ? reviewingUser.idPhotoUrl : reviewingUser.workProofUrl;

    const handleDecision = (status: VerificationStatus) => {
        onReviewDecision(reviewingUser.id, status, reviewNotes || undefined);
        onClose();
    };

    const handleSaveCrop = async (croppedBase64: string) => {
        if (!onUpdatePicture) return;
        setIsSavingCrop(true);
        try {
            // Passes the base64 to the parent function (which handles Drive upload)
            await onUpdatePicture(reviewingUser.id, croppedBase64, activeDocType);
            setIsCropping(false);
        } catch (err) {
            console.error(err);
            alert('Error al guardar la imagen recortada.');
        } finally {
            setIsSavingCrop(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[170] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8 animate-in zoom-in-95 duration-200">
                <div className="bg-[#0e1b29] text-white p-5 flex items-center justify-between border-b-4 border-[#d9251d]">
                    <div className="flex items-center gap-2">
                        <FileCheck className="w-5 h-5 text-[#d9251d]" />
                        <h3 className="text-base font-bold">Auditoría de Documento</h3>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 space-y-5">
                    {/* User Info Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                        <div>
                            <span className="text-slate-400 block font-bold uppercase">Nombre Completo</span>
                            <span className="font-bold text-slate-900 text-sm">{reviewingUser.fullName}</span>
                        </div>
                        <div>
                            <span className="text-slate-400 block font-bold uppercase">Cédula Oficial</span>
                            <span className="font-mono font-bold text-slate-900 text-sm">
                                {formatIdNumber(reviewingUser)}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-400 block font-bold uppercase">Correo Electrónico</span>
                            <span className="text-slate-800">{reviewingUser.email}</span>
                        </div>
                        <div>
                            <span className="text-slate-400 block font-bold uppercase">Teléfono</span>
                            <span className="text-slate-800">{reviewingUser.phone || 'No registrado'}</span>
                        </div>
                    </div>

                    {/* Document Viewer */}
                    <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            {/* Tabs */}
                            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
                                <button
                                    type="button"
                                    onClick={() => setActiveDocType('id')}
                                    className={`px-3 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${activeDocType === 'id' ? 'bg-white shadow-sm text-[#0e1b29]' : 'text-slate-500 hover:text-slate-800'
                                        }`}
                                >
                                    Cédula
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveDocType('work_proof')}
                                    className={`px-3 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${activeDocType === 'work_proof' ? 'bg-white shadow-sm text-[#0e1b29]' : 'text-slate-500 hover:text-slate-800'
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
                                        className="text-xs text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-1 rounded-lg font-bold flex items-center gap-1 transition-colors"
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
                                        className="text-xs text-indigo-600 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 px-2 py-1 rounded-lg font-bold flex items-center gap-1 transition-colors"
                                    >
                                        <ExternalLink className="w-3.5 h-3.5" />
                                        <span>Drive</span>
                                    </a>
                                )}
                            </div>
                        </div>

                        {/* Image Box */}
                        <div className="relative aspect-[16/10] w-full bg-slate-100 rounded-xl overflow-hidden border-2 border-slate-300 flex items-center justify-center group">
                            {activeDocUrl ? (
                                <DocumentImage
                                    src={activeDocUrl}
                                    alt="Documento"
                                    containerClassName="w-full h-full"
                                    objectFit="contain"
                                    showOpenButton={true}
                                />
                            ) : (
                                <span className="text-xs text-slate-400 font-medium">Documento no cargado</span>
                            )}
                        </div>

                        {/* Document Action Bar (Upload / Crop) */}
                        {onUpdatePicture && (
                            <div className="mt-3 flex flex-col sm:flex-row items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs">
                                <span className="text-slate-600 font-medium text-center sm:text-left">¿La imagen no es correcta, está torcida o tiene fondo?</span>

                                <div className="flex items-center gap-2 w-full sm:w-auto">
                                    {/* Crop Button (Only for Cédula) */}
                                    {activeDocType === 'id' && activeDocUrl && (
                                        <button
                                            type="button"
                                            onClick={() => setIsCropping(true)}
                                            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold transition-colors shadow-sm"
                                        >
                                            <Crop className="w-3.5 h-3.5" />
                                            <span>Recortar</span>
                                        </button>
                                    )}

                                    {/* Upload Button */}
                                    <label className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-bold cursor-pointer transition-colors shadow-sm">
                                        <Upload className="w-3.5 h-3.5" />
                                        <span>Subir Nueva</span>
                                        <input
                                            type="file"
                                            accept="image/png,image/jpeg,image/jpg,image/webp"
                                            className="hidden"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                    const reader = new FileReader();
                                                    reader.onload = () => {
                                                        const dataUrl = reader.result as string;
                                                        onUpdatePicture(reviewingUser.id, dataUrl, activeDocType);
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
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                            Observaciones del Administrador (Opcional):
                        </label>
                        <input
                            type="text"
                            value={reviewNotes}
                            onChange={(e) => setReviewNotes(e.target.value)}
                            placeholder="Ej. Cédula verificada con éxito o foto con reflejos"
                            className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-3 pt-2 border-t border-slate-200">
                        <button
                            type="button"
                            onClick={() => handleDecision('rechazado')}
                            className="flex-1 py-3 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs uppercase rounded-lg shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                            <X className="w-4 h-4" />
                            <span>Rechazar</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => handleDecision('aprobado')}
                            className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase rounded-lg shadow flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                            <Check className="w-4 h-4" />
                            <span>Aprobar</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Image Cropper Modal */}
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