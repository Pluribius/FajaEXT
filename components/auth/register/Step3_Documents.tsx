import React from 'react';
import { Upload, FileText } from 'lucide-react';
import { DocumentImage } from '@/lib/DocumentImage';
import { isPdfDocument } from '@/lib/documentUtils';

export const Step3_Documents = ({ idPhotoUrl, setFileInputRef, workProofUrl, setWorkProofInputRef, handleFileUpload, handleWorkProofUpload, onNext, onBack }: any) => (
    <div className="space-y-3">
        <input type="file" ref={setFileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
        <input type="file" ref={setWorkProofInputRef} onChange={handleWorkProofUpload} accept="image/*,application/pdf" className="hidden" />

        {/* ID Upload */}
        {idPhotoUrl ? (
            <div className="p-3 bg-slate-50 border-2 border-emerald-500/50 rounded-lg flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <div className="w-16 h-12 rounded bg-slate-200 overflow-hidden"><DocumentImage src={idPhotoUrl} alt="ID" objectFit="cover" showLoadingSpinner={false} /></div>
                    <span className="text-xs font-bold text-emerald-700">Cédula cargada</span>
                </div>
                <button type="button" onClick={() => setFileInputRef.current?.click()} className="text-xs font-bold text-[#d9251d]">Cambiar</button>
            </div>
        ) : (
            <div onClick={() => setFileInputRef.current?.click()} className="p-4 border-2 border-dashed rounded-lg text-center cursor-pointer">
                <Upload className="w-5 h-5 mx-auto mb-1" /> <span className="text-xs font-bold">Subir foto de tu cédula</span>
            </div>
        )}

        {/* BANAVIH Upload */}
        {workProofUrl ? (
            <div className="p-3 bg-slate-50 border-2 border-indigo-500/50 rounded-lg flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <div className="w-16 h-12 rounded bg-slate-200 overflow-hidden flex items-center justify-center">
                        {isPdfDocument(workProofUrl) ? <FileText className="w-6 h-6 text-red-500" /> : <DocumentImage src={workProofUrl} alt="BANAVIH" objectFit="cover" showLoadingSpinner={false} />}
                    </div>
                    <span className="text-xs font-bold text-indigo-700">Constancia cargada</span>
                </div>
                <button type="button" onClick={() => setWorkProofInputRef.current?.click()} className="text-xs font-bold text-[#d9251d]">Cambiar</button>
            </div>
        ) : (
            <div onClick={() => setWorkProofInputRef.current?.click()} className="p-4 border-2 border-dashed rounded-lg text-center cursor-pointer">
                <Upload className="w-5 h-5 mx-auto mb-1" /> <span className="text-xs font-bold">Subir constancia BANAVIH (PNG, JPG, PDF)</span>
            </div>
        )}

        <div className="flex gap-2 justify-between pt-2">
            <button type="button" onClick={onBack} className="min-h-[40px] px-4 py-2 border rounded-lg text-xs font-bold">Atrás</button>
            <button type="button" onClick={onNext} disabled={!idPhotoUrl} className="min-h-[40px] px-4 py-2 bg-[#d9251d] text-white rounded-lg text-xs font-bold disabled:opacity-50">Continuar</button>
        </div>
    </div>
);