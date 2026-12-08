'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BarChart3,
  Users,
  FileCheck,
  MessageSquare,
  FileSpreadsheet,
  Newspaper,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  CreditCard,
} from 'lucide-react';
import { useApp } from '@/components/auth/AppContext';
import { AdminMetrics } from '@/components/admin/AdminMetrics';
import { PaymentBatchesPanel } from '@/components/admin/PaymentBatchesPanel';
import { AdminActivityGraph } from '@/components/admin/AdminActivityGraph';
import { IncomeGraph } from '@/components/admin/IncomeGraph';
import { WorkProofGraph } from '@/components/admin/WorkProofGraph';
import { SummaryPieCard } from '@/components/admin/SummaryPieCard';

export default function AdminDashboardPage() {
  const { currentUser, isSupabaseLoading, users, tickets, news, refreshSupabaseUsers, updateUser } = useApp();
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
      <div className="min-h-screen flex-1 flex items-center justify-center bg-[#01161e] text-slate-300">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-[#d9251d] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs uppercase font-bold tracking-widest text-slate-400">Verificando permisos de Administrador...</p>
        </div>
      </div>
    );
  }

  const totalUsers = users.length;
  const pendingReviews = users.filter((u) => u.status === 'pendiente').length;
  const approvedUsers = users.filter((u) => u.status === 'aprobado').length;
  const rejectedUsers = users.filter((u) => u.status === 'rechazado').length;
  const pendingTickets = tickets.filter((t) => t.status !== 'Resuelto').length;
  const viewerAllowedUsers = users.filter((u) => u.visibleToViewers).length;

  const venezuelanCount = users.filter((u) => u.idType !== false).length;
  const foreignCount = users.filter((u) => u.idType === false).length;

  const approvalRate = totalUsers > 0 ? Math.round((approvedUsers / totalUsers) * 100) : 0;
  const pendingRate = totalUsers > 0 ? Math.round((pendingReviews / totalUsers) * 100) : 0;
  const rejectedRate = totalUsers > 0 ? Math.round((rejectedUsers / totalUsers) * 100) : 0;

  return (
    <div className="w-full bg-slate-200 min-h-screen text-slate-100 flex flex-col">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex-1 w-full space-y-8">

        {/* Global Key Metrics (Omitted on mobile phone screens < 768px) */}
        <div className="hidden md:block">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-900 mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span>Estadisticas</span>
          </h2>
          <AdminMetrics
            totalUsers={totalUsers}
            approvedUsers={approvedUsers}
            rejectedUsers={rejectedUsers}
            pendingReviews={pendingReviews}
            pendingTickets={pendingTickets}
            viewerAllowedUsers={viewerAllowedUsers}
            onTabChange={(tab) => {
              if (tab === 'tickets') router.push('/tickets');
              else if (tab === 'noticias') router.push('/news');
              else router.push('/listing');
            }}
            onOpenViewer={() => router.push('/export')}
          />
        </div>

        {/* Upper Band: Payment Batches + Income Graph */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6 items-stretch">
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
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6 items-stretch">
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
      </div>
    </div>
  );
}
