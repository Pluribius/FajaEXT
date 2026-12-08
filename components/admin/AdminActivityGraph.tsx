'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Activity } from 'lucide-react';

interface ActivityPoint {
  key?: string;
  label: string;
  login: number;
  register: number;
  verification: number;
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export const AdminActivityGraph: React.FC = () => {
  const [data, setData] = useState<ActivityPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  useEffect(() => {
    fetch('/api/admin/activity', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json && Array.isArray(json.series)) {
          setData(json.series);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const maxVal = useMemo(
    () => Math.max(4, ...data.map((d) => Math.max(d.login, d.register, d.verification))),
    [data]
  );

  const width = 640;
  const height = 180;
  const padX = 16;
  const padY = 16;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const getCoords = (getter: (d: ActivityPoint) => number) =>
    data.map((d, i) => {
      const x = data.length > 1 ? padX + (i / (data.length - 1)) * innerW : padX + innerW / 2;
      const y = padY + innerH - (getter(d) / maxVal) * innerH;
      return { x, y };
    });

  const loginPts = useMemo(() => getCoords((d) => d.login), [data, maxVal]);
  const registerPts = useMemo(() => getCoords((d) => d.register), [data, maxVal]);
  const verificationPts = useMemo(() => getCoords((d) => d.verification), [data, maxVal]);

  const hoveredPoint = hoveredIndex !== null ? data[hoveredIndex] : null;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4 text-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-600" />
            <span>Actividad de Plataforma por Capas</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Volumen diario en vivo desde Supabase (pasa el cursor sobre la gráfica para ver detalles).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
            <span>login</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>register</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
            <span>verification</span>
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="h-48 flex items-center justify-center text-xs text-slate-500">
          Cargando actividad desde Supabase...
        </div>
      ) : data.length === 0 ? (
        <div className="h-48 flex items-center justify-center text-xs text-slate-500">
          Sin datos de actividad disponibles.
        </div>
      ) : (
        <div className="relative flex gap-3 items-stretch pt-2">
          {/* Vertical Axis */}
          <div className="flex flex-col justify-between h-44 text-[11px] font-semibold text-slate-500 tabular-nums pr-2">
            <span>{maxVal}</span>
            <span>{Math.round((maxVal * 2) / 3)}</span>
            <span>{Math.round(maxVal / 3)}</span>
            <span>0</span>
          </div>

          {/* Smooth Overlapping SVG Line Chart */}
          <div className="relative flex-1">
            {hoveredPoint && hoveredIndex !== null && (
              <div
                className="absolute top-0 z-20 -translate-x-1/2 pointer-events-none bg-[#0e1b29] text-white rounded-xl px-3 py-2 shadow-lg border border-slate-700 text-[11px] space-y-1 tabular-nums whitespace-nowrap"
                style={{
                  left: `${data.length > 1 ? (hoveredIndex / (data.length - 1)) * 100 : 50}%`,
                }}
              >
                <div className="font-mono font-bold text-indigo-300 border-b border-slate-700 pb-1">
                  {hoveredPoint.key || hoveredPoint.label} ({hoveredPoint.label})
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-blue-300">login:</span>
                  <strong className="font-mono">{hoveredPoint.login}</strong>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-emerald-300">register:</span>
                  <strong className="font-mono">{hoveredPoint.register}</strong>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-amber-300">verification:</span>
                  <strong className="font-mono">{hoveredPoint.verification}</strong>
                </div>
              </div>
            )}

            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-44 overflow-visible"
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {/* Overlapping Smooth Curves */}
              <path
                d={buildSmoothPath(loginPts)}
                fill="none"
                stroke="#2563EB"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.85"
              />
              <path
                d={buildSmoothPath(registerPts)}
                fill="none"
                stroke="#10B981"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.85"
              />
              <path
                d={buildSmoothPath(verificationPts)}
                fill="none"
                stroke="#D97706"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.85"
              />

              {/* Hover Vertical Guide & Interactive Hit Targets */}
              {data.map((point, i) => {
                const x = data.length > 1 ? padX + (i / (data.length - 1)) * innerW : padX + innerW / 2;
                const colWidth = innerW / Math.max(1, data.length);
                return (
                  <g key={point.key || point.label}>
                    {hoveredIndex === i && (
                      <>
                        <line
                          x1={x}
                          y1={padY}
                          x2={x}
                          y2={height - padY}
                          stroke="#CBD5E1"
                          strokeDasharray="4 4"
                          strokeWidth="1.5"
                        />
                        <circle cx={loginPts[i].x} cy={loginPts[i].y} r="5" fill="#2563EB" stroke="#fff" strokeWidth="2" />
                        <circle cx={registerPts[i].x} cy={registerPts[i].y} r="5" fill="#10B981" stroke="#fff" strokeWidth="2" />
                        <circle cx={verificationPts[i].x} cy={verificationPts[i].y} r="5" fill="#D97706" stroke="#fff" strokeWidth="2" />
                      </>
                    )}
                    <rect
                      x={x - colWidth / 2}
                      y={0}
                      width={colWidth}
                      height={height}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIndex(i)}
                      onTouchStart={() => setHoveredIndex(i)}
                    />
                  </g>
                );
              })}
            </svg>

            {/* Horizontal Time Axis */}
            <div className="flex justify-between px-2 pt-1 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              {data.map((point) => (
                <span key={point.key || point.label}>{point.label}</span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
