'use client';

import React, { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import { X, Check, Loader2, Upload } from 'lucide-react';
import { getCroppedImg } from '@/lib/cropImage';

interface ImageCropperModalProps {
    imageUrl: string;
    onClose: () => void;
    onSave: (croppedBase64: string) => Promise<void>;
    isSaving: boolean;
}

export const ImageCropperModal: React.FC<ImageCropperModalProps> = ({
    imageUrl,
    onClose,
    onSave,
    isSaving,
}) => {
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);

    const onCropComplete = useCallback((_croppedArea: any, croppedAreaPixels: any) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const handleSave = async () => {
        try {
            const croppedImage = await getCroppedImg(imageUrl, croppedAreaPixels);
            if (croppedImage) {
                await onSave(croppedImage);
            }
        } catch (e) {
            console.error(e);
        }
    };

    return (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden">

                <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50">
                    <span className="text-sm font-bold text-slate-800">Recortar Documento</span>
                    <button onClick={onClose} disabled={isSaving} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="relative w-full h-[400px] bg-slate-900">
                    <Cropper
                        image={imageUrl}
                        crop={crop}
                        zoom={zoom}
                        aspect={1.58} // Standard ID card aspect ratio
                        onCropChange={setCrop}
                        onCropComplete={onCropComplete}
                        onZoomChange={setZoom}
                    />
                </div>

                <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col gap-4">
                    <div className="flex items-center gap-4">
                        <span className="text-xs font-bold text-slate-600">Zoom</span>
                        <input
                            type="range"
                            value={zoom}
                            min={1}
                            max={3}
                            step={0.1}
                            aria-labelledby="Zoom"
                            onChange={(e) => setZoom(Number(e.target.value))}
                            className="w-full accent-[#00439c]"
                        />
                    </div>

                    <div className="flex justify-end gap-2">
                        <button
                            onClick={onClose}
                            disabled={isSaving}
                            className="px-4 py-2 text-sm font-bold text-slate-600 bg-slate-200 hover:bg-slate-300 rounded-xl transition-colors disabled:opacity-50"
                        >
                            Cancelar
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={isSaving}
                            className="px-4 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2"
                        >
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                            {isSaving ? 'Subiendo...' : 'Recortar y Guardar'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};