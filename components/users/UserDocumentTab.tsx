'use client';

import React, { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { DocumentImage } from '@/lib/DocumentImage';
import { getOriginalDocumentUrl } from '@/lib/documentUtils';

interface UserDocumentTabProps {
  fullName: string;
  idPhotoUrl: string;
  workProofUrl?: string;
}

export const UserDocumentTab: React.FC<UserDocumentTabProps> = ({
  fullName,
  idPhotoUrl,
  workProofUrl,
}) => {
  const [docSubTab, setDocSubTab] = useState<'id' | 'work_proof'>('id');
  const activeUrl = docSubTab === 'work_proof' && workProofUrl ? workProofUrl : idPhotoUrl;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#0c141d]">
            Inspección de Documentos Digitalizados
          </h3>
          <p className="text-xs text-[#3a4c60]">
            Visualización completa sin recortes de tu cédula y constancia laboral.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDocSubTab('id')}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              docSubTab === 'id'
                ? 'bg-[#00439c] text-white'
                : 'bg-slate-100 text-[#3a4c60] hover:text-[#0c141d]'
            }`}
          >
            Cédula de Identidad
          </button>
          <button
            type="button"
            onClick={() => setDocSubTab('work_proof')}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              docSubTab === 'work_proof'
                ? 'bg-[#00439c] text-white'
                : 'bg-slate-100 text-[#3a4c60] hover:text-[#0c141d]'
            }`}
          >
            Comprobante Laboral
          </button>

          {getOriginalDocumentUrl(activeUrl) && (
            <a
              href={getOriginalDocumentUrl(activeUrl)!}
              target="_blank"
              rel="noreferrer"
              className="min-h-[40px] px-3 py-1.5 bg-[#e60000] hover:bg-[#cc0000] text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir en Google Drive</span>
            </a>
          )}
        </div>
      </div>

      <div className="w-full min-h-[380px] max-h-[600px] bg-slate-50 rounded-xl border border-slate-200 p-4 flex items-center justify-center relative">
        {docSubTab === 'work_proof' && !workProofUrl ? (
          <div className="text-xs text-[#3a4c60]">No hay comprobante laboral adjunto todavía.</div>
        ) : (
          <DocumentImage src={activeUrl} alt={fullName} objectFit="contain" />
        )}
      </div>
    </div>
  );
};
