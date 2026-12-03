'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { PieChart, CheckCircle2, Clock, AlertTriangle, ShieldCheck } from 'lucide-react';

interface SummaryPieCardProps {
    totalUsers: number;
    approvedUsers: number;
    pendingReviews: number;
    rejectedUsers: number;
    venezuelanCount: number;
    foreignCount: number;
    viewerAllowedUsers: number;
}

type PieMode = 'status' | 'document';

interface SliceItem {
    id: string;
    label: string;
    value: number;
    pct: number;
    color: string;
    badgeClass: string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleInDegrees: number) {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
    return {
        x: cx + r * Math.cos(angleInRadians),
        y: cy + r * Math.sin(angleInRadians),
    };
}

function describeDonutSlice(
    cx: number,
    cy: number,
    outerR: number,
    innerR: number,
    startAngle: number,
    endAngle: number
) {
    const sweep = endAngle - startAngle;
    if (sweep >= 359.99) {
        return [
            `M ${cx} ${cy - outerR}`,
            `A ${outerR} ${outerR} 0 1 0 ${cx} ${cy + outerR}`,
            `A ${outerR} ${outerR} 0 1 0 ${cx} ${cy - outerR}`,
            `M ${cx} ${cy - innerR}`,
            `A ${innerR} ${innerR} 0 1 1 ${cx} ${cy + innerR}`,
            `A ${innerR} ${innerR} 0 1 1 ${cx} ${cy - innerR}`,
            'Z',
        ].join(' ');
    }

    const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
    const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
    const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
    const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
    const largeArcFlag = sweep > 180 ? 1 : 0;

    return [
        `M ${outerStart.x} ${outerStart.y}`,
        `A ${outerR} ${outerR} 0 ${largeArcFlag} 1 ${outerEnd.x} ${outerEnd.y}`,
        `L ${innerEnd.x} ${innerEnd.y}`,
        `A ${innerR} ${innerR} 0 ${largeArcFlag} 0 ${innerStart.x} ${innerStart.y}`,
        'Z',
    ].join(' ');
}

export const SummaryPieCard: React.FC<SummaryPieCardProps> = ({
    totalUsers,
    approvedUsers,
    pendingReviews,
    rejectedUsers,
    venezuelanCount,
    foreignCount,
    viewerAllowedUsers,
}) => {
    const [mode, setMode] = useState<PieMode>('status');
    const [hoveredId, setHoveredId] = useState<string | null>(null);

    const slices = useMemo<SliceItem[]>(() => {
        if (mode === 'status') {
            const raw = [
                {
                    id: 'aprobados',
                    label: 'Aprobados',
                    value: approvedUsers,
                    color: '#10B981',
                    badgeClass: 'bg-emerald-500/15 text-emerald-800 border-emerald-500/30',
                },
                {
                    id: 'pendientes',
                    label: 'Pendientes',
                    value: pendingReviews,
                    color: '#F59E0B',
                    badgeClass: 'bg-amber-500/15 text-amber-800 border-amber-500/30',
                },
                {
                    id: 'rechazados',
                    label: 'Rechazados',
                    value: rejectedUsers,
                    color: '#EF4444',
                    badgeClass: 'bg-rose-500/15 text-rose-800 border-rose-500/30',
                },
            ];
            const denom = totalUsers > 0 ? totalUsers : raw.reduce((acc, s) => acc + s.value, 0);
            return raw.map((item) => ({
                ...item,
                pct: denom > 0 ? Math.round((item.value / denom) * 100) : 0,
            }));
        }

        const docTotal = venezuelanCount + foreignCount;
        const rawDoc = [
            {
                id: 'venezolana',
                label: 'Cédula (V-)',
                value: venezuelanCount,
                color: '#2563EB',
                badgeClass: 'bg-blue-500/15 text-blue-800 border-blue-500/30',
            },
            {
                id: 'extranjera',
                label: 'Extranjera',
                value: foreignCount,
                color: '#6366F1',
                badgeClass: 'bg-indigo-500/15 text-indigo-800 border-indigo-500/30',
            },
        ];
        return rawDoc.map((item) => ({
            ...item,
            pct: docTotal > 0 ? Math.round((item.value / docTotal) * 100) : 0,
        }));
    }, [mode, totalUsers, approvedUsers, pendingReviews, rejectedUsers, venezuelanCount, foreignCount]);

    const nonZeroSlices = useMemo(() => slices.filter((s) => s.value > 0), [slices]);
    const totalForChart = useMemo(
        () => nonZeroSlices.reduce((acc, s) => acc + s.value, 0),
        [nonZeroSlices]
    );

    const computedPaths = useMemo(() => {
        let currentAngle = 0;
        return nonZeroSlices.map((slice) => {
            const sweep = totalForChart > 0 ? (slice.value / totalForChart) * 360 : 0;
            const startAngle = currentAngle;
            const endAngle = currentAngle + sweep;
            currentAngle = endAngle;
            return {
                ...slice,
                path: describeDonutSlice(60, 60, 52, 31, startAngle, endAngle),
            };
        });
    }, [nonZeroSlices, totalForChart]);

    const activeSlice =
        slices.find((s) => s.id === hoveredId) ??
        (mode === 'status' ? slices[0] : slices[0]);

    return (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-sm text-slate-900 flex flex-col justify-between h-full">
            {/* Header + Mode Switcher */}
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                    <h3 className="text-[15px] font-bold tracking-[-0.01em] text-slate-900 flex items-center gap-2">
                        <PieChart className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>{mode === 'status' ? 'Estatus de Expedientes' : 'Nacionalidad de Documento'}</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                        {mode === 'status'
                            ? `Distribución sobre ${totalUsers} registros`
                            : 'Tipo de identificación registrada'}
                    </p>
                </div>

                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200/80 shrink-0">
                    <button
                        type="button"
                        onClick={() => {
                            setMode('status');
                            setHoveredId(null);
                        }}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${mode === 'status'
                                ? 'bg-white text-slate-900 shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                    >
                        Estatus
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setMode('document');
                            setHoveredId(null);
                        }}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${mode === 'document'
                                ? 'bg-white text-slate-900 shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                    >
                        Doc
                    </button>
                </div>
            </div>

            {/* Pie / Donut + Breakdown */}
            <div className="my-3 flex items-center gap-4">
                <div className="relative w-28 h-28 shrink-0">
                    <svg viewBox="0 0 120 120" className="w-full h-full">
                        {computedPaths.length > 0 ? (
                            computedPaths.map((slice) => {
                                const isHovered = hoveredId === slice.id;
                                return (
                                    <path
                                        key={slice.id}
                                        d={slice.path}
                                        fill={slice.color}
                                        onMouseEnter={() => setHoveredId(slice.id)}
                                        onMouseLeave={() => setHoveredId(null)}
                                        className="transition-opacity duration-150 cursor-pointer"
                                        style={{
                                            opacity: hoveredId && !isHovered ? 0.55 : 1,
                                        }}
                                    />
                                );
                            })
                        ) : (
                            <circle
                                cx="60"
                                cy="60"
                                r="41"
                                fill="none"
                                stroke="#e2e8f0"
                                strokeWidth="20"
                            />
                        )}
                    </svg>

                    {/* Center Readout */}
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-sm font-bold text-slate-900 tabular-nums leading-tight">
                            {activeSlice ? `${activeSlice.pct}%` : '0%'}
                        </span>
                        <span className="text-[10px] font-medium text-slate-500 max-w-[62px] truncate">
                            {activeSlice ? activeSlice.label : 'Sin datos'}
                        </span>
                    </div>
                </div>

                {/* Legend Rows */}
                <div className="flex-1 space-y-2 min-w-0">
                    {slices.map((slice) => {
                        const isHovered = hoveredId === slice.id;
                        return (
                            <div
                                key={slice.id}
                                onMouseEnter={() => setHoveredId(slice.id)}
                                onMouseLeave={() => setHoveredId(null)}
                                className={`flex items-center justify-between gap-2 text-xs rounded-lg px-2 py-1 transition-colors cursor-pointer ${isHovered ? 'bg-slate-100/90' : 'hover:bg-slate-50'
                                    }`}
                            >
                                <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium truncate">
                                    <span
                                        className="w-2.5 h-2.5 rounded-full shrink-0"
                                        style={{ backgroundColor: slice.color }}
                                    />
                                    <span className="truncate">{slice.label}</span>
                                </span>
                                <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                                    {slice.value}{' '}
                                    <span className="text-[11px] font-normal text-slate-400">({slice.pct}%)</span>
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Footer: Pending Queue Action + External Audit Note */}
            <div className="pt-2.5 border-t border-slate-100 space-y-2 text-xs">
                {mode === 'status' && pendingReviews > 0 ? (
                    <div className="flex items-center justify-between gap-2 bg-amber-50 border border-amber-200/80 rounded-lg px-2.5 py-1.5">
                        <span className="text-amber-900 font-medium truncate">
                            <strong>{pendingReviews}</strong> en cola por revisar
                        </span>
                        <Link
                            href="/listing"
                            className="text-[11px] font-bold text-amber-800 hover:text-amber-950 whitespace-nowrap"
                        >
                            Revisar →
                        </Link>
                    </div>
                ) : (
                    <div className="flex items-center justify-between gap-2 text-slate-600 px-1">
                        <span className="inline-flex items-center gap-1.5">
                            {mode === 'status' ? (
                                <>
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Cola de revisión al día</span>
                                </>
                            ) : (
                                <>
                                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                                    <span>Total censado: {totalUsers}</span>
                                </>
                            )}
                        </span>
                        {rejectedUsers > 0 && mode === 'status' && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-rose-700 font-medium">
                                <AlertTriangle className="w-3 h-3" />
                                {rejectedUsers} corr.
                            </span>
                        )}
                    </div>
                )}

                <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1.5 truncate">
                        <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <span className="truncate">Auditoría externa habilitada</span>
                    </span>
                    <span className="font-semibold text-indigo-700 tabular-nums shrink-0">
                        {viewerAllowedUsers} usuarios
                    </span>
                </div>
            </div>
        </div>
    );
};