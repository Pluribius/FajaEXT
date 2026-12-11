'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/auth/AppContext';
import { PaymentBatchesPanel } from '@/components/admin/PaymentBatchesPanel';
import { AdminActivityGraph } from '@/components/admin/AdminActivityGraph';
import { IncomeGraph } from '@/components/admin/IncomeGraph';
import { WorkProofGraph } from '@/components/admin/WorkProofGraph';
import { SummaryPieCard } from '@/components/admin/SummaryPieCard';
import { ChevronRight } from 'lucide-react';

export default function AdminDashboardPage() {
  const { currentUser, isSupabaseLoading, users, tickets, refreshSupabaseUsers, updateUser } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!isSupabaseLoading) {
      if (!currentUser) {
        router.replace('/home');
      } else if (currentUser.role === 'viewer') {
        router.replace('/export');
      } else if (currentUser.role === 'client') {
        router.replace('/user');
      }
    }
  }, [currentUser, isSupabaseLoading, router]);

  useEffect(() => {
    if (currentUser?.role === 'admin') {
      refreshSupabaseUsers();
    }
  }, [currentUser, refreshSupabaseUsers]);

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="min-h-screen flex-1 flex items-center justify-center bg-[#0e1b29] text-slate-300">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-[#d9251d] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs uppercase font-bold tracking-widest text-slate-400">Verificando permisos...</p>
        </div>
      </div>
    );
  }

  // Calculate Stats
  const totalUsers = users.length;
  const pendingReviews = users.filter((u) => u.status === 'pendiente').length;
  const approvedUsers = users.filter((u) => u.status === 'aprobado').length;
  const rejectedUsers = users.filter((u) => u.status === 'rechazado').length;
  const pendingTickets = tickets.filter((t) => t.status !== 'Resuelto').length;
  const viewerAllowedUsers = users.filter((u) => u.visibleToViewers).length;
  const venezuelanCount = users.filter((u) => u.idType !== false).length;
  const foreignCount = users.filter((u) => u.idType === false).length;

  return (
    <div className="min-h-screen bg-[#0e1b29] text-white font-sans pb-20">

      {/* 1. HERO SECTION */}
      <div className="relative w-full h-[320px] overflow-hidden">
        <img
          src="/images/HAMACA.jpg"
          alt="Consorcio Petrolero Hamaca"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0e1b29] via-[#0e1b29]/70 to-black/30"></div>

        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 pt-20">
          <div className="text-xs font-bold text-white/60 uppercase tracking-widest mb-2 flex items-center gap-2">
            Admin Panel <ChevronRight className="w-3 h-3" /> Dashboard General
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white mb-2 drop-shadow-md">
            Resumen Operativo.
          </h1>
          <p className="text-xl text-white/80 font-medium tracking-tight drop-shadow-sm">
            Monitoreo en tiempo real de censo, pagos y actividad.
          </p>
        </div>

        <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-[#0e1b29] to-transparent z-10 pointer-events-none"></div>
      </div>

      {/* 2. FLOATING DASHBOARD CONTENT */}
      <main className="relative z-20 max-w-[1440px] mx-auto px-4 sm:px-6 -mt-8">

        {/* Upper Band: Payment Batches + Income Graph */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch mb-6">
          <div className="xl:col-span-8 min-w-0">
            <PaymentBatchesPanel
              users={users}
              onAssignUserBatch={(userId, batchId) => updateUser(userId, { batchId })}
            />
          </div>
          <div className="xl:col-span-4 min-w-0">
            <IncomeGraph />
          </div>
        </div>

        {/* Lower Band: Activity Graph + Status Graph + Work Proof Graph */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
          <div className="xl:col-span-5 min-w-0">
            <AdminActivityGraph />
          </div>

          <div className="xl:col-span-4 min-w-0">
            <SummaryPieCard
              totalUsers={totalUsers}
              approvedUsers={approvedUsers}
              pendingReviews={pendingReviews}
              rejectedUsers={rejectedUsers}
              venezuelanCount={venezuelanCount}
              foreignCount={foreignCount}
              viewerAllowedUsers={viewerAllowedUsers}
            />
          </div>

          <div className="xl:col-span-3 min-w-0">
            <WorkProofGraph users={users} />
          </div>
        </div>

      </main>
    </div>
  );
}