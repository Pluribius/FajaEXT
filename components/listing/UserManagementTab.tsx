'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
    Users,
    Search,
    X,
    CheckCircle2,
    Clock,
    XCircle,
    AlertCircle,
    Eye,
    EyeOff,
    Edit,
    Trash2,
    FileCheck,
    CheckSquare,
    Square,
    ArrowUp,
    ArrowUpDown,
    Mail,
    ChevronsLeft,
    ChevronLeft,
    ChevronRight,
    ChevronsRight,
    RotateCw,
    CreditCard,
} from 'lucide-react';
import { AppUser, PaymentBatch, UserRole, VerificationStatus, formatIdNumber } from '@/lib/types';
import { DocumentImage } from '@/lib/DocumentImage';

type SortOption =
    | 'name-asc'
    | 'name-desc'
    | 'date-desc'
    | 'date-asc'
    | 'id-asc'
    | 'id-desc'
    | 'status';

interface PersistedUserTabState {
    searchQuery: string;
    roleFilter: UserRole[];
    statusFilter: string;
    sortBy: SortOption;
    itemsPerPage: number;
    currentPage: number;
}

const STORAGE_KEY = 'user_management_tab_preferences_v1';

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
    { value: 'client', label: 'Clientes' },
    { value: 'viewer', label: 'Visores' },
    { value: 'admin', label: 'Administradores' },
];

const VALID_ROLES: UserRole[] = ['client', 'viewer', 'admin'];

const VALID_SORTS: SortOption[] = [
    'name-asc',
    'name-desc',
    'date-desc',
    'date-asc',
    'id-asc',
    'id-desc',
    'status',
];

function loadSavedTabPreferences(): Partial<PersistedUserTabState> | null {
    if (typeof window === 'undefined') return null;
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        return JSON.parse(raw) as Partial<PersistedUserTabState>;
    } catch {
        return null;
    }
}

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
    users,
    setEditingUser,
    deleteUser,
    bulkDeleteUsers,
    toggleViewerVisibility,
    bulkReviewUserStatus,
    bulkToggleViewerVisibility,
    forceReloadUserPictures,
    onSelectUserForReview,
    batches = [],
    onSelectionChange,
    onAssignBatch,
    onRemoveBatch,
}) => {
    const [hasHydrated, setHasHydrated] = useState(false);
    const isFirstFilterRender = useRef(true);

    const [searchQuery, setSearchQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState<UserRole[]>([]);
    const [statusFilter, setStatusFilter] = useState<string>('todos');
    const [batchFilter, setBatchFilter] = useState<string>('todos');
    const [onlyVisibleFilter, setOnlyVisibleFilter] = useState(false);
    const [sortBy, setSortBy] = useState<SortOption>('name-asc');

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState<number>(25);
    const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
    const [toolbarBatchId, setToolbarBatchId] = useState<string>('');
    const [openBatchMenuUserId, setOpenBatchMenuUserId] = useState<string | null>(null);

    useEffect(() => {
        if (onSelectionChange) {
            onSelectionChange(selectedUserIds);
        }
    }, [selectedUserIds, onSelectionChange]);

    // Hydrate saved filter/view preferences on mount
    useEffect(() => {
        const saved = loadSavedTabPreferences();
        if (saved) {
            if (typeof saved.searchQuery === 'string') setSearchQuery(saved.searchQuery);
            if (Array.isArray(saved.roleFilter)) {
                setRoleFilter(saved.roleFilter.filter((r): r is UserRole => VALID_ROLES.includes(r)));
            }
            if (typeof saved.statusFilter === 'string') setStatusFilter(saved.statusFilter);
            if (saved.sortBy && VALID_SORTS.includes(saved.sortBy)) setSortBy(saved.sortBy);
            if (typeof saved.itemsPerPage === 'number' && saved.itemsPerPage > 0) {
                setItemsPerPage(saved.itemsPerPage);
            }
            if (typeof saved.currentPage === 'number' && saved.currentPage >= 1) {
                setCurrentPage(saved.currentPage);
            }
        }
        setHasHydrated(true);
    }, []);

    // Persist filter/view preferences whenever they change after hydration
    useEffect(() => {
        if (!hasHydrated || typeof window === 'undefined') return;
        try {
            const payload: PersistedUserTabState = {
                searchQuery,
                roleFilter,
                statusFilter,
                sortBy,
                itemsPerPage,
                currentPage,
            };
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } catch {
            // Ignore storage quota or privacy-mode errors
        }
    }, [hasHydrated, searchQuery, roleFilter, statusFilter, sortBy, itemsPerPage, currentPage]);

    // Mass / Single Deletion Confirmation Modal State
    const [deleteModalState, setDeleteModalState] = useState<{
        isOpen: boolean;
        targetIds: string[];
        confirmText: string;
        isDeleting: boolean;
    }>({
        isOpen: false,
        targetIds: [],
        confirmText: '',
        isDeleting: false,
    });

    const totalUsers = users.length;
    const pendingReviews = users.filter((u) => u.status === 'pendiente').length;
    const approvedUsers = users.filter((u) => u.status === 'aprobado').length;
    const rejectedUsers = users.filter((u) => u.status === 'rechazado').length;

    const filteredUsers = useMemo(() => {
        const rawSearch = searchQuery.trim().toLowerCase();
        const cleanDigits = searchQuery.replace(/\D/g, '');

        const filtered = users.filter((u) => {
            const formattedId = formatIdNumber(u).toLowerCase();
            const matchesSearch =
                !rawSearch ||
                u.email.toLowerCase().includes(rawSearch) ||
                u.fullName.toLowerCase().includes(rawSearch) ||
                u.idNumber.toLowerCase().includes(rawSearch) ||
                formattedId.includes(rawSearch) ||
                u.phone.toLowerCase().includes(rawSearch) ||
                (cleanDigits.length > 0 && u.idNumber.replace(/\D/g, '').includes(cleanDigits)) ||
                (cleanDigits.length > 0 && u.phone.replace(/\D/g, '').includes(cleanDigits));

            const matchesRole = roleFilter.length === 0 || roleFilter.includes(u.role);
            const matchesStatus = statusFilter === 'todos' || u.status === statusFilter;
            const matchesBatch =
                batchFilter === 'todos' ||
                (batchFilter === 'unassigned' ? !u.batchId : u.batchId === batchFilter);
            const matchesVisible = !onlyVisibleFilter || u.visibleToViewers;

            return matchesSearch && matchesRole && matchesStatus && matchesBatch && matchesVisible;
        });

        return filtered.sort((a, b) => {
            switch (sortBy) {
                case 'name-asc':
                    return a.fullName.localeCompare(b.fullName, 'es', { sensitivity: 'base' });
                case 'name-desc':
                    return b.fullName.localeCompare(a.fullName, 'es', { sensitivity: 'base' });
                case 'date-desc':
                    return (b.createdAt || '').localeCompare(a.createdAt || '');
                case 'date-asc':
                    return (a.createdAt || '').localeCompare(b.createdAt || '');
                case 'id-asc': {
                    const numA = parseInt(a.idNumber.replace(/\D/g, ''), 10) || 0;
                    const numB = parseInt(b.idNumber.replace(/\D/g, ''), 10) || 0;
                    return numA - numB;
                }
                case 'id-desc': {
                    const numA = parseInt(a.idNumber.replace(/\D/g, ''), 10) || 0;
                    const numB = parseInt(b.idNumber.replace(/\D/g, ''), 10) || 0;
                    return numB - numA;
                }
                case 'status':
                    return a.status.localeCompare(b.status);
                default:
                    return 0;
            }
        });
    }, [users, searchQuery, roleFilter, statusFilter, sortBy]);

    // Reset page to 1 when filters/sort/page-size change after initial hydration
    useEffect(() => {
        if (!hasHydrated) return;
        if (isFirstFilterRender.current) {
            isFirstFilterRender.current = false;
            return;
        }
        setCurrentPage(1);
    }, [hasHydrated, searchQuery, roleFilter, statusFilter, sortBy, itemsPerPage]);

    const totalPages = Math.max(1, Math.ceil(filteredUsers.length / itemsPerPage));
    const effectivePage = Math.min(currentPage, totalPages);
    const startIndex = (effectivePage - 1) * itemsPerPage;
    const endIndex = Math.min(filteredUsers.length, startIndex + itemsPerPage);
    const paginatedUsers = useMemo(() => {
        if (itemsPerPage >= 9999) return filteredUsers;
        return filteredUsers.slice(startIndex, endIndex);
    }, [filteredUsers, startIndex, endIndex, itemsPerPage]);

    const isAllCurrentPageSelected =
        paginatedUsers.length > 0 && paginatedUsers.every((u) => selectedUserIds.includes(u.id));

    const handleToggleRole = (role: UserRole) => {
        setRoleFilter((prev) =>
            prev.includes(role) ? prev.filter((item) => item !== role) : [...prev, role]
        );
    };

    const handleToggleSelectAllPage = () => {
        if (isAllCurrentPageSelected) {
            const pageIds = new Set(paginatedUsers.map((u) => u.id));
            setSelectedUserIds((prev) => prev.filter((id) => !pageIds.has(id)));
        } else {
            const newIds = new Set(selectedUserIds);
            paginatedUsers.forEach((u) => newIds.add(u.id));
            setSelectedUserIds(Array.from(newIds));
        }
    };

    const handleSelectAllFiltered = () => setSelectedUserIds(filteredUsers.map((u) => u.id));
    const handleClearSelection = () => setSelectedUserIds([]);
    const handleToggleUserSelection = (userId: string) => {
        setSelectedUserIds((prev) =>
            prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
        );
    };

    const handleBulkStatusChange = async (status: VerificationStatus) => {
        if (selectedUserIds.length === 0) return;
        await bulkReviewUserStatus(selectedUserIds, status, `Actualización masiva a "${status}"`);
        handleClearSelection();
    };

    const handleBulkViewerVisibility = (visible: boolean) => {
        if (selectedUserIds.length === 0) return;
        bulkToggleViewerVisibility(selectedUserIds, visible);
        handleClearSelection();
    };

    const handleOpenDeleteModal = (targetIds: string[]) => {
        setDeleteModalState({
            isOpen: true,
            targetIds,
            confirmText: '',
            isDeleting: false,
        });
    };

    const handleExecuteDelete = async () => {
        if (deleteModalState.confirmText.trim().toUpperCase() !== 'ELIMINAR') {
            return;
        }

        setDeleteModalState((prev) => ({ ...prev, isDeleting: true }));

        try {
            if (deleteModalState.targetIds.length === 1) {
                deleteUser(deleteModalState.targetIds[0]);
            } else if (bulkDeleteUsers) {
                await bulkDeleteUsers(deleteModalState.targetIds);
            } else {
                for (const id of deleteModalState.targetIds) {
                    deleteUser(id);
                }
            }

            setSelectedUserIds((prev) => prev.filter((id) => !deleteModalState.targetIds.includes(id)));
            setDeleteModalState({
                isOpen: false,
                targetIds: [],
                confirmText: '',
                isDeleting: false,
            });
        } catch (err) {
            console.error('Error deleting users:', err);
            setDeleteModalState((prev) => ({ ...prev, isDeleting: false }));
        }
    };

    const toggleSort = (type: 'name' | 'id' | 'status' | 'date') => {
        if (type === 'name') setSortBy((prev) => (prev === 'name-asc' ? 'name-desc' : 'name-asc'));
        else if (type === 'id') setSortBy((prev) => (prev === 'id-asc' ? 'id-desc' : 'id-asc'));
        else if (type === 'status') setSortBy('status');
        else if (type === 'date') setSortBy((prev) => (prev === 'date-desc' ? 'date-asc' : 'date-desc'));
    };

    const renderStatusBadge = (status: VerificationStatus) => {
        if (status === 'aprobado') {
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>aprobado</span>
                </span>
            );
        }
        if (status === 'pendiente') {
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <span>pendiente</span>
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
                <XCircle className="w-3.5 h-3.5 text-red-600" />
                <span>rechazado</span>
            </span>
        );
    };

    return (
        <div className="bg-white rounded-xl border border-slate-900 shadow-sm overflow-hidden text-slate-900">
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/60 space-y-3">
                {/* Row 1: Prominent Search Bar (min-w-340px on desktop) + Role Pills */}
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                    <div className="relative w-full lg:min-w-[340px] lg:flex-1">
                        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Buscar por nombre, teléfono, cédula o correo..."
                            className="w-full min-h-[42px] pl-10 pr-9 py-2 bg-white border border-slate-300 rounded-lg text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 shadow-xs"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider hidden sm:inline">Rol:</span>
                        <div className="flex flex-wrap items-center gap-1 bg-white border border-slate-300 rounded-lg p-1 shadow-xs">
                            {ROLE_OPTIONS.map((role) => {
                                const active =
                                    roleFilter.includes(role.value) ||
                                    (role.value === 'client' && roleFilter.length === 0);
                                return (
                                    <button
                                        key={role.value}
                                        type="button"
                                        onClick={() => handleToggleRole(role.value)}
                                        className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${active
                                            ? 'bg-indigo-600 text-white shadow-2xs'
                                            : 'text-slate-700 hover:bg-slate-100'
                                            }`}
                                    >
                                        {role.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Row 2: Uniform Filter Dropdowns & Batch Controls */}
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
                        <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider hidden sm:inline">Estado:</span>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="px-3 py-2 bg-white border border-slate-900 rounded-lg text-xs font-semibold text-slate-800 shadow-sm"
                            >
                                <option value="todos">Todos los Estados ({totalUsers})</option>
                                <option value="pendiente">Pendientes ({pendingReviews})</option>
                                <option value="aprobado">Aprobados ({approvedUsers})</option>
                                <option value="rechazado">Rechazados ({rejectedUsers})</option>
                            </select>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider hidden sm:inline">Ordenar:</span>
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value as SortOption)}
                                className="px-3 py-2 bg-white border border-slate-900 rounded-lg text-xs font-semibold text-slate-800 shadow-sm"
                            >
                                <option value="name-asc">Alfabético: A → Z (Nombre)</option>
                                <option value="name-desc">Alfabético: Z → A (Nombre)</option>
                                <option value="date-desc">Más recientes primero</option>
                                <option value="date-asc">Más antiguos primero</option>
                                <option value="id-asc">Cédula: Menor a Mayor</option>
                                <option value="id-desc">Cédula: Mayor a Menor</option>
                                <option value="status">Por Estado de Verificación</option>
                            </select>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider hidden sm:inline">Lote:</span>
                            <select
                                value={batchFilter}
                                onChange={(e) => setBatchFilter(e.target.value)}
                                className="min-h-[40px] md:min-h-[34px] px-3 py-1.5 bg-white border border-slate-900 rounded-lg text-xs font-semibold text-slate-800 shadow-sm"
                            >
                                <option value="todos">Todos los Lotes</option>
                                <option value="unassigned">Sin Lote</option>
                                {batches.map((b) => (
                                    <option key={b.id} value={b.id}>
                                        {b.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <button
                            type="button"
                            onClick={() => setOnlyVisibleFilter((prev) => !prev)}
                            className={`min-h-[40px] md:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                                onlyVisibleFilter
                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                            }`}
                        >
                            <Eye className="w-3.5 h-3.5" />
                            <span>En Lista (Visible)</span>
                        </button>

                        <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider hidden sm:inline">Por Pág:</span>
                            <select
                                value={itemsPerPage}
                                onChange={(e) => setItemsPerPage(Number(e.target.value))}
                                className="px-3 py-2 bg-white border border-slate-900 rounded-lg text-xs font-semibold text-slate-800 shadow-sm"
                            >
                                <option value={10}>10</option>
                                <option value={25}>25</option>
                                <option value={50}>50</option>
                                <option value={100}>100</option>
                                <option value={9999}>Todos ({totalUsers})</option>
                            </select>
                        </div>

                        {/* Batch Assignment & Removal Controls in Table Toolbar */}
                        {(onAssignBatch || onRemoveBatch) && (
                            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto pt-1 sm:pt-0">
                                <select
                                    value={toolbarBatchId}
                                    onChange={(e) => setToolbarBatchId(e.target.value)}
                                    className="min-h-[40px] md:min-h-[34px] px-3 py-1.5 bg-white border border-slate-900 rounded-lg text-xs font-semibold text-slate-800 shadow-sm"
                                >
                                    <option value="">Seleccionar lote...</option>
                                    {batches.filter((b) => b.status === 'open').map((b) => (
                                        <option key={b.id} value={b.id}>
                                            {b.name}
                                        </option>
                                    ))}
                                </select>
                                {onAssignBatch && (
                                    <button
                                        type="button"
                                        disabled={!toolbarBatchId || selectedUserIds.length === 0}
                                        onClick={() => onAssignBatch(selectedUserIds, toolbarBatchId)}
                                        className="min-h-[40px] md:min-h-[34px] px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer tabular-nums"
                                    >
                                        <CreditCard className="w-3.5 h-3.5" />
                                        <span>Asignar Lote ({selectedUserIds.length})</span>
                                    </button>
                                )}
                                {onRemoveBatch && (
                                    <button
                                        type="button"
                                        disabled={selectedUserIds.length === 0}
                                        onClick={() => onRemoveBatch(selectedUserIds)}
                                        className="min-h-[40px] md:min-h-[34px] px-3 py-1.5 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                        <span>Quitar Lote</span>
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 pt-1 gap-2">
                    <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-700">
                            Mostrando <strong className="text-slate-800">{filteredUsers.length === 0 ? 0 : startIndex + 1} - {endIndex}</strong> de {filteredUsers.length} usuarios
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleToggleSelectAllPage}
                            className="text-xs font-bold text-[#0e1b29] hover:text-[#d9251d] flex items-center gap-1 transition-colors cursor-pointer"
                        >
                            {isAllCurrentPageSelected ? (
                                <CheckSquare className="w-4 h-4 text-[#d9251d]" />
                            ) : (
                                <Square className="w-4 h-4 text-slate-400" />
                            )}
                            <span>{isAllCurrentPageSelected ? 'Deseleccionar Página' : 'Seleccionar Página'}</span>
                        </button>
                        {filteredUsers.length > paginatedUsers.length && (
                            <button
                                type="button"
                                onClick={handleSelectAllFiltered}
                                className="text-xs font-bold text-indigo-700 hover:underline ml-2 cursor-pointer"
                            >
                                Seleccionar los {filteredUsers.length} coincidentes
                            </button>
                        )}
                    </div>
                </div>

                {selectedUserIds.length > 0 && (
                    <div className="bg-[#0e1b29] text-white p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-lg border border-slate-700">
                        <div className="flex items-center gap-3">
                            <span className="w-6 h-6 rounded-full bg-[#d9251d] text-white flex items-center justify-center font-bold text-xs">
                                {selectedUserIds.length}
                            </span>
                            <span className="text-xs font-bold tracking-wide">
                                {selectedUserIds.length === 1 ? '1 seleccionado' : `${selectedUserIds.length} seleccionados`}
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {forceReloadUserPictures && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        forceReloadUserPictures(selectedUserIds);
                                    }}
                                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5 transition-colors cursor-pointer"
                                    title="Forzar actualización y descarga limpia de fotos para los usuarios seleccionados"
                                >
                                    <RotateCw className="w-3.5 h-3.5" />
                                    <span>Recargar Fotos ({selectedUserIds.length})</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => handleBulkStatusChange('aprobado')}
                                className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg shadow cursor-pointer"
                            >
                                Aprobar Cédulas
                            </button>
                            <button
                                type="button"
                                onClick={() => handleBulkStatusChange('rechazado')}
                                className="px-3 py-1.5 bg-red-600 text-white text-xs font-bold rounded-lg shadow cursor-pointer"
                            >
                                Rechazar
                            </button>
                            <button
                                type="button"
                                onClick={() => handleBulkViewerVisibility(true)}
                                className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg shadow cursor-pointer"
                            >
                                Hacer Visibles
                            </button>
                            <button
                                type="button"
                                onClick={() => handleOpenDeleteModal(selectedUserIds)}
                                className="px-3 py-1.5 bg-red-700 hover:bg-red-800 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5 transition-colors cursor-pointer"
                                title="Eliminar masivamente los usuarios seleccionados"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Eliminar ({selectedUserIds.length})</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleClearSelection}
                                className="px-2.5 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
                            >
                                Cancelar
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                    <thead>
                        <tr className="bg-slate-900 text-slate-100 font-bold uppercase tracking-wider border-b border-slate-200">
                            <th className="py-3.5 px-4 w-10 text-center">
                                <button
                                    type="button"
                                    onClick={handleToggleSelectAllPage}
                                    className="p-1 text-slate-300 hover:text-white cursor-pointer"
                                >
                                    {isAllCurrentPageSelected ? (
                                        <CheckSquare className="w-4 h-4 text-[#d9251d]" />
                                    ) : (
                                        <Square className="w-4 h-4 text-slate-400" />
                                    )}
                                </button>
                            </th>
                            <th onClick={() => toggleSort('name')} className="py-3.5 px-4 cursor-pointer">
                                <div className="flex items-center gap-1.5">
                                    <span>Usuario / Nombre Oficial</span>
                                    {sortBy === 'name-asc' ? (
                                        <ArrowUp className="w-3.5 h-3.5 text-[#d9251d]" />
                                    ) : (
                                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                                    )}
                                </div>
                            </th>
                            <th onClick={() => toggleSort('id')} className="py-3.5 px-4 cursor-pointer">
                                <div className="flex items-center gap-1.5">
                                    <span>Cédula Oficial</span>
                                    {sortBy === 'id-asc' ? (
                                        <ArrowUp className="w-3.5 h-3.5 text-[#d9251d]" />
                                    ) : (
                                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                                    )}
                                </div>
                            </th>
                            <th className="py-3.5 px-4">Teléfono</th>
                            <th className="py-3.5 px-4">Rol</th>
                            <th onClick={() => toggleSort('status')} className="py-3.5 px-4 cursor-pointer">
                                Estado Cédula
                            </th>
                            <th className="py-3.5 px-4 text-center">Visible para Visores</th>
                            <th className="py-3.5 px-4 text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-400">
                        {paginatedUsers.length === 0 ? (
                            <tr>
                                <td colSpan={8} className="py-12 text-center text-slate-400">
                                    <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                                    <div className="text-sm font-bold text-slate-700">No se encontraron usuarios coincidentes</div>
                                </td>
                            </tr>
                        ) : (
                            paginatedUsers.map((user) => {
                                const isSelected = selectedUserIds.includes(user.id);
                                return (
                                    <tr
                                        key={user.id}
                                        className={`transition-colors ${isSelected ? 'bg-amber-50/70' : 'hover:bg-slate-50'
                                            }`}
                                    >
                                        <td className="py-3.5 px-4 text-center">
                                            <button
                                                type="button"
                                                onClick={() => handleToggleUserSelection(user.id)}
                                                className="p-1 text-slate-500 hover:text-[#d9251d] cursor-pointer"
                                            >
                                                {isSelected ? (
                                                    <CheckSquare className="w-4 h-4 text-[#d9251d]" />
                                                ) : (
                                                    <Square className="w-4 h-4 text-slate-400" />
                                                )}
                                            </button>
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <div className="flex items-center gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => onSelectUserForReview(user)}
                                                    className="w-14 h-10 rounded-lg overflow-hidden border-2 border-slate-900 hover:border-indigo-500 shadow-xs hover:shadow-md transition-all bg-slate-100 shrink-0 relative group cursor-pointer"
                                                    title="Revisar cédula"
                                                >
                                                    <DocumentImage
                                                        src={user.idPhotoUrl}
                                                        alt={user.fullName}
                                                        objectFit="cover"
                                                        showLoadingSpinner={false}
                                                    />
                                                </button>
                                                <div>
                                                    <div className="font-bold text-slate-900 text-sm">{user.fullName}</div>
                                                    <div className="text-[11px] text-slate-600 flex items-center gap-1">
                                                        <Mail className="w-3 h-3 text-slate-400" />
                                                        <span>{user.email}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                                            {formatIdNumber(user)}
                                        </td>
                                        <td className="py-3.5 px-4 text-slate-600 font-mono text-nowrap">
                                            {user.phone || 'No registrado'}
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
                                                type="button"
                                                onClick={() => toggleViewerVisibility(user.id)}
                                                className={`px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${user.visibleToViewers
                                                    ? 'bg-indigo-600 text-white'
                                                    : 'bg-slate-200 text-slate-700'
                                                    }`}
                                            >
                                                {user.visibleToViewers ? (
                                                    <Eye className="w-3.5 h-3.5" />
                                                ) : (
                                                    <EyeOff className="w-3.5 h-3.5" />
                                                )}
                                                <span>{user.visibleToViewers ? 'En Lista' : 'Oculto'}</span>
                                            </button>
                                        </td>
                                        <td className="py-3.5 px-4 text-right relative">
                                            <div className="flex items-center justify-end gap-1.5">
                                                {(onAssignBatch || onRemoveBatch) && (
                                                    <div className="relative">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setOpenBatchMenuUserId((prev) => (prev === user.id ? null : user.id))
                                                            }
                                                            className="p-1.5 rounded hover:bg-indigo-100 text-indigo-700 cursor-pointer"
                                                            title="Asignar o quitar lote de pago"
                                                        >
                                                            <CreditCard className="w-4 h-4" />
                                                        </button>
                                                        {openBatchMenuUserId === user.id && (
                                                            <div className="absolute right-0 mt-1 w-52 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-2 text-left space-y-1">
                                                                <div className="text-[10px] font-bold uppercase text-slate-400 px-2 py-1">
                                                                    Lote: {batches.find((b) => b.id === user.batchId)?.name || 'Sin lote'}
                                                                </div>
                                                                {onAssignBatch &&
                                                                    batches
                                                                        .filter((b) => b.status === 'open')
                                                                        .map((b) => (
                                                                            <button
                                                                                key={b.id}
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    onAssignBatch([user.id], b.id);
                                                                                    setOpenBatchMenuUserId(null);
                                                                                }}
                                                                                className="w-full text-left px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                                                                            >
                                                                                Asignar a {b.name}
                                                                            </button>
                                                                        ))}
                                                                {onRemoveBatch && user.batchId && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            onRemoveBatch([user.id]);
                                                                            setOpenBatchMenuUserId(null);
                                                                        }}
                                                                        className="w-full text-left px-2 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                                                                    >
                                                                        Quitar lote actual
                                                                    </button>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                                {forceReloadUserPictures && (
                                                    <button
                                                        type="button"
                                                        onClick={() => forceReloadUserPictures([user.id])}
                                                        className="p-1.5 rounded hover:bg-amber-100 text-amber-700 hover:text-amber-900 cursor-pointer"
                                                        title="Recargar Foto de Cédula"
                                                    >
                                                        <RotateCw className="w-4 h-4" />
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => onSelectUserForReview(user)}
                                                    className="p-1.5 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                                                    title="Revisar Cédula"
                                                >
                                                    <FileCheck className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingUser(user)}
                                                    className="p-1.5 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                                                    title="Editar"
                                                >
                                                    <Edit className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenDeleteModal([user.id])}
                                                    className="p-1.5 rounded hover:bg-red-50 text-slate-500 hover:text-red-600 cursor-pointer"
                                                    title="Eliminar Usuario"
                                                >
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

            {/* Mobile Stacked User Cards (< 768px) */}
            <div className="md:hidden divide-y divide-slate-200">
                {paginatedUsers.length === 0 ? (
                    <div className="py-10 px-4 text-center text-xs text-slate-500">
                        No se encontraron usuarios coincidentes
                    </div>
                ) : (
                    paginatedUsers.map((user) => {
                        const isSelected = selectedUserIds.includes(user.id);
                        const batchName = batches.find((b) => b.id === user.batchId)?.name || 'Sin lote';
                        return (
                            <div key={user.id} className={`p-3.5 space-y-3 ${isSelected ? 'bg-amber-50/70' : 'bg-white'}`}>
                                <div className="flex items-start gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => handleToggleUserSelection(user.id)}
                                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-500"
                                    >
                                        {isSelected ? (
                                            <CheckSquare className="w-5 h-5 text-[#d9251d]" />
                                        ) : (
                                            <Square className="w-5 h-5 text-slate-400" />
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onSelectUserForReview(user)}
                                        className="w-14 h-10 rounded-lg overflow-hidden border border-slate-300 bg-slate-100 shrink-0"
                                    >
                                        <DocumentImage src={user.idPhotoUrl} alt={user.fullName} objectFit="cover" showLoadingSpinner={false} />
                                    </button>
                                    <div className="min-w-0 flex-1">
                                        <div className="font-bold text-slate-900 text-sm truncate">{user.fullName}</div>
                                        <div className="text-xs text-slate-500 break-all">{user.email}</div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                                    <div>
                                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Cédula Oficial</span>
                                        <span className="font-mono font-bold text-slate-800 tabular-nums">{formatIdNumber(user)}</span>
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Teléfono</span>
                                        <span className="font-mono text-slate-700 tabular-nums">{user.phone || 'No registrado'}</span>
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Rol</span>
                                        <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-indigo-50 text-indigo-800 border border-indigo-200 inline-block">
                                            {user.role}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Estado Cédula</span>
                                        {renderStatusBadge(user.status)}
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Visible para Visores</span>
                                        <button
                                            type="button"
                                            onClick={() => toggleViewerVisibility(user.id)}
                                            className={`min-h-[36px] px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                                                user.visibleToViewers ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
                                            }`}
                                        >
                                            {user.visibleToViewers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                                            <span>{user.visibleToViewers ? 'En Lista' : 'Oculto'}</span>
                                        </button>
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Lote</span>
                                        <span className="text-xs font-semibold text-slate-700">{batchName}</span>
                                    </div>
                                </div>

                                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
                                    {(onAssignBatch || onRemoveBatch) && (
                                        <button
                                            type="button"
                                            onClick={() => setOpenBatchMenuUserId((prev) => (prev === user.id ? null : user.id))}
                                            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold inline-flex items-center gap-1.5"
                                        >
                                            <CreditCard className="w-4 h-4" />
                                            <span>Lote</span>
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => onSelectUserForReview(user)}
                                        className="min-w-[40px] min-h-[40px] p-2 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center"
                                        title="Revisar Cédula"
                                    >
                                        <FileCheck className="w-4 h-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setEditingUser(user)}
                                        className="min-w-[40px] min-h-[40px] p-2 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center"
                                        title="Editar"
                                    >
                                        <Edit className="w-4 h-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleOpenDeleteModal([user.id])}
                                        className="min-w-[40px] min-h-[40px] p-2 rounded-lg bg-red-50 text-red-600 flex items-center justify-center"
                                        title="Eliminar Usuario"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {itemsPerPage < 9999 && totalPages > 1 && (
                <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-xs text-slate-600">
                        Página <strong className="text-slate-900">{effectivePage}</strong> de{' '}
                        <strong className="text-slate-900">{totalPages}</strong>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => setCurrentPage(1)}
                            disabled={effectivePage <= 1}
                            className="p-2 border border-slate-900 rounded bg-white disabled:opacity-40 cursor-pointer"
                        >
                            <ChevronsLeft className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={effectivePage <= 1}
                            className="p-2 border border-slate-900 rounded bg-white disabled:opacity-40 cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            disabled={effectivePage >= totalPages}
                            className="p-2 border border-slate-900 rounded bg-white disabled:opacity-40 cursor-pointer"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setCurrentPage(totalPages)}
                            disabled={effectivePage >= totalPages}
                            className="p-2 border border-slate-900 rounded bg-white disabled:opacity-40 cursor-pointer"
                        >
                            <ChevronsRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Modal de Confirmación Estricta para Eliminación Masiva o Individual */}
            {deleteModalState.isOpen && (
                <div className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl max-w-md w-full border border-red-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                        <div className="bg-red-700 text-white p-5 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <AlertCircle className="w-5 h-5 text-white" />
                                <h3 className="text-base font-bold">
                                    {deleteModalState.targetIds.length > 1
                                        ? `¿Eliminar ${deleteModalState.targetIds.length} Usuarios?`
                                        : '¿Eliminar Usuario Definitivamente?'}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    setDeleteModalState({ isOpen: false, targetIds: [], confirmText: '', isDeleting: false })
                                }
                                className="text-red-200 hover:text-white p-1 rounded-lg"
                                disabled={deleteModalState.isDeleting}
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4 text-xs text-slate-700">
                            <div className="p-3 bg-red-50 border border-red-200 rounded-xl space-y-1.5 text-red-900">
                                <p className="font-bold text-sm text-red-700">⚠️ Esta acción es irreversible.</p>
                                <p>
                                    Se eliminarán de forma permanente los perfiles seleccionados, sus datos de contacto, documentos adjuntos, estatus de verificación y registros vinculados en la base de datos de Supabase.
                                </p>
                            </div>

                            <div>
                                <span className="font-bold uppercase text-[11px] text-slate-500 block mb-1">
                                    Usuarios que se eliminarán ({deleteModalState.targetIds.length}):
                                </span>
                                <div className="max-h-32 overflow-y-auto bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1">
                                    {users
                                        .filter((u) => deleteModalState.targetIds.includes(u.id))
                                        .map((u) => (
                                            <div key={u.id} className="flex items-center justify-between text-[11px]">
                                                <span className="font-bold text-slate-800">{u.fullName}</span>
                                                <span className="font-mono text-slate-500">{formatIdNumber(u)}</span>
                                            </div>
                                        ))}
                                </div>
                            </div>

                            <div className="space-y-1.5 pt-2">
                                <label className="block font-bold text-slate-800">
                                    Para confirmar la eliminación, escribe la palabra{' '}
                                    <span className="text-red-600 font-mono font-black">ELIMINAR</span> a continuación:
                                </label>
                                <input
                                    type="text"
                                    autoFocus
                                    value={deleteModalState.confirmText}
                                    onChange={(e) =>
                                        setDeleteModalState((prev) => ({ ...prev, confirmText: e.target.value }))
                                    }
                                    placeholder="Escribe ELIMINAR para habilitar el botón"
                                    disabled={deleteModalState.isDeleting}
                                    className="w-full p-2.5 bg-slate-50 border-2 border-slate-300 focus:border-red-600 rounded-lg text-slate-900 font-mono font-bold tracking-wider text-sm focus:outline-none"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    disabled={deleteModalState.isDeleting}
                                    onClick={() =>
                                        setDeleteModalState({ isOpen: false, targetIds: [], confirmText: '', isDeleting: false })
                                    }
                                    className="px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-lg font-bold text-slate-700 transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    disabled={
                                        deleteModalState.confirmText.trim().toUpperCase() !== 'ELIMINAR' ||
                                        deleteModalState.isDeleting
                                    }
                                    onClick={handleExecuteDelete}
                                    className="px-5 py-2 bg-red-600 hover:bg-red-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold rounded-lg shadow transition-all flex items-center gap-2"
                                >
                                    {deleteModalState.isDeleting ? (
                                        <>
                                            <RotateCw className="w-4 h-4 animate-spin" />
                                            <span>Eliminando...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Trash2 className="w-4 h-4" />
                                            <span>Confirmar y Eliminar Definitivamente</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
