'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Users, FileCheck, CreditCard, ChevronRight, CheckSquare } from 'lucide-react';
import { useApp } from '@/components/auth/AppContext';
import { AppUser, PaymentBatch } from '@/lib/types'; // Make sure AppUser is imported
import { UserManagementTab } from '@/components/listing/UserManagementTab';
import { DocumentReviewTab } from '@/components/listing/DocumentReviewTab';
import { TransfersTab } from '@/components/listing/TransfersTab';
import { EditUserModal } from '@/components/listing/EditUserModal';
import { ReviewDocModal } from '@/components/listing/ReviewDocModal';

export default function ListingPage() {
  const {
    currentUser, isSupabaseLoading, users, refreshSupabaseUsers, updateUser,
    deleteUser, bulkDeleteUsers, toggleViewerVisibility, reviewUserStatus,
    bulkReviewUserStatus, bulkToggleViewerVisibility, forceReloadUserPictures,
  } = useApp();

  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'registro' | 'validacion' | 'pago'>('registro');
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [reviewingUserId, setReviewingUserId] = useState<string | null>(null);
  const [batches, setBatches] = useState<PaymentBatch[]>([]);
  const reviewingUser = users.find((u) => u.id === reviewingUserId) || null;

  useEffect(() => {
    fetch('/api/admin/payment-batches', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => { if (json && Array.isArray(json.batches)) setBatches(json.batches); })
      .catch(() => { });
  }, []);

  useEffect(() => {
    if (!isSupabaseLoading) {
      if (!currentUser) router.replace('/home');
      else if (currentUser.role === 'viewer') router.replace('/export');
      else if (currentUser.role === 'client') router.replace('/user');
    }
  }, [currentUser, isSupabaseLoading, router]);

  useEffect(() => {
    if (currentUser?.role === 'admin') refreshSupabaseUsers();
  }, [currentUser, refreshSupabaseUsers]);

  if (!currentUser || currentUser.role !== 'admin') return null;

  // Workflow Counts (Explicitly typing 'u' to fix the implicit 'any' error)
  const pendingReviews = users.filter((u: AppUser) => u.status === 'pendiente').length;
  const readyForPayment = users.filter((u: AppUser) => u.status === 'aprobado' && u.payment_state !== 'approved').length;

  return (
    <div className="min-h-screen bg-[#0e1b29] text-white font-sans pb-20">

      {/* HERO SECTION */}
      <div className="relative w-full h-[280px] overflow-hidden">
        <img src="/images/HAMACA.jpg" alt="Hero" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0e1b29] via-[#0e1b29]/70 to-black/30"></div>

        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 pt-16">
          <div className="text-xs font-bold text-white/60 uppercase tracking-widest mb-2 flex items-center gap-2">
            Admin Panel <ChevronRight className="w-3 h-3" /> Flujo de Expedientes
          </div>
          <h1 className="text-4xl font-black tracking-tight text-white mb-2 drop-shadow-md">
            Gestión de Censos.
          </h1>
          <p className="text-xl text-white/80 font-medium tracking-tight drop-shadow-sm">
            Sigue el proceso de validación, pago y exportación paso a paso.
          </p>
        </div>
        <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-[#0e1b29] to-transparent z-10 pointer-events-none"></div>
      </div>

      <main className="relative z-20 max-w-[1440px] mx-auto px-4 sm:px-6 -mt-8">

        {/* WORKFLOW TABS */}
        <div className="bg-white rounded-2xl p-2 shadow-lg border border-white/10 mb-6 flex flex-col md:flex-row gap-2">
          <button
            onClick={() => setActiveTab('registro')}
            className={`flex-1 min-h-[48px] px-4 py-2 text-xs font-bold uppercase rounded-xl transition-all flex items-center justify-center gap-2 ${activeTab === 'registro' ? 'bg-[#0e1b29] text-white shadow-md' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
              }`}
          >
            <Users className="w-4 h-4" />
            <span>1. Registro General</span>
          </button>

          <button
            onClick={() => setActiveTab('validacion')}
            className={`flex-1 min-h-[48px] px-4 py-2 text-xs font-bold uppercase rounded-xl transition-all flex items-center justify-center gap-2 ${activeTab === 'validacion' ? 'bg-[#0e1b29] text-white shadow-md' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
              }`}
          >
            <FileCheck className="w-4 h-4" />
            <span>2. Validar Documentos ({pendingReviews})</span>
          </button>

          <button
            onClick={() => setActiveTab('pago')}
            className={`flex-1 min-h-[48px] px-4 py-2 text-xs font-bold uppercase rounded-xl transition-all flex items-center justify-center gap-2 ${activeTab === 'pago' ? 'bg-[#0e1b29] text-white shadow-md' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
              }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>3. Cancelación de Pago ({readyForPayment})</span>
          </button>

          <button
            onClick={() => router.push('/export')}
            className="flex-1 min-h-[48px] px-4 py-2 text-xs font-bold uppercase rounded-xl transition-all flex items-center justify-center gap-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
          >
            <CheckSquare className="w-4 h-4" />
            <span>4. Exportar / Cierre</span>
          </button>
        </div>

        {/* TAB CONTENT */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-lg border border-white/10 text-[#0e1b29]">

          {/* Step 1: Registro */}
          {activeTab === 'registro' && (
            <UserManagementTab
              users={users}
              setEditingUser={setEditingUser}
              deleteUser={deleteUser}
              bulkDeleteUsers={bulkDeleteUsers}
              toggleViewerVisibility={toggleViewerVisibility}
              reviewUserStatus={reviewUserStatus}
              bulkReviewUserStatus={bulkReviewUserStatus}
              bulkToggleViewerVisibility={bulkToggleViewerVisibility}
              forceReloadUserPictures={forceReloadUserPictures}
              onSelectUserForReview={(u) => setReviewingUserId(u.id)}
              batches={batches}
              onAssignBatch={async (ids, batchId) => {
                await Promise.all(ids.map(id => updateUser(id, { batchId })));
              }}
              onRemoveBatch={async (ids) => {
                await Promise.all(ids.map(id => updateUser(id, { batchId: undefined })));
              }}
            />
          )}

          {/* Step 2: Validación */}
          {activeTab === 'validacion' && (
            <DocumentReviewTab
              users={users}
              reviewUserStatus={reviewUserStatus}
              bulkReviewUserStatus={bulkReviewUserStatus}
              forceReloadUserPictures={forceReloadUserPictures}
              onUpdatePicture={async (userId: string, newPhotoUrl: string, docType?: 'id' | 'work_proof') => {
                await updateUser(
                  userId,
                  docType === 'work_proof' ? { workProofUrl: newPhotoUrl } : { idPhotoUrl: newPhotoUrl }
                );
                await refreshSupabaseUsers();
              }}
            />
          )}

          {/* Step 3: Pago */}
          {activeTab === 'pago' && (
            <TransfersTab users={users} adminId={currentUser.id} batches={batches} />
          )}
        </div>
      </main>

      {/* Modals */}
      {editingUser && (
        <EditUserModal
          editingUser={editingUser}
          setEditingUser={setEditingUser}
          onSave={(e) => {
            e.preventDefault();
            if (editingUser) {
              updateUser(editingUser.id, editingUser);
              setEditingUser(null);
            }
          }}
        />
      )}

      <ReviewDocModal
        reviewingUser={reviewingUser}
        onClose={() => setReviewingUserId(null)}
        onReviewDecision={reviewUserStatus}
        onForceReload={(userId) => forceReloadUserPictures([userId])}
        onUpdatePicture={async (userId, newPhotoUrl, docType) => {
          await updateUser(
            userId,
            docType === 'work_proof' ? { workProofUrl: newPhotoUrl } : { idPhotoUrl: newPhotoUrl }
          );
          await refreshSupabaseUsers();
        }}
      />
    </div>
  );
}