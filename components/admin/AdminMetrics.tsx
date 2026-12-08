'use client';

import React from 'react';
import Link from 'next/link';
import {
    Users,
    MessageSquare,
    FileSpreadsheet,
    Newspaper,
} from 'lucide-react';

export interface DashboardHubCard {
    href: string;
    title: string;
    count: number;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeClass: string;
    iconWrapClass: string;
    hoverBorderClass: string;
    hoverTitleClass: string;
}

export function getDashboardHubCards(params: {
    totalUsers: number;
    viewerAllowedUsers: number;
    pendingTickets: number;
    newsCount?: number;
}): DashboardHubCard[] {
    const { totalUsers, viewerAllowedUsers, pendingTickets, newsCount = 0 } = params;
    return [
        {
            href: '/listing',
            title: 'Listado de Usuarios',
            count: totalUsers,
            subtitle: 'Filtrar, editar datos y revisar cédulas',
            icon: Users,
            badgeClass: 'text-blue-700',
            iconWrapClass: 'bg-blue-500/15 text-blue-600',
            hoverBorderClass: 'hover:border-blue-500/50',
            hoverTitleClass: 'group-hover:text-blue-800',
        },
        {
            href: '/export',
            title: 'Exportar & Auditoría',
            count: viewerAllowedUsers,
            subtitle: 'Mosaico PDF, Excel (.xlsx) y CSV',
            icon: FileSpreadsheet,
            badgeClass: 'text-emerald-700',
            iconWrapClass: 'bg-emerald-500/15 text-emerald-600',
            hoverBorderClass: 'hover:border-emerald-500/50',
            hoverTitleClass: 'group-hover:text-emerald-700',
        },
        {
            href: '/tickets',
            title: 'Tickets de Soporte',
            count: pendingTickets,
            subtitle: 'Consultas y solicitudes técnicas',
            icon: MessageSquare,
            badgeClass: 'text-[#d9251d]',
            iconWrapClass: 'bg-red-500/15 text-[#d9251d]',
            hoverBorderClass: 'hover:border-red-500/50',
            hoverTitleClass: 'group-hover:text-[#d9251d]',
        },
        {
            href: '/news',
            title: 'Publicador de Noticias',
            count: newsCount,
            subtitle: 'Comunicados oficiales y avisos',
            icon: Newspaper,
            badgeClass: 'text-purple-700',
            iconWrapClass: 'bg-purple-500/15 text-purple-600',
            hoverBorderClass: 'hover:border-purple-500/50',
            hoverTitleClass: 'group-hover:text-purple-700',
        },
    ];
}

interface AdminMetricsProps {
    totalUsers: number;
    approvedUsers: number;
    rejectedUsers: number;
    pendingReviews: number;
    pendingTickets: number;
    viewerAllowedUsers: number;
    newsCount?: number;
    onTabChange: (tab: 'usuarios' | 'revision' | 'tickets' | 'noticias') => void;
    onOpenViewer: () => void;
}

export const AdminMetrics: React.FC<AdminMetricsProps> = ({
    totalUsers,
    pendingTickets,
    viewerAllowedUsers,
    newsCount = 0,
}) => {
    const cards = getDashboardHubCards({
        totalUsers,
        viewerAllowedUsers,
        pendingTickets,
        newsCount,
    });

    return (
        <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {cards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <Link
                            key={card.href}
                            href={card.href}
                            className={`bg-slate-100 hover:bg-slate-200/80 border border-slate-300 ${card.hoverBorderClass} rounded-xl p-3.5 shadow-sm flex items-center justify-between gap-2.5 transition-colors group`}
                        >
                            <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                    <span className={`text-xs font-bold text-slate-900 ${card.hoverTitleClass} transition-colors truncate`}>
                                        {card.title}
                                    </span>
                                    <span className={`text-[11px] font-mono font-bold tabular-nums shrink-0 ${card.badgeClass}`}>
                                        ({card.count})
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-600 truncate mt-0.5">
                                    {card.subtitle}
                                </p>
                            </div>
                            <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${card.iconWrapClass}`}>
                                <Icon className="w-4 h-4" />
                            </div>
                        </Link>
                    );
                })}
            </div>
        </div>
    );
};
