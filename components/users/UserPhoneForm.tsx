'use client';

import React from 'react';
import { X } from 'lucide-react';

interface UserPhoneFormProps {
    currentPhone: string;
    isEditingPhone: boolean;
    onClosePhone: () => void;
    newPhone: string;
    onNewPhoneChange: (val: string) => void;
    onSubmitPhone: (e: React.FormEvent) => void;
    isSubmittingPhone: boolean;
    phoneMsg: { success: boolean; text: string } | null;
}

export const UserPhoneForm: React.FC<UserPhoneFormProps> = ({
    currentPhone,
    isEditingPhone,
    onClosePhone,
    newPhone,
    onNewPhoneChange,
    onSubmitPhone,
    isSubmittingPhone,
    phoneMsg,
}) => {
    if (!isEditingPhone) return null;

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200" onClick={onClosePhone}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md flex flex-col border border-slate-200 my-8 animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50 rounded-t-2xl">
                    <span className="text-sm font-bold text-slate-800">
                        Actualizar Teléfono
                    </span>
                    <button
                        type="button"
                        onClick={onClosePhone}
                        className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 flex flex-col gap-4">
                    <form onSubmit={onSubmitPhone} className="flex flex-col gap-3">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nuevo Teléfono</label>
                            <input
                                type="tel"
                                placeholder={currentPhone || "Ej. +58 414-1234567"}
                                value={newPhone}
                                onChange={(e) => onNewPhoneChange(e.target.value)}
                                className="w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#00439c] tabular-nums"
                                required
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={isSubmittingPhone}
                            className="w-full min-h-[44px] bg-[#00439c] hover:bg-[#00337a] text-white font-bold text-sm uppercase tracking-wider rounded-xl transition-colors disabled:opacity-50"
                        >
                            {isSubmittingPhone ? 'Guardando...' : 'Guardar Nuevo Teléfono'}
                        </button>
                    </form>

                    {phoneMsg && (
                        <p className={`text-sm mt-2 font-semibold text-center ${phoneMsg.success ? 'text-emerald-600' : 'text-red-600'}`}>
                            {phoneMsg.text}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};