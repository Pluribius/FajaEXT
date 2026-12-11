'use client';

import React from 'react';
import { X } from 'lucide-react';
import { DocumentImage } from '@/lib/DocumentImage';

interface PhotoZoomModalProps {
    imageUrl: string;
    onClose: () => void;
}

export const PhotoZoomModal: React.FC<PhotoZoomModalProps> = ({ imageUrl, onClose }) => {
    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md cursor-pointer animate-in fade-in duration-150"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="relative max-w-3xl w-full bg-white border border-slate-200 rounded-2xl p-4 shadow-2xl cursor-default"
            >
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0c141d]">
                        Visualización en Alta Resolución
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center p-1 rounded cursor-pointer text-[#3a4c60] hover:text-[#0c141d]"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <div className="w-full h-[65vh] rounded-xl overflow-hidden border border-slate-200 relative flex items-center justify-center bg-slate-50">
                    <DocumentImage src={imageUrl} alt="Documento en alta resolución" objectFit="contain" />
                </div>
            </div>
        </div>
    );
};