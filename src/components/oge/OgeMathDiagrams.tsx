import React from 'react';
import type { OgeDiagramSpec } from '../../data/ogeMathMastery.ts';

interface OgeMathDiagramsProps {
  spec: OgeDiagramSpec;
}

export const OgeMathDiagrams: React.FC<OgeMathDiagramsProps> = ({ spec }) => {
  switch (spec.kind) {
    case 'apartment_plan': {
      const cell = 18;
      const cols = 14;
      const rows = 9;
      const w = cols * cell;
      const h = rows * cell;
      const rooms = [
        { id: '1', x: 0, y: 0, w: 8, h: 6, label: '1' }, // corridor 6x8
        { id: '4', x: 8, y: 0, w: 4, h: 5, label: '4' }, // bathroom 4x5
        { id: '2', x: 0, y: 4, w: 8, h: 5, label: '2' }, // living room 5x8
        { id: '3', x: 8, y: 5, w: 6, h: 4, label: '3' }, // kitchen 6x4
      ];
      return (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] p-3 flex flex-col items-center">
          <svg viewBox={`-12 -16 ${w + 24} ${h + 28}`} className="w-full max-w-[300px] h-auto">
            {/* Grid */}
            {Array.from({ length: cols + 1 }).map((_, i) => (
              <line
                key={`v-${i}`}
                x1={i * cell}
                y1={0}
                x2={i * cell}
                y2={h}
                className="stroke-[#E2E8F0] dark:stroke-[#1E2430]"
                strokeWidth="0.7"
              />
            ))}
            {Array.from({ length: rows + 1 }).map((_, i) => (
              <line
                key={`h-${i}`}
                x1={0}
                y1={i * cell}
                x2={w}
                y2={i * cell}
                className="stroke-[#E2E8F0] dark:stroke-[#1E2430]"
                strokeWidth="0.7"
              />
            ))}
            {/* Rooms */}
            {rooms.map((r) => {
              const active = r.id === spec.highlightRoom;
              return (
                <g key={r.id}>
                  <rect
                    x={r.x * cell}
                    y={r.y * cell}
                    width={r.w * cell}
                    height={r.h * cell}
                    fill={active ? 'rgba(29, 78, 216, 0.16)' : 'rgba(100, 116, 139, 0.06)'}
                    className={active ? 'stroke-[#1D4ED8] dark:stroke-[#60A5FA]' : 'stroke-[#334155] dark:stroke-[#94A3B8]'}
                    strokeWidth={active ? 2 : 1.3}
                  />
                  <text
                    x={(r.x + r.w / 2) * cell}
                    y={(r.y + r.h / 2) * cell + 5}
                    textAnchor="middle"
                    className={`font-mono text-[13px] font-bold ${
                      active ? 'fill-[#1D4ED8] dark:fill-[#60A5FA]' : 'fill-[#0F172A] dark:fill-[#F4F1EA]'
                    }`}
                  >
                    {r.label}
                  </text>
                </g>
              );
            })}
            <text x={w / 2} y={h + 14} textAnchor="middle" className="fill-[#64748B] dark:fill-[#9CA3AF] text-[10px] font-mono">
              1 кл. = {String(spec.cellMeters).replace('.', ',')} м
            </text>
          </svg>
        </div>
      );
    }

    case 'number_line': {
      const { minVal, maxVal, pointVal, pointLabel } = spec;
      const w = 320;
      const pad = 26;
      const span = maxVal - minVal;
      const mapX = (v: number) => pad + ((v - minVal) / span) * (w - pad * 2);
      const ticks = Array.from({ length: span + 1 }, (_, i) => minVal + i);
      return (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] p-3 flex justify-center">
          <svg viewBox={`0 0 ${w} 72`} className="w-full max-w-[340px] h-auto">
            <line x1={12} y1={40} x2={w - 10} y2={40} className="stroke-[#0F172A] dark:stroke-[#E2E8F0]" strokeWidth="1.6" />
            <polygon points={`${w - 10},36 ${w - 2},40 ${w - 10},44`} className="fill-[#0F172A] dark:fill-[#E2E8F0]" />
            {ticks.map((t) => (
              <g key={t}>
                <line x1={mapX(t)} y1={34} x2={mapX(t)} y2={46} className="stroke-[#475569] dark:stroke-[#94A3B8]" strokeWidth="1.2" />
                <text x={mapX(t)} y={61} textAnchor="middle" className="fill-[#475569] dark:fill-[#94A3B8] text-[11px] font-mono">
                  {t}
                </text>
              </g>
            ))}
            <circle cx={mapX(pointVal)} cy={40} r={5} className="fill-[#1D4ED8] dark:fill-[#60A5FA]" />
            <text
              x={mapX(pointVal)}
              y={24}
              textAnchor="middle"
              className="fill-[#1D4ED8] dark:fill-[#60A5FA] text-[13px] font-bold font-serif italic"
            >
              {pointLabel}
            </text>
          </svg>
        </div>
      );
    }

    case 'graph_choice': {
      const { aSign, cSign } = spec;
      const w = 220;
      const h = 180;
      const cx = w / 2;
      const cy = h / 2;
      const scale = 22;
      const pts: string[] = [];
      for (let x = -3.4; x <= 3.4; x += 0.15) {
        const y = aSign * 0.45 * x * x + (cSign > 0 ? 1.1 : -1.5);
        const sx = cx + x * scale;
        const sy = cy - y * scale;
        if (sy >= 6 && sy <= h - 6) {
          pts.push(`${sx.toFixed(1)},${sy.toFixed(1)}`);
        }
      }
      return (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] p-3 flex justify-center">
          <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-[240px] h-auto">
            {Array.from({ length: 11 }).map((_, i) => (
              <React.Fragment key={i}>
                <line
                  x1={i * scale}
                  y1={0}
                  x2={i * scale}
                  y2={h}
                  className="stroke-[#E2E8F0] dark:stroke-[#1E2430]"
                  strokeWidth="0.7"
                />
                <line
                  x1={0}
                  y1={i * scale}
                  x2={w}
                  y2={i * scale}
                  className="stroke-[#E2E8F0] dark:stroke-[#1E2430]"
                  strokeWidth="0.7"
                />
              </React.Fragment>
            ))}
            <line x1={8} y1={cy} x2={w - 8} y2={cy} className="stroke-[#0F172A] dark:stroke-[#E2E8F0]" strokeWidth="1.4" />
            <line x1={cx} y1={h - 8} x2={cx} y2={8} className="stroke-[#0F172A] dark:stroke-[#E2E8F0]" strokeWidth="1.4" />
            <text x={w - 14} y={cy - 6} className="fill-[#475569] dark:fill-[#94A3B8] text-[11px] font-serif italic">x</text>
            <text x={cx + 7} y={16} className="fill-[#475569] dark:fill-[#94A3B8] text-[11px] font-serif italic">y</text>
            <polyline
              fill="none"
              points={pts.join(' ')}
              className="stroke-[#1D4ED8] dark:stroke-[#60A5FA]"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx={cx} cy={cy - (cSign > 0 ? 1.1 : -1.5) * scale} r={4} className="fill-rose-600" />
          </svg>
        </div>
      );
    }

    case 'right_triangle': {
      const { legA, legB, hypLabel } = spec;
      return (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] p-3 flex justify-center">
          <svg viewBox="0 0 240 160" className="w-full max-w-[260px] h-auto">
            <polygon
              points="46,130 46,32 198,130"
              fill="rgba(29, 78, 216, 0.08)"
              className="stroke-[#1D4ED8] dark:stroke-[#60A5FA]"
              strokeWidth="2"
            />
            {/* Right angle box */}
            <polyline
              points="46,116 60,116 60,130"
              fill="none"
              className="stroke-[#0F172A] dark:stroke-[#F4F1EA]"
              strokeWidth="1.3"
            />
            <text x="30" y="84" textAnchor="end" className="fill-[#0F172A] dark:fill-[#F4F1EA] font-mono text-[12px] font-bold">
              a = {legA}
            </text>
            <text x="122" y="148" textAnchor="middle" className="fill-[#0F172A] dark:fill-[#F4F1EA] font-mono text-[12px] font-bold">
              b = {legB}
            </text>
            <text x="132" y="72" className="fill-rose-600 dark:fill-rose-400 font-mono text-[12px] font-bold">
              {hypLabel}
            </text>
            <text x="38" y="140" className="fill-[#64748B] text-[11px] font-serif font-bold">C</text>
            <text x="38" y="26" className="fill-[#64748B] text-[11px] font-serif font-bold">A</text>
            <text x="204" y="136" className="fill-[#64748B] text-[11px] font-serif font-bold">B</text>
          </svg>
        </div>
      );
    }

    case 'circle_angle': {
      const { centralDeg } = spec;
      const cx = 110;
      const cy = 92;
      const r = 64;
      const half = ((centralDeg / 2) * Math.PI) / 180;
      const ax = cx - r * Math.sin(half);
      const ay = cy + r * Math.cos(half);
      const bx = cx + r * Math.sin(half);
      const by = cy + r * Math.cos(half);
      const px = cx;
      const py = cy - r;
      return (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] p-3 flex justify-center">
          <svg viewBox="0 0 220 184" className="w-full max-w-[230px] h-auto">
            <circle cx={cx} cy={cy} r={r} fill="none" className="stroke-[#0F172A] dark:stroke-[#E2E8F0]" strokeWidth="1.8" />
            {/* Central lines */}
            <polyline points={`${ax},${ay} ${cx},${cy} ${bx},${by}`} fill="none" className="stroke-[#1D4ED8] dark:stroke-[#60A5FA]" strokeWidth="2" />
            {/* Inscribed lines */}
            <polyline points={`${ax},${ay} ${px},${py} ${bx},${by}`} fill="none" className="stroke-rose-600 dark:stroke-rose-400" strokeWidth="1.8" strokeDasharray="4 3" />
            <circle cx={cx} cy={cy} r={3.5} className="fill-[#1D4ED8] dark:fill-[#60A5FA]" />
            <circle cx={ax} cy={ay} r={3} className="fill-[#0F172A] dark:fill-[#E2E8F0]" />
            <circle cx={bx} cy={by} r={3} className="fill-[#0F172A] dark:fill-[#E2E8F0]" />
            <circle cx={px} cy={py} r={3.5} className="fill-rose-600 dark:fill-rose-400" />
            <text x={cx} y={cy + 22} textAnchor="middle" className="fill-[#1D4ED8] dark:fill-[#60A5FA] font-mono text-[11px] font-bold">
              {centralDeg}°
            </text>
            <text x={cx + 8} y={cy - 4} className="fill-[#64748B] text-[10px] font-serif font-bold">O</text>
            <text x={ax - 12} y={ay + 12} className="fill-[#64748B] text-[11px] font-serif font-bold">A</text>
            <text x={bx + 6} y={by + 12} className="fill-[#64748B] text-[11px] font-serif font-bold">B</text>
            <text x={px} y={py - 9} textAnchor="middle" className="fill-rose-600 dark:fill-rose-400 font-mono text-[11px] font-bold">C = ?°</text>
          </svg>
        </div>
      );
    }

    case 'trapezoid': {
      const { topBase, bottomBase, height } = spec;
      return (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] p-3 flex justify-center">
          <svg viewBox="0 0 260 140" className="w-full max-w-[270px] h-auto">
            <polygon
              points="70,34 182,34 228,114 32,114"
              fill="rgba(16, 185, 129, 0.08)"
              className="stroke-emerald-700 dark:stroke-emerald-400"
              strokeWidth="2"
            />
            <line x1="70" y1="34" x2="70" y2="114" strokeDasharray="4 3" className="stroke-rose-600 dark:stroke-rose-400" strokeWidth="1.6" />
            <polyline points="70,102 82,102 82,114" fill="none" className="stroke-rose-600 dark:stroke-rose-400" strokeWidth="1.2" />
            <text x="126" y="25" textAnchor="middle" className="fill-[#0F172A] dark:fill-[#F4F1EA] font-mono text-[12px] font-bold">
              a = {topBase}
            </text>
            <text x="130" y="132" textAnchor="middle" className="fill-[#0F172A] dark:fill-[#F4F1EA] font-mono text-[12px] font-bold">
              b = {bottomBase}
            </text>
            <text x="76" y="76" className="fill-rose-600 dark:fill-rose-400 font-mono text-[11px] font-bold">
              h = {height}
            </text>
          </svg>
        </div>
      );
    }

    case 'grid_triangle': {
      const { baseCells, heightCells } = spec;
      const cell = 22;
      const cols = Math.max(baseCells + 2, 8);
      const rows = Math.max(heightCells + 2, 6);
      const w = cols * cell;
      const h = rows * cell;
      const x1 = cell;
      const y1 = (rows - 1) * cell;
      const x2 = x1 + baseCells * cell;
      const y2 = y1;
      const x3 = x1 + Math.round(baseCells * 0.4) * cell;
      const y3 = y1 - heightCells * cell;
      return (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] p-3 flex flex-col items-center">
          <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-[260px] h-auto">
            {Array.from({ length: cols + 1 }).map((_, i) => (
              <line
                key={`gv-${i}`}
                x1={i * cell}
                y1={0}
                x2={i * cell}
                y2={h}
                className="stroke-[#CBD5E1] dark:stroke-[#262D3B]"
                strokeWidth="0.9"
              />
            ))}
            {Array.from({ length: rows + 1 }).map((_, i) => (
              <line
                key={`gh-${i}`}
                x1={0}
                y1={i * cell}
                x2={w}
                y2={i * cell}
                className="stroke-[#CBD5E1] dark:stroke-[#262D3B]"
                strokeWidth="0.9"
              />
            ))}
            <polygon
              points={`${x1},${y1} ${x2},${y2} ${x3},${y3}`}
              fill="rgba(29, 78, 216, 0.22)"
              className="stroke-[#1D4ED8] dark:stroke-[#60A5FA]"
              strokeWidth="2.2"
            />
          </svg>
          <span className="mt-1.5 text-[11px] font-mono text-[#64748B] dark:text-[#9CA3AF]">
            1 кл. × 1 кл.
          </span>
        </div>
      );
    }

    default:
      return null;
  }
};
