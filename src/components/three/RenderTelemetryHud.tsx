import React, { useEffect, useState } from 'react';
import { Activity, ChevronDown, ChevronUp, Cpu, SlidersHorizontal } from 'lucide-react';
import {
  getRenderTelemetry,
  setGlobalQualityOverride,
  subscribeRenderTelemetry,
  type RenderTelemetrySnapshot,
} from '../../three/RenderKernel.ts';
import type { QualityOverride } from '../../three/qualityGovernor.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface RenderTelemetryHudProps {
  className?: string;
}

const QUALITY_OPTIONS: Array<{ id: QualityOverride; label: string }> = [
  { id: 'auto', label: 'AUTO' },
  { id: 'high', label: 'HIGH' },
  { id: 'medium', label: 'MED' },
  { id: 'low', label: 'LOW' },
];

/**
 * Compact 3D RenderKernel telemetry & adaptive quality HUD.
 * Intentionally avoids backdrop-filter/blur over WebGL canvases and uses
 * static typography without pulsating dots.
 */
export const RenderTelemetryHud: React.FC<RenderTelemetryHudProps> = ({ className = '' }) => {
  const { tr } = useLanguage();
  const [snap, setSnap] = useState<RenderTelemetrySnapshot>(() => getRenderTelemetry());
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    return subscribeRenderTelemetry(setSnap);
  }, []);

  const tierTone =
    snap.contextLost
      ? 'text-rose-300 border-rose-500/40'
      : snap.tier === 'high'
      ? 'text-emerald-300 border-emerald-500/35'
      : snap.tier === 'medium'
      ? 'text-amber-300 border-amber-500/35'
      : 'text-sky-300 border-sky-500/35';

  return (
    <div
      className={`select-none rounded-lg border border-slate-700/90 bg-[#0B1019]/92 text-[10px] font-mono text-slate-200 ${className}`}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-2.5 py-1.5 flex items-center gap-2 hover:bg-slate-800/70 rounded-lg transition-colors cursor-pointer"
        aria-expanded={expanded}
        aria-label={tr('Телеметрия 3D-рендера', '3D рендер телеметр', '3D render telemetry')}
      >
        <Activity className="w-3 h-3 text-emerald-400 shrink-0" />
        <span className="tabular-nums font-semibold text-white">
          {snap.fps > 0 ? `${snap.fps} FPS` : '-- FPS'}
        </span>
        <span className={`px-1.5 py-0.5 rounded border uppercase text-[9px] leading-none ${tierTone}`}>
          {snap.contextLost ? 'LOST' : snap.tier}
        </span>
        {expanded ? (
          <ChevronUp className="w-3 h-3 text-slate-400 ml-0.5" />
        ) : (
          <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
        )}
      </button>

      {expanded && (
        <div className="px-2.5 pb-2.5 pt-1 border-t border-slate-800 space-y-2 min-w-[224px]">
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] tabular-nums">
            <div className="text-slate-400">{tr('Кадр (avg/p95)', 'Фрейм (avg/p95)', 'Frame (avg/p95)')}</div>
            <div className="text-right text-slate-100">
              {snap.avgFrameMs.toFixed(1)} / {snap.p95FrameMs.toFixed(1)} ms
            </div>

            <div className="text-slate-400">Draw calls</div>
            <div className="text-right text-slate-100">{snap.drawCalls}</div>

            <div className="text-slate-400">{tr('Треугольники', 'Гурвалжин', 'Triangles')}</div>
            <div className="text-right text-slate-100">{snap.triangles.toLocaleString()}</div>

            <div className="text-slate-400">DPR / Shadows</div>
            <div className="text-right text-slate-100">
              {snap.pixelRatio}× · {snap.shadowsEnabled ? 'ON' : 'OFF'}
            </div>

            <div className="text-slate-400">Backend</div>
            <div className="text-right text-slate-100 uppercase">
              {snap.backend}
              {snap.webgpuSupported ? ' · WebGPU OK' : ''}
            </div>

            <div className="text-slate-400">Memory</div>
            <div className="text-right text-slate-100">
              {snap.geometries}G / {snap.textures}T
            </div>
          </div>

          <div className="pt-1.5 border-t border-slate-800 space-y-1">
            <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-wider text-slate-400">
              <SlidersHorizontal className="w-2.5 h-2.5" />
              <span>{tr('Качество рендера', 'Рендер чанар', 'Render quality')}</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {QUALITY_OPTIONS.map((opt) => {
                const active = snap.override === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGlobalQualityOverride(opt.id)}
                    className={`py-1 rounded border text-[9px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[9px] text-slate-500 truncate" title={snap.gpuName}>
            <Cpu className="w-2.5 h-2.5 shrink-0" />
            <span className="truncate">
              {snap.isSoftwareGl ? 'Software GL · ' : ''}
              {snap.gpuName}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
