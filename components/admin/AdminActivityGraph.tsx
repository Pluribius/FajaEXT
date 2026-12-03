'use client';

import React, { useMemo, useState } from 'react';
import { Activity } from 'lucide-react';

export interface ActivityPoint {
  label: string;
  login: number;
  register: number;
  verification: number;
}

type SeriesKey = 'login' | 'register' | 'verification';

const SERIES_CONFIG: {
  key: SeriesKey;
  label: string;
  stroke: string;
  fill: string;
  dotClass: string;
  textClass: string;
}[] = [
    {
      key: 'login',
      label: 'login',
      stroke: '#2563EB',
      fill: 'rgba(37, 99, 235, 0.08)',
      dotClass: 'bg-[#2563EB]',
      textClass: 'text-[#2563EB]',
    },
    {
      key: 'register',
      label: 'register',
      stroke: '#059669',
      fill: 'rgba(5, 150, 105, 0.08)',
      dotClass: 'bg-[#059669]',
      textClass: 'text-[#059669]',
    },
    {
      key: 'verification',
      label: 'verification',
      stroke: '#EA580C',
      fill: 'rgba(234, 88, 12, 0.08)',
      dotClass: 'bg-[#EA580C]',
      textClass: 'text-[#EA580C]',
    },
  ];

const DEFAULT_ACTIVITY_DATA: ActivityPoint[] = [
  { label: 'Lun', login: 42, register: 12, verification: 9 },
  { label: 'Mar', login: 58, register: 19, verification: 15 },
  { label: 'Mié', login: 51, register: 14, verification: 18 },
  { label: 'Jue', login: 67, register: 23, verification: 21 },
  { label: 'Vie', login: 74, register: 28, verification: 24 },
  { label: 'Sáb', login: 39, register: 9, verification: 11 },
  { label: 'Dom', login: 31, register: 7, verification: 8 },
];

export const AdminActivityGraph: React.FC<{ data?: ActivityPoint[] }> = ({
  data = DEFAULT_ACTIVITY_DATA,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [hiddenSeries, setHiddenSeries] = useState<Record<SeriesKey, boolean>>({
    login: false,
    register: false,
    verification: false,
  });

  const activeSeries = useMemo(
    () => SERIES_CONFIG.filter((s) => !hiddenSeries[s.key]),
    [hiddenSeries]
  );

  const maxVal = useMemo(() => {
    const values = data.flatMap((d) =>
      activeSeries.length > 0 ? activeSeries.map((s) => d[s.key]) : [0]
    );
    return Math.max(10, ...values);
  }, [data, activeSeries]);

  const yTicks = useMemo(() => [maxVal, Math.round(maxVal / 2), 0], [maxVal]);

  const toggleSeries = (key: SeriesKey) => {
    setHiddenSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // SVG coordinate space
  const width = 600;
  const height = 160;
  const padX = 18;
  const padY = 12;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const getX = (index: number) => {
    if (data.length <= 1) return width / 2;
    return padX + (index / (data.length - 1)) * plotW;
  };

  const getY = (value: number) => {
    const ratio = maxVal > 0 ? value / maxVal : 0;
    return padY + plotH - ratio * plotH;
  };

  const activePoint = hoveredIndex !== null ? data[hoveredIndex] : null;

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-sm text-slate-900">
      {/* Header & Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3.5 border-b border-slate-100">
        <div>
          <h3 className="text-[15px] font-bold tracking-[-0.01em] text-slate-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-600" />
            <span>Actividad de Plataforma por Capas</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Volumen diario de inicios de sesión, registros y verificaciones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3.5 text-xs font-semibold">
          {SERIES_CONFIG.map((series) => {
            const isHidden = hiddenSeries[series.key];
            return (
              <button
                key={series.key}
                type="button"
                onClick={() => toggleSeries(series.key)}
                className={`inline-flex items-center gap-1.5 transition-opacity cursor-pointer select-none ${isHidden
                    ? 'opacity-40 line-through text-slate-400'
                    : 'text-slate-700 hover:text-slate-950'
                  }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${series.dotClass}`} />
                <span>{series.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Line Chart Area */}
      <div className="relative pt-4 pb-1">
        {/* Hover Tooltip */}
        {activePoint && hoveredIndex !== null && (
          <div
            style={{
              left: `${((hoveredIndex + 0.5) / Math.max(data.length, 1)) * 100}%`,
              transform:
                hoveredIndex === 0
                  ? 'translateX(-10%)'
                  : hoveredIndex === data.length - 1
                    ? 'translateX(-90%)'
                    : 'translateX(-50%)',
            }}
            className="pointer-events-none absolute top-1 z-20 min-w-[160px] rounded-xl border border-slate-200 bg-white/95 px-3 py-2 shadow-md"
          >
            <div className="text-[11px] font-semibold text-slate-500 mb-1">
              {activePoint.label}
            </div>
            <div className="space-y-1 text-xs">
              {SERIES_CONFIG.map((series) => (
                <div
                  key={series.key}
                  className={`flex items-center justify-between gap-3 ${hiddenSeries[series.key] ? 'opacity-40' : ''
                    }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    <span className={`w-2 h-2 rounded-full ${series.dotClass}`} />
                    <span>{series.label}</span>
                  </span>
                  <span className={`font-semibold tabular-nums ${series.textClass}`}>
                    {activePoint[series.key]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-stretch gap-2.5">
          {/* Left Y-Axis */}
          <div className="flex flex-col justify-between h-40 py-2 text-[11px] font-medium text-slate-400 tabular-nums select-none w-7 text-right shrink-0">
            {yTicks.map((tick, idx) => (
              <span key={`${tick}-${idx}`} className="leading-none">
                {tick}
              </span>
            ))}
          </div>

          {/* Plot Surface */}
          <div className="relative flex-1 h-40">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="none"
              className="w-full h-full overflow-visible"
            >
              {/* Horizontal Gridlines */}
              <line
                x1={0}
                y1={padY}
                x2={width}
                y2={padY}
                stroke="#f1f5f9"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1={0}
                y1={padY + plotH / 2}
                x2={width}
                y2={padY + plotH / 2}
                stroke="#f1f5f9"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1={0}
                y1={padY + plotH}
                x2={width}
                y2={padY + plotH}
                stroke="#e2e8f0"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />

              {/* Active Vertical Guide Line */}
              {hoveredIndex !== null && (
                <line
                  x1={getX(hoveredIndex)}
                  y1={padY}
                  x2={getX(hoveredIndex)}
                  y2={padY + plotH}
                  stroke="#cbd5e1"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  vectorEffect="non-scaling-stroke"
                />
              )}

              {/* Series Lines + Subtle Area Fill */}
              {activeSeries.map((series) => {
                const points = data.map((d, idx) => `${getX(idx)},${getY(d[series.key])}`);
                const linePath = points.length > 0 ? `M ${points.join(' L ')}` : '';
                const areaPath =
                  points.length > 1
                    ? `${linePath} L ${getX(data.length - 1)},${padY + plotH} L ${getX(0)},${padY + plotH
                    } Z`
                    : '';

                return (
                  <g key={series.key}>
                    {areaPath && <path d={areaPath} fill={series.fill} />}
                    {linePath && (
                      <path
                        d={linePath}
                        fill="none"
                        stroke={series.stroke}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                    {data.map((d, idx) => {
                      const isPointHovered = hoveredIndex === idx;
                      return (
                        <circle
                          key={`${series.key}-${d.label}`}
                          cx={getX(idx)}
                          cy={getY(d[series.key])}
                          r={isPointHovered ? 4.5 : 3}
                          fill={series.stroke}
                          stroke="#ffffff"
                          strokeWidth="1.5"
                          vectorEffect="non-scaling-stroke"
                        />
                      );
                    })}
                  </g>
                );
              })}
            </svg>

            {/* Hover Columns for X-Axis Labels */}
            <div
              className="absolute inset-0 grid"
              style={{
                gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,
              }}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {data.map((point, idx) => {
                const isHovered = hoveredIndex === idx;
                return (
                  <div
                    key={point.label}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    className="relative flex flex-col justify-end items-center h-full cursor-pointer"
                  >
                    <span
                      className={`translate-y-5 text-[11px] transition-colors ${isHovered
                          ? 'font-bold text-slate-900'
                          : 'font-semibold text-slate-500'
                        }`}
                    >
                      {point.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Extra bottom room for X-axis labels */}
      <div className="h-4" />
    </div>
  );
};