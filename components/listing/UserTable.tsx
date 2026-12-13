import React from 'react';
import {
    CheckSquare, Square, ArrowUp, ArrowUpDown, FileCheck, Edit,
    Trash2, Eye, EyeOff, Mail, RotateCw, RotateCcw
} from 'lucide-react';
import { AppUser, PaymentBatch, VerificationStatus, formatIdNumber } from '@/lib/types';
import { DocumentImage } from '@/lib/DocumentImage';

interface UserTableProps {
    users: AppUser[];
    allSelected: boolean;
    selectedUserIds: string[];
    onToggleSelectAll: () => void;
    onToggleSelectUser: (id: string) => void;
    onSort: (type: 'name' | 'id' | 'status' | 'date') => void;
    sortBy: string;
    onEditUser: (user: AppUser) => void;
    onDeleteUser: (id: string) => void;
    onReviewUser: (user: AppUser) => void;
    onToggleVisibility: (id: string) => void;
    onForceReloadUser?: (ids: string[]) => void;
    batches: PaymentBatch[];
    onAssignBatch?: (ids: string[], batchId: string) => void;
    onRemoveBatch?: (ids: string[]) => void;
    onRevertToPending: (id: string) => void;
}

const renderStatusBadge = (status: VerificationStatus) => {
    if (status === 'aprobado') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                aprobado
            </span>
        );
    }
    if (status === 'pendiente') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                pendiente
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
            rechazado
        </span>
    );
};

export const UserTable: React.FC<UserTableProps> = ({
    users,
    allSelected,
    selectedUserIds,
    onToggleSelectAll,
    onToggleSelectUser,
    onSort,
    sortBy,
    onEditUser,
    onDeleteUser,
    onReviewUser,
    onToggleVisibility,
    onForceReloadUser,
    onRevertToPending
}) => {
    return (
        <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
                <thead>
                    <tr className="bg-slate-900 text-slate-100 font-bold uppercase tracking-wider border-b border-slate-200">
                        <th className="py-3.5 px-4 w-10 text-center">
                            <button type="button" onClick={onToggleSelectAll} className="cursor-pointer">
                                {allSelected ? (
                                    <CheckSquare className="w-4 h-4 text-[#d9251d]" />
                                ) : (
                                    <Square className="w-4 h-4 text-slate-400" />
                                )}
                            </button>
                        </th>
                        <th onClick={() => onSort('name')} className="py-3.5 px-4 cursor-pointer">
                            <div className="flex items-center gap-1.5">
                                <span>Nombre</span>
                                {sortBy === 'name-asc' ? (
                                    <ArrowUp className="w-3.5 h-3.5 text-[#d9251d]" />
                                ) : (
                                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                                )}
                            </div>
                        </th>
                        <th onClick={() => onSort('id')} className="py-3.5 px-4 cursor-pointer">
                            <div className="flex items-center gap-1.5">
                                <span>Cédula</span>
                                {sortBy === 'id-asc' ? (
                                    <ArrowUp className="w-3.5 h-3.5 text-[#d9251d]" />
                                ) : (
                                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                                )}
                            </div>
                        </th>
                        {/* NEW: Registration Date Header */}
                        <th onClick={() => onSort('date')} className="py-3.5 px-4 cursor-pointer whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                                <span>Registro</span>
                                {sortBy === 'date-desc' || sortBy === 'date-asc' ? (
                                    <ArrowUp className="w-3.5 h-3.5 text-[#d9251d]" />
                                ) : (
                                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                                )}
                            </div>
                        </th>
                        <th className="py-3.5 px-4">Teléfono</th>
                        <th className="py-3.5 px-4">Rol</th>
                        <th onClick={() => onSort('status')} className="py-3.5 px-4 cursor-pointer">
                            Estado
                        </th>
                        <th className="py-3.5 px-4 text-center">Visibilidad</th>
                        <th className="py-3.5 px-4 text-right">Acciones</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-400">
                    {users.length === 0 ? (
                        <tr>
                            <td colSpan={8} className="py-12 text-center text-slate-400">
                                No hay usuarios coincidentes
                            </td>
                        </tr>
                    ) : (
                        users.map(user => {
                            const isSelected = selectedUserIds.includes(user.id);
                            return (
                                <tr key={user.id} className={`transition-colors ${isSelected ? 'bg-amber-50/70' : 'hover:bg-slate-50'}`}>
                                    <td className="py-3.5 px-4 text-center">
                                        <button onClick={() => onToggleSelectUser(user.id)}>
                                            {isSelected ? (
                                                <CheckSquare className="w-4 h-4 text-[#d9251d]" />
                                            ) : (
                                                <Square className="w-4 h-4 text-slate-400" />
                                            )}
                                        </button>
                                    </td>
                                    <td className="py-3.5 px-4">
                                        <div className="flex items-center gap-3">
                                            <button onClick={() => onReviewUser(user)} className="w-14 h-10 rounded-lg overflow-hidden border-2 border-slate-900 bg-slate-100 shrink-0">
                                                <DocumentImage src={user.idPhotoUrl} alt={user.fullName} objectFit="cover" showLoadingSpinner={false} />
                                            </button>
                                            <div>
                                                <div className="font-bold text-slate-900 text-sm">{user.fullName}</div>
                                                <div className="text-[11px] text-slate-600 flex items-center gap-1">
                                                    <Mail className="w-3 h-3" />
                                                    {user.email}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="py-3.5 px-4 font-mono font-bold">
                                        {formatIdNumber(user)}
                                    </td>
                                    {/* NEW: Registration Date Data */}
                                    <td className="py-3.5 px-4 text-slate-600 font-mono tabular-nums">
                                        {user.createdAt || '—'}
                                    </td>

                                    <td className="py-3.5 px-4 font-mono text-slate-600">
                                        {user.phone || '—'}
                                    </td>
                                    <td className="py-3.5 px-4">
                                        <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-indigo-50 text-indigo-800 border border-indigo-200">
                                            {user.role}
                                        </span>
                                    </td>
                                    <td className="py-3.5 px-4">
                                        {renderStatusBadge(user.status)}
                                    </td>
                                    <td className="py-3.5 px-4 text-center">
                                        <button
                                            onClick={() => onToggleVisibility(user.id)}
                                            className={`px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 ${user.visibleToViewers ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'}`}
                                        >
                                            {user.visibleToViewers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                                        </button>
                                    </td>
                                    <td className="py-3.5 px-4 text-right">
                                        <div className="flex items-center justify-end gap-1.5">
                                            {onForceReloadUser && (
                                                <button onClick={() => onForceReloadUser([user.id])} className="p-1.5 text-amber-700 hover:bg-amber-100 rounded-lg" title="Recargar Foto">
                                                    <RotateCw className="w-4 h-4" />
                                                </button>
                                            )}

                                            {user.status !== 'pendiente' && (
                                                <button
                                                    onClick={() => onRevertToPending(user.id)}
                                                    className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg"
                                                    title="Revertir a Pendiente"
                                                >
                                                    <RotateCcw className="w-4 h-4" />
                                                </button>
                                            )}

                                            <button onClick={() => onReviewUser(user)} className="p-1.5 text-slate-700 hover:bg-slate-200 rounded-lg" title="Revisar">
                                                <FileCheck className="w-4 h-4" />
                                            </button>
                                            <button onClick={() => onEditUser(user)} className="p-1.5 text-slate-700 hover:bg-slate-200 rounded-lg" title="Editar">
                                                <Edit className="w-4 h-4" />
                                            </button>
                                            <button onClick={() => onDeleteUser(user.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg" title="Eliminar">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
        </div>
    );
};