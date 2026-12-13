'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
    Search, X, Eye, CheckSquare, Square, Filter, RefreshCw,
    Download, RotateCw, RotateCcw, ChevronDown, Check, Trash2, EyeOff
} from 'lucide-react';
import { AppUser, PaymentBatch, UserRole, VerificationStatus } from '@/lib/types';
import { UserTable } from './UserTable';
import { UserMobileCards } from './UserMobileCards';
import { DeleteConfirmModal } from './DeleteConfirmModal';
import { MultiBatchFilter, matchesBatchFilter } from './MultiBatchFilter';

type SortOption = 'name-asc' | 'name-desc' | 'date-desc' | 'date-asc' | 'id-asc' | 'id-desc' | 'status';

const STORAGE_KEY = 'user_management_tab_preferences_v1';
const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
    { value: 'client', label: 'Clientes' },
    { value: 'viewer', label: 'Visores' },
    { value: 'admin', label: 'Admins' },
];

interface UserManagementTabProps {
    users: AppUser[];
    setEditingUser: (user: AppUser) => void;
    deleteUser: (id: string) => void;
    bulkDeleteUsers?: (ids: string[]) => Promise<void>;
    toggleViewerVisibility: (id: string) => void;
    reviewUserStatus: (id: string, status: VerificationStatus, notes?: string) => void;
    bulkReviewUserStatus: (ids: string[], status: VerificationStatus, notes?: string) => void;
    bulkToggleViewerVisibility: (ids: string[], visible: boolean) => void;
    forceReloadUserPictures?: (ids: string[]) => void;
    onSelectUserForReview: (user: AppUser) => void;
    batches?: PaymentBatch[];
    onSelectionChange?: (ids: string[]) => void;
    onAssignBatch?: (ids: string[], batchId: string) => Promise<void>;
    onRemoveBatch?: (ids: string[]) => Promise<void>;
}

export const UserManagementTab: React.FC<UserManagementTabProps> = ({
    users, setEditingUser, deleteUser, bulkDeleteUsers, toggleViewerVisibility,
    bulkReviewUserStatus, bulkToggleViewerVisibility, forceReloadUserPictures,
    onSelectUserForReview, batches = [], onSelectionChange, onAssignBatch, onRemoveBatch,
}) => {
    const [hasHydrated, setHasHydrated] = useState(false);
    const isFirstFilterRender = useRef(true);

    const [searchQuery, setSearchQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState<UserRole[]>([]);
    const [statusFilter, setStatusFilter] = useState<string>('todos');
    const [batchFilter, setBatchFilter] = useState<string[]>([]);
    const [onlyVisibleFilter, setOnlyVisibleFilter] = useState(false);
    const [sortBy, setSortBy] = useState<SortOption>('name-asc');

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState<number>(25);
    const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
    const [isBulkMenuOpen, setIsBulkMenuOpen] = useState(false);

    const [deleteModalState, setDeleteModalState] = useState<{
        isOpen: boolean; targetIds: string[]; confirmText: string; isDeleting: boolean;
    }>({ isOpen: false, targetIds: [], confirmText: '', isDeleting: false });

    useEffect(() => {
        if (onSelectionChange) onSelectionChange(selectedUserIds);
    }, [selectedUserIds, onSelectionChange]);

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const saved = JSON.parse(raw);
                if (saved.searchQuery) setSearchQuery(saved.searchQuery);
                if (saved.roleFilter) setRoleFilter(saved.roleFilter);
                if (saved.statusFilter) setStatusFilter(saved.statusFilter);
                if (saved.sortBy) setSortBy(saved.sortBy);
                if (saved.itemsPerPage) setItemsPerPage(saved.itemsPerPage);
                if (saved.currentPage) setCurrentPage(saved.currentPage);
            }
        } catch { }
        setHasHydrated(true);
    }, []);

    useEffect(() => {
        if (!hasHydrated) return;
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
                searchQuery, roleFilter, statusFilter, sortBy, itemsPerPage, currentPage
            }));
        } catch { }
    }, [hasHydrated, searchQuery, roleFilter, statusFilter, sortBy, itemsPerPage, currentPage]);

    useEffect(() => {
        if (!hasHydrated) return;
        if (isFirstFilterRender.current) {
            isFirstFilterRender.current = false;
            return;
        }
        setCurrentPage(1);
    }, [hasHydrated, searchQuery, roleFilter, statusFilter, batchFilter, onlyVisibleFilter, sortBy, itemsPerPage]);

    const totalUsers = users.length;
    const pendingReviews = users.filter((u) => u.status === 'pendiente').length;
    const approvedUsers = users.filter((u) => u.status === 'aprobado').length;
    const rejectedUsers = users.filter((u) => u.status === 'rechazado').length;

    const filteredUsers = useMemo(() => {
        const rawSearch = searchQuery.trim().toLowerCase();
        const cleanDigits = searchQuery.replace(/\D/g, '');

        const filtered = users.filter((u) => {
            const formattedId = u.idNumber.toLowerCase();
            const matchesSearch = !rawSearch || u.email.toLowerCase().includes(rawSearch) || u.fullName.toLowerCase().includes(rawSearch) || formattedId.includes(rawSearch) || u.phone.toLowerCase().includes(rawSearch) || (cleanDigits.length > 0 && u.idNumber.replace(/\D/g, '').includes(cleanDigits));
            const matchesRole = roleFilter.length === 0 || roleFilter.includes(u.role);
            const matchesStatus = statusFilter === 'todos' || u.status === statusFilter;
            const matchesBatch = matchesBatchFilter(u.batchId, batchFilter);
            const matchesVisible = !onlyVisibleFilter || u.visibleToViewers;
            return matchesSearch && matchesRole && matchesStatus && matchesBatch && matchesVisible;
        });

        return filtered.sort((a, b) => {
            switch (sortBy) {
                case 'name-asc': return a.fullName.localeCompare(b.fullName, 'es');
                case 'name-desc': return b.fullName.localeCompare(a.fullName, 'es');
                // Add these two cases:
                case 'date-desc': return (b.createdAt || '').localeCompare(a.createdAt || '');
                case 'date-asc': return (a.createdAt || '').localeCompare(b.createdAt || '');

                case 'id-asc': return (parseInt(a.idNumber.replace(/\D/g, '')) || 0) - (parseInt(b.idNumber.replace(/\D/g, '')) || 0);
                case 'id-desc': return (parseInt(b.idNumber.replace(/\D/g, '')) || 0) - (parseInt(a.idNumber.replace(/\D/g, '')) || 0);
                case 'status': return a.status.localeCompare(b.status);
                default: return 0;
            }
        });
    }, [users, searchQuery, roleFilter, statusFilter, batchFilter, onlyVisibleFilter, sortBy]);

    const totalPages = Math.max(1, Math.ceil(filteredUsers.length / itemsPerPage));
    const effectivePage = Math.min(currentPage, totalPages);
    const startIndex = (effectivePage - 1) * itemsPerPage;
    const endIndex = Math.min(filteredUsers.length, startIndex + itemsPerPage);
    const paginatedUsers = itemsPerPage >= 9999 ? filteredUsers : filteredUsers.slice(startIndex, endIndex);

    const isAllCurrentPageSelected = paginatedUsers.length > 0 && paginatedUsers.every(u => selectedUserIds.includes(u.id));

    const handleToggleRole = (role: UserRole) => {
        setRoleFilter(prev => prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]);
    };

    const handleToggleSelectAllPage = () => {
        if (isAllCurrentPageSelected) {
            setSelectedUserIds(prev => prev.filter(id => !paginatedUsers.some(u => u.id === id)));
        } else {
            setSelectedUserIds(prev => [...new Set([...prev, ...paginatedUsers.map(u => u.id)])]);
        }
    };

    const handleBulkStatusChange = async (status: VerificationStatus) => {
        if (selectedUserIds.length === 0) return;
        await bulkReviewUserStatus(selectedUserIds, status, `Actualización masiva`);
        setSelectedUserIds([]);
        setIsBulkMenuOpen(false);
    };

    const handleOpenDeleteModal = (targetIds: string[]) => {
        setDeleteModalState({ isOpen: true, targetIds, confirmText: '', isDeleting: false });
    };

    // New handler to revert a single user to pending
    const handleRevertToPending = (userId: string) => {
        if (confirm('¿Revertir este expediente a Pendiente? El usuario volverá a la cola de validación.')) {
            bulkReviewUserStatus([userId], 'pendiente', 'Revertido manualmente por el administrador');
        }
    };

    return (
        <div className="bg-white rounded-xl border border-slate-900 shadow-sm overflow-visible text-slate-900 relative">

            {/* COMPACT STICKY TOOLBAR */}
            <div className="sticky top-[60px] z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 p-2.5 rounded-t-xl flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Buscar..."
                            className="w-full h-9 pl-9 pr-8 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#0e1b29]"
                        />
                        {searchQuery && (
                            <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600">
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-1 bg-slate-100 border border-slate-300 rounded-lg p-0.5 h-9">
                        {ROLE_OPTIONS.map((role) => {
                            const active = roleFilter.includes(role.value) || (role.value === 'client' && roleFilter.length === 0);
                            return (
                                <button key={role.value} type="button" onClick={() => handleToggleRole(role.value)} className={`h-full px-2.5 rounded-md text-[11px] font-bold transition-colors ${active ? 'bg-[#0e1b29] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200'}`}>
                                    {role.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex items-center gap-1.5 h-9">
                        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-full px-2 bg-slate-50 border border-slate-300 rounded-lg text-[11px] font-semibold text-slate-700 cursor-pointer">
                            <option value="todos">Estados</option>
                            <option value="pendiente">Pendientes ({pendingReviews})</option>
                            <option value="aprobado">Aprobados</option>
                            <option value="rechazado">Rechazados</option>
                        </select>
                        <MultiBatchFilter
                            batches={batches}
                            selectedBatches={batchFilter}
                            onChange={setBatchFilter}
                            className="h-full"
                        />
                        <button type="button" onClick={() => setOnlyVisibleFilter(!onlyVisibleFilter)} className={`h-full px-2 rounded-lg text-[11px] font-bold border transition-colors ${onlyVisibleFilter ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-300'}`} title="Solo Visibles">
                            <Eye className="w-3.5 h-3.5" />
                        </button>
                    </div>

                    <div className="flex items-center gap-1 h-9 ml-auto">
                        {forceReloadUserPictures && (
                            <button onClick={() => forceReloadUserPictures(selectedUserIds.length > 0 ? selectedUserIds : filteredUsers.map(u => u.id))} className="h-full px-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg text-slate-600" title="Recargar Fotos">
                                <RefreshCw className="w-4 h-4" />
                            </button>
                        )}
                        <button type="button" className="h-full px-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg text-slate-600" title="Exportar">
                            <Download className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 gap-2">
                    <div className="flex items-center gap-2">
                        <button onClick={handleToggleSelectAllPage} className="font-bold text-[#0e1b29] hover:text-[#d9251d] flex items-center gap-1">
                            {isAllCurrentPageSelected ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                            Seleccionar Página
                        </button>
                        <span>|</span>
                        <span>Mostrando <strong>{filteredUsers.length === 0 ? 0 : startIndex + 1} - {endIndex}</strong> de {filteredUsers.length}</span>
                    </div>

                    <div className="flex items-center gap-2">
                        <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortOption)} className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[11px] font-semibold cursor-pointer">
                            <option value="name-asc">Nombre: A → Z</option>
                            <option value="name-desc">Nombre: Z → A</option>
                            <option value="date-desc">Registro: Más recientes</option>
                            <option value="date-asc">Registro: Más antiguos</option>
                            <option value="id-asc">Cédula: Menor</option>
                            <option value="id-desc">Cédula: Mayor</option>
                            <option value="status">Estado</option>
                        </select>

                        <div className="flex items-center gap-1">
                            <button onClick={() => setCurrentPage(1)} disabled={effectivePage === 1} className="p-1 border rounded bg-white disabled:opacity-40">«</button>
                            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={effectivePage === 1} className="p-1 border rounded bg-white disabled:opacity-40">‹</button>
                            <span className="px-1">Pág. <strong>{effectivePage}</strong>/{totalPages}</span>
                            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={effectivePage === totalPages} className="p-1 border rounded bg-white disabled:opacity-40">›</button>
                            <button onClick={() => setCurrentPage(totalPages)} disabled={effectivePage === totalPages} className="p-1 border rounded bg-white disabled:opacity-40">»</button>
                        </div>

                        <select value={itemsPerPage} onChange={(e) => setItemsPerPage(Number(e.target.value))} className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[11px] font-semibold cursor-pointer">
                            <option value={10}>10 / pág</option>
                            <option value={25}>25 / pág</option>
                            <option value={50}>50 / pág</option>
                            <option value={100}>100 / pág</option>
                            <option value={9999}>Todos</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* BULK ACTIONS FLOATING BAR */}
            {selectedUserIds.length > 0 && (
                <div className="bg-[#0e1b29] text-white p-2 flex flex-wrap items-center justify-between gap-2 shadow-lg border-b border-slate-700 relative z-30">
                    <div className="flex items-center gap-2 px-2">
                        <span className="w-5 h-5 rounded-full bg-[#d9251d] flex items-center justify-center font-bold text-[10px]">{selectedUserIds.length}</span>
                        <span className="text-xs font-bold">seleccionados</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                        {forceReloadUserPictures && <button onClick={() => forceReloadUserPictures(selectedUserIds)} className="px-2.5 py-1 bg-amber-600 rounded text-[11px] font-bold" title="Recargar Fotos"><RotateCw className="w-3.5 h-3.5 inline mr-1" /> Recargar</button>}

                        <div className="relative">
                            <button onClick={() => setIsBulkMenuOpen(!isBulkMenuOpen)} className="px-2.5 py-1 bg-indigo-600 rounded text-[11px] font-bold flex items-center gap-1">
                                Acciones <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                            {isBulkMenuOpen && (
                                <div className="absolute right-0 mt-1 w-48 bg-white border border-slate-200 rounded-lg shadow-xl py-1 z-50 text-slate-900">
                                    {/* Existing Actions */}
                                    <button onClick={() => handleBulkStatusChange('aprobado')} className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-100 flex items-center gap-2">
                                        <Check className="w-3.5 h-3.5 text-emerald-600" /> Aprobar Cédulas
                                    </button>
                                    <button onClick={() => handleBulkStatusChange('rechazado')} className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-100 flex items-center gap-2">
                                        <X className="w-3.5 h-3.5 text-red-600" /> Rechazar Cédulas
                                    </button>

                                    {/* NEW: Revert to Pending Action */}
                                    <button onClick={() => handleBulkStatusChange('pendiente')} className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-100 flex items-center gap-2">
                                        <RotateCcw className="w-3.5 h-3.5 text-amber-600" /> Revertir a Pendiente
                                    </button>

                                    <button onClick={() => { bulkToggleViewerVisibility(selectedUserIds, true); setIsBulkMenuOpen(false); }} className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-100 flex items-center gap-2">
                                        <Eye className="w-3.5 h-3.5 text-indigo-600" /> Hacer Visibles
                                    </button>
                                    <button onClick={() => { bulkToggleViewerVisibility(selectedUserIds, true); setIsBulkMenuOpen(false); }} className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-100 flex items-center gap-2">
                                        <Eye className="w-3.5 h-3.5 text-indigo-600" /> Hacer Visibles
                                    </button>

                                    {/* NEW: Make Invisible Button */}
                                    <button onClick={() => { bulkToggleViewerVisibility(selectedUserIds, false); setIsBulkMenuOpen(false); }} className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-100 flex items-center gap-2">
                                        <EyeOff className="w-3.5 h-3.5 text-slate-500" /> Hacer Invisibles
                                    </button>
                                    <div className="h-px bg-slate-200 my-1" />

                                    <button onClick={() => { handleOpenDeleteModal(selectedUserIds); setIsBulkMenuOpen(false); }} className="w-full text-left px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2">
                                        <Trash2 className="w-3.5 h-3.5" /> Eliminar Selección
                                    </button>
                                </div>
                            )}
                        </div>

                        {onAssignBatch && (
                            <div className="flex items-center gap-1">
                                <select onChange={(e) => { onAssignBatch(selectedUserIds, e.target.value); setSelectedUserIds([]); }} className="px-2 py-1 bg-slate-700 border border-slate-600 rounded text-[11px] text-white">
                                    <option value="">Asignar Lote...</option>
                                    {batches.filter(b => b.status === 'open').map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                                </select>
                            </div>
                        )}

                        <button onClick={() => setSelectedUserIds([])} className="px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:text-white">Cancelar</button>
                    </div>
                </div>
            )}

            {/* DESKTOP TABLE */}
            <UserTable
                users={paginatedUsers}
                allSelected={isAllCurrentPageSelected}
                selectedUserIds={selectedUserIds}
                onToggleSelectAll={handleToggleSelectAllPage}
                onToggleSelectUser={(id: string) => setSelectedUserIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])}
                onSort={(type: 'name' | 'id' | 'status' | 'date') => {
                    if (type === 'name') setSortBy(prev => prev === 'name-asc' ? 'name-desc' : 'name-asc');
                    if (type === 'id') setSortBy(prev => prev === 'id-asc' ? 'id-desc' : 'id-asc');
                    if (type === 'status') setSortBy('status');
                    if (type === 'date') setSortBy(prev => prev === 'date-desc' ? 'date-asc' : 'date-desc');
                }}
                sortBy={sortBy}
                onEditUser={setEditingUser}
                onDeleteUser={(id: string) => handleOpenDeleteModal([id])}
                onReviewUser={onSelectUserForReview}
                onToggleVisibility={(id: string) => toggleViewerVisibility(id)}
                onForceReloadUser={forceReloadUserPictures}
                batches={batches}
                onAssignBatch={onAssignBatch}
                onRemoveBatch={onRemoveBatch}
                onRevertToPending={handleRevertToPending}
            />

            {/* MOBILE CARDS */}
            <UserMobileCards
                users={paginatedUsers}
                selectedUserIds={selectedUserIds}
                onToggleSelectUser={(id: string) => setSelectedUserIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])}
                onEditUser={setEditingUser}
                onDeleteUser={(id: string) => handleOpenDeleteModal([id])}
                onReviewUser={onSelectUserForReview}
                onToggleVisibility={(id: string) => toggleViewerVisibility(id)}
                batches={batches}
                onAssignBatch={onAssignBatch}
                onRemoveBatch={onRemoveBatch}
                onRevertToPending={handleRevertToPending}
            />

            {/* DELETE CONFIRM MODAL */}
            <DeleteConfirmModal
                isOpen={deleteModalState.isOpen}
                targetIds={deleteModalState.targetIds}
                users={users}
                confirmText={deleteModalState.confirmText}
                isDeleting={deleteModalState.isDeleting}
                onClose={() => setDeleteModalState(prev => ({ ...prev, isOpen: false }))}
                onConfirmTextChange={(text: string) => setDeleteModalState(prev => ({ ...prev, confirmText: text }))}
                onExecute={async () => {
                    if (deleteModalState.confirmText.toUpperCase() !== 'ELIMINAR') return;
                    setDeleteModalState(prev => ({ ...prev, isDeleting: true }));
                    if (deleteModalState.targetIds.length === 1) deleteUser(deleteModalState.targetIds[0]);
                    else if (bulkDeleteUsers) await bulkDeleteUsers(deleteModalState.targetIds);
                    setSelectedUserIds([]);
                    setDeleteModalState({ isOpen: false, targetIds: [], confirmText: '', isDeleting: false });
                }}
            />
        </div>
    );
};