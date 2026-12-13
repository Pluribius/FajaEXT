import React, { useState } from 'react';
import { Lock, Upload, ExternalLink, FileText } from 'lucide-react';
import { DocumentImage } from '@/lib/DocumentImage';
import { getOriginalDocumentUrl, isPdfDocument } from '@/lib/documentUtils';

export const PortalDocuments = ({ currentUser, isUploading, uploadMsg, onUpload, docRef, workProofRef }: any) => {
    const [tab, setTab] = useState<'id' | 'work_proof'>('id');
    const isLocked = currentUser.status === 'aprobado';
    const url = tab === 'id' ? currentUser.idPhotoUrl : currentUser.workProofUrl;
    const isPdf = isPdfDocument(url);

    return (
        <div className="bg-white rounded-2xl p-6 shadow-lg border border-white/10 text-[#0e1b29]">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-xs font-bold text-slate-500 uppercase">Documentos Digitalizados</h3>
                {isLocked && <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-200">Verificado</span>}
            </div>

            <div className="flex gap-2 mb-4 bg-slate-100 p-1 rounded-xl">
                <button onClick={() => setTab('id')} className={`flex-1 py-1.5 text-xs font-bold rounded-lg ${tab === 'id' ? 'bg-white shadow-sm' : 'text-slate-500'}`}>Cédula</button>
                <button onClick={() => setTab('work_proof')} className={`flex-1 py-1.5 text-xs font-bold rounded-lg ${tab === 'work_proof' ? 'bg-white shadow-sm' : 'text-slate-500'}`}>BANAVIH</button>
            </div>

            <div className="relative w-full h-48 bg-slate-50 rounded-xl mb-4 border flex items-center justify-center overflow-hidden group">
                {url ? (
                    <>
                        {isPdf ? (
                            <div className="flex flex-col items-center justify-center text-slate-400">
                                <FileText className="w-12 h-12 mb-2 text-red-500/80" />
                                <span className="text-sm font-bold text-slate-600">Documento PDF</span>
                                <span className="text-xs text-slate-400 mt-1">Abre el archivo para visualizarlo</span>
                            </div>
                        ) : (


                            <DocumentImage
                                key={url}
                                src={url}
                                alt="Documento"
                                objectFit="contain"
                                containerClassName="w-full h-full"
                            />
                        )}

                        <div className="absolute inset-0 bg-[#0e1b29]/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity backdrop-blur-sm">
                            <a href={getOriginalDocumentUrl(url)} target="_blank" rel="noreferrer" className="px-3 py-1.5 bg-white text-[#0e1b29] rounded-lg text-xs font-bold flex items-center gap-1 shadow-lg">
                                <ExternalLink className="w-3 h-3" /> Ver Original
                            </a>
                        </div>
                    </>
                ) : (
                    <span className="text-sm text-slate-400">No cargado</span>
                )}
            </div>

            <div className="flex flex-col gap-2">
                <input type="file" ref={tab === 'id' ? docRef : workProofRef} onChange={(e) => onUpload(e, tab)} className="hidden" accept="image/*,application/pdf" />
                <button
                    onClick={() => (tab === 'id' ? docRef : workProofRef).current?.click()}
                    disabled={isUploading || isLocked}
                    className={`w-full py-2.5 text-sm font-bold rounded-xl flex items-center justify-center gap-2 ${isLocked ? 'bg-slate-100 text-slate-500' : 'bg-[#00439c] text-white hover:bg-[#00337a]'}`}
                >
                    {isLocked ? <><Lock className="w-4 h-4" /> Cambios Bloqueados</> : <><Upload className="w-4 h-4" /> {isUploading ? 'Subiendo...' : 'Actualizar Documento'}</>}
                </button>
                {uploadMsg && <p className={`text-xs text-center font-semibold ${uploadMsg.success ? 'text-emerald-600' : 'text-red-600'}`}>{uploadMsg.text}</p>}
            </div>
        </div>
    );
};