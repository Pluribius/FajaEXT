'use client';

import React from 'react';
import { CheckSquare, Square, FileCheck, Edit, Trash2, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { AppUser, PaymentBatch, formatIdNumber } from '@/lib/types';
import { DocumentImage } from '@/lib/DocumentImage';

interface UserMobileCardsProps {
    users: AppUser[];
    selectedUserIds: string[];
    onToggleSelectUser: (id: string) => void;
    onEditUser: (user: AppUser) => void;
    onDeleteUser: (id: string) => void;
    onReviewUser: (user: AppUser) => void;
    onToggleVisibility: (id: string) => void;
    batches: PaymentBatch[];
    onAssignBatch?: (ids: string[], batchId: string) => void;
    onRemoveBatch?: (ids: string[]) => void;
    onRevertToPending: (id: string) => void; // New Prop
}

export const UserMobileCards: React.FC<UserMobileCardsProps> = ({
    users,
    selectedUserIds,
    onToggleSelectUser,
    onEditUser,
    onDeleteUser,
    onReviewUser,
    onToggleVisibility,
    batches,
    onAssignBatch,
    onRevertToPending
}) => {
    return (
        <div className="md:hidden divide-y divide-slate-200">
            {users.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">No hay usuarios</div>
            ) : (
                users.map(user => {
                    const isSelected = selectedUserIds.includes(user.id);
                    const batchName = batches.find(b => b.id === user.batchId)?.name || 'Sin lote';
                    return (
                        <div key={user.id} className={`p-3.5 space-y-3 ${isSelected ? 'bg-amber-50/70' : 'bg-white'}`}>
                            <div className="flex items-start gap-2.5">
                                <button onClick={() => onToggleSelectUser(user.id)} className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500">
                                    {isSelected ? <CheckSquare className="w-5 h-5 text-[#d9251d]" /> : <Square className="w-5 h-5" />}
                                </button>
                                <button onClick={() => onReviewUser(user)} className="w-14 h-10 rounded-lg overflow-hidden border bg-slate-100">
                                    <DocumentImage src={user.idPhotoUrl} alt={user.fullName} objectFit="cover" showLoadingSpinner={false} />
                                </button>
                                <div className="min-w-0 flex-1">
                                    <div className="font-bold text-slate-900 text-sm truncate">{user.fullName}</div>
                                    <div className="text-xs text-slate-500 break-all">{user.email}</div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                                <div><span className="text-[10px] font-bold text-slate-400 block">Cédula</span><span className="font-mono font-bold">{formatIdNumber(user)}</span></div>
                                <div><span className="text-[10px] font-bold text-slate-400 block">Teléfono</span><span className="font-mono">{user.phone || '—'}</span></div>
                                <div><span className="text-[10px] font-bold text-slate-400 block">Rol</span><span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-indigo-50 text-indigo-800 border">{user.role}</span></div>
                                <div><span className="text-[10px] font-bold text-slate-400 block">Lote</span><span className="text-xs font-semibold">{batchName}</span></div>

                                {/* NEW: Registration Date for Mobile */}
                                <div><span className="text-[10px] font-bold text-slate-400 block">Registro</span><span className="font-mono text-slate-700 tabular-nums">{user.createdAt}</span></div>
                                <div>
                                    <span className="text-[10px] font-bold text-slate-400 block mb-1">Visibilidad</span>

                                    <button onClick={() => onToggleVisibility(user.id)} className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 ${user.visibleToViewers ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
                                        {user.visibleToViewers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                                        {user.visibleToViewers ? 'Visible' : 'Oculto'}
                                    </button>
                                </div>
                            </div>

                            <div className="pt-2 flex justify-end gap-2">
                                {/* Revert to Pending Button */}
                                {user.status !== 'pendiente' && (
                                    <button
                                        onClick={() => onRevertToPending(user.id)}
                                        className="p-2 bg-amber-50 rounded-lg text-amber-600"
                                        title="Revertir a Pendiente"
                                    >
                                        <RotateCcw className="w-4 h-4" />
                                    </button>
                                )}
                                <button onClick={() => onReviewUser(user)} className="p-2 bg-slate-100 rounded-lg text-slate-700"><FileCheck className="w-4 h-4" /></button>
                                <button onClick={() => onEditUser(user)} className="p-2 bg-slate-100 rounded-lg text-slate-700"><Edit className="w-4 h-4" /></button>
                                <button onClick={() => onDeleteUser(user.id)} className="p-2 bg-red-50 rounded-lg text-red-600"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        </div>
                    );
                })
            )}
        </div>
    );
};