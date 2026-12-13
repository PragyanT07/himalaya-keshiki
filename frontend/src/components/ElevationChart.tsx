import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useLocale } from '../context/LocaleContext';
import type { ElevationPoint } from '../types/expedition';

interface ElevationChartProps {
  points: ElevationPoint[];
}

export const ElevationChart: React.FC<ElevationChartProps> = ({ points }) => {
  const { locale, lt } = useLocale();
  const [activeIdx, setActiveIdx] = useState<number>(() =>
    points.reduce((best, p, i) => (p.altitudeM > points[best].altitudeM ? i : best), 0),
  );

  if (points.length < 2) return null;

  const width = 800;
  const height = 285;
  const padLeft = 58;
  const padRight = 28;
  const padTop = 36;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const minAlt = Math.floor(Math.min(...points.map((p) => p.altitudeM)) / 500) * 500;
  const maxAlt = Math.ceil(Math.max(...points.map((p) => p.altitudeM)) / 500) * 500;
  const rawMax = Math.max(...points.map((p) => p.altitudeM));
  const range = Math.max(500, maxAlt - minAlt);

  const coords = points.map((p, i) => {
    const x = padLeft + (i / (points.length - 1)) * plotW;
    const y = padTop + plotH - ((p.altitudeM - minAlt) / range) * plotH;
    return { x, y, point: p };
  });

  const buildSmoothPath = () => {
    if (coords.length === 0) return '';
    let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const curr = coords[i];
      const next = coords[i + 1];
      const midX = (curr.x + next.x) / 2;
      d += ` C ${midX.toFixed(1)} ${curr.y.toFixed(1)}, ${midX.toFixed(1)} ${next.y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
    }
    return d;
  };

  const ridgePath = buildSmoothPath();
  const areaPath = `${ridgePath} L ${(padLeft + plotW).toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${padLeft} ${(padTop + plotH).toFixed(1)} Z`;

  const active = coords[activeIdx] ?? coords[0];
  const activeFeet = Math.round(active.point.altitudeM * 3.28084);

  return (
    <div className="relative overflow-hidden rounded-lg border border-white/10 bg-[#0E1729] p-5 text-white shadow-[0_12px_36px_rgba(15,27,46,0.14)] sm:p-6">
      {/* Interactive Waypoint Scrub Card */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-md border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2.5 text-[13px] font-medium text-[#E6B85C]">
            <span className="tabular-nums">
              {locale === 'ja' ? `${active.point.day}日目` : `Day ${String(active.point.day).padStart(2, '0')}`}
            </span>
            <span className="text-white/30">·</span>
            <span className="text-white">{lt(active.point.label)}</span>
            {active.point.walkingHours && (
              <span className="rounded-md border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[13px] text-slate-200">
                {active.point.walkingHours}
              </span>
            )}
          </div>
          {active.point.note && (
            <div className="mt-1.5 text-[14px] text-slate-300">{lt(active.point.note)}</div>
          )}
        </div>

        <div className="flex items-baseline gap-2.5 tabular-nums">
          <span className="text-2xl font-semibold text-[#E6B85C]">
            {active.point.altitudeM.toLocaleString()}m
          </span>
          <span className="text-[13px] text-slate-400">({activeFeet.toLocaleString()} ft)</span>
          {active.point.isAcclimatization && (
            <span className="rounded-md bg-[#D9381E]/25 px-2.5 py-0.5 text-[13px] font-medium text-[#F8FAFC]">
              {locale === 'ja' ? '高度順応日' : 'Acclimatization'}
            </span>
          )}
        </div>
      </div>

      {/* Alpine Twilight Relief Curve */}
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-64 w-full min-w-[580px]">
          <defs>
            <linearGradient id="alpineRidgeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E6B85C" stopOpacity="0.32" />
              <stop offset="55%" stopColor="#162642" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#0E1729" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="alpineStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#E6B85C" />
              <stop offset="65%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#D9381E" />
            </linearGradient>
          </defs>

          {/* Horizontal Altitude Grid Lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padTop + plotH * (1 - t);
            const altLabel = Math.round(minAlt + range * t);
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={padLeft + plotW}
                  y2={y}
                  stroke="rgba(255,255,255,0.1)"
                  strokeDasharray="3 4"
                />
                <text
                  x={padLeft - 10}
                  y={y + 3}
                  textAnchor="end"
                  fill="rgba(255,255,255,0.5)"
                  fontSize="10"
                  fontFamily="'DM Sans', sans-serif"
                >
                  {altLabel}m
                </text>
              </g>
            );
          })}

          <path d={areaPath} fill="url(#alpineRidgeFill)" />

          <motion.path
            d={ridgePath}
            fill="none"
            stroke="url(#alpineStroke)"
            strokeWidth="2.4"
            pathLength={1}
            strokeDasharray="1"
            initial={{ strokeDashoffset: 1 }}
            whileInView={{ strokeDashoffset: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          />

          {coords.map((c, idx) => {
            const isSelected = idx === activeIdx;
            const isSummit = c.point.altitudeM === rawMax;
            return (
              <g
                key={c.point.day}
                className="cursor-pointer"
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => setActiveIdx(idx)}
              >
                {isSelected && (
                  <line
                    x1={c.x}
                    y1={padTop}
                    x2={c.x}
                    y2={padTop + plotH}
                    stroke="#D9381E"
                    strokeOpacity="0.65"
                    strokeDasharray="2 2"
                  />
                )}
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isSelected ? 6 : isSummit ? 5.5 : c.point.isAcclimatization ? 4.8 : 3.8}
                  fill={
                    isSelected || isSummit
                      ? '#D9381E'
                      : c.point.isAcclimatization
                        ? '#E6B85C'
                        : '#0E1729'
                  }
                  stroke={isSelected ? '#FFFFFF' : '#E6B85C'}
                  strokeWidth="1.8"
                />
                <text
                  x={c.x}
                  y={padTop + plotH + 20}
                  textAnchor="middle"
                  fill={isSelected ? '#E6B85C' : 'rgba(255,255,255,0.58)'}
                  fontSize="10"
                  fontFamily="'DM Sans', sans-serif"
                  fontWeight={isSelected ? '600' : '400'}
                >
                  D{c.point.day}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
