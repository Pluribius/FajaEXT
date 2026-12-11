import React from 'react';
import { AlertCircle, X, Trash2, RotateCw } from 'lucide-react';
import { AppUser, formatIdNumber } from '@/lib/types';

interface DeleteConfirmModalProps {
    isOpen: boolean;
    targetIds: string[];
    users: AppUser[];
    confirmText: string;
    isDeleting: boolean;
    onClose: () => void;
    onConfirmTextChange: (text: string) => void;
    onExecute: () => Promise<void>;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
    isOpen, targetIds, users, confirmText, isDeleting, onClose, onConfirmTextChange, onExecute
}) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <div className="bg-white rounded-2xl max-w-md w-full border border-red-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="bg-red-700 text-white p-5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <AlertCircle className="w-5 h-5" />
                        <h3 className="text-base font-bold">
                            {targetIds.length > 1 ? `¿Eliminar ${targetIds.length} Usuarios?` : '¿Eliminar Usuario?'}
                        </h3>
                    </div>
                    <button onClick={onClose} className="text-red-200 hover:text-white" disabled={isDeleting}><X className="w-5 h-5" /></button>
                </div>

                <div className="p-6 space-y-4 text-xs text-slate-700">
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl space-y-1.5 text-red-900">
                        <p className="font-bold text-sm text-red-700">⚠️ Esta acción es irreversible.</p>
                        <p>Se eliminarán de forma permanente los perfiles y registros vinculados en Supabase.</p>
                    </div>

                    <div>
                        <span className="font-bold uppercase text-[11px] text-slate-500 block mb-1">Usuarios ({targetIds.length}):</span>
                        <div className="max-h-32 overflow-y-auto bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1">
                            {users.filter(u => targetIds.includes(u.id)).map(u => (
                                <div key={u.id} className="flex justify-between text-[11px]">
                                    <span className="font-bold text-slate-800">{u.fullName}</span>
                                    <span className="font-mono text-slate-500">{formatIdNumber(u)}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-1.5 pt-2">
                        <label className="block font-bold text-slate-800">
                            Escribe <span className="text-red-600 font-mono font-black">ELIMINAR</span> para confirmar:
                        </label>
                        <input
                            type="text"
                            autoFocus
                            value={confirmText}
                            onChange={(e) => onConfirmTextChange(e.target.value)}
                            disabled={isDeleting}
                            className="w-full p-2.5 bg-slate-50 border-2 border-slate-300 focus:border-red-600 rounded-lg text-slate-900 font-mono font-bold tracking-wider text-sm focus:outline-none"
                        />
                    </div>

                    <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                        <button onClick={onClose} disabled={isDeleting} className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-700">Cancelar</button>
                        <button
                            onClick={onExecute}
                            disabled={confirmText.trim().toUpperCase() !== 'ELIMINAR' || isDeleting}
                            className="px-5 py-2 bg-red-600 hover:bg-red-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold rounded-lg shadow flex items-center gap-2"
                        >
                            {isDeleting ? <><RotateCw className="w-4 h-4 animate-spin" /> Eliminando...</> : <><Trash2 className="w-4 h-4" /> Confirmar</>}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};