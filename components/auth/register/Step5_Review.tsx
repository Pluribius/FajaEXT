import React from 'react';
import { Loader2, CheckCircle2, FileText } from 'lucide-react';
import { DocumentImage } from '@/lib/DocumentImage';
import { isPdfDocument } from '@/lib/documentUtils';

export const Step5_Review = ({ email, fullName, idType, idNumber, phone, company, idPhotoUrl, workProofUrl, onBack, isSubmitting }: any) => (
    <div className="space-y-3 text-xs">
        <div className="p-3.5 bg-slate-50 border rounded-xl space-y-1.5">
            <div><strong>Nombre:</strong> {fullName}</div>
            <div><strong>Correo:</strong> {email}</div>
            <div><strong>Cédula:</strong> {idType ? 'V-' : 'E-'}{idNumber}</div>
            <div><strong>Teléfono:</strong> {phone}</div>
            <div><strong>Empresa:</strong> {company}</div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2 bg-slate-50 border rounded-lg">
                <span className="text-[10px] font-bold uppercase block mb-1">Cédula</span>
                <div className="w-full h-20 rounded overflow-hidden"><DocumentImage src={idPhotoUrl} alt="Cédula" objectFit="cover" showLoadingSpinner={false} /></div>
            </div>
            <div className="p-2 bg-slate-50 border rounded-lg">
                <span className="text-[10px] font-bold uppercase block mb-1">BANAVIH</span>
                <div className="w-full h-20 rounded overflow-hidden flex items-center justify-center bg-slate-200">
                    {workProofUrl ? (isPdfDocument(workProofUrl) ? <FileText className="w-8 h-8 text-red-500" /> : <DocumentImage src={workProofUrl} alt="BANAVIH" objectFit="cover" showLoadingSpinner={false} />) : <span className="text-slate-400">Sin adjunto</span>}
                </div>
            </div>
        </div>
        <div className="flex gap-2 justify-between pt-2">
            <button type="button" onClick={onBack} className="min-h-[40px] px-4 py-2 border rounded-lg text-xs font-bold">Atrás</button>
            <button type="submit" disabled={isSubmitting} className="min-h-[42px] px-5 py-2 bg-[#d9251d] text-white rounded-lg text-xs font-bold uppercase inline-flex items-center gap-2 disabled:opacity-50">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>{isSubmitting ? 'Registrando...' : 'Finalizar Registro'}</span>
            </button>
        </div>
    </div>
);