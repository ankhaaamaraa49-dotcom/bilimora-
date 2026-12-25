import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Play, Pause, RotateCcw } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface RealityLabPanelProps {
  onNavigate?: (sectionId: string) => void;
  onDomainUsed?: (domain: string) => void;
}

type RealityDomain = 'gravity' | 'electricity' | 'optics' | 'mechanics' | 'chemistry' | 'astronomy';

export const RealityLabPanel: React.FC<RealityLabPanelProps> = ({ onNavigate, onDomainUsed }) => {
  const { tr } = useLanguage();
  const [domain, setDomain] = useState<RealityDomain>('gravity');
  const [playing, setPlaying] = useState<boolean>(true);
  const [simTime, setSimTime] = useState<number>(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Parameters
  const [mass, setMass] = useState(10);
  const [height, setHeight] = useState(25);
  const [gravityG, setGravityG] = useState(9.81);

  const [voltage, setVoltage] = useState(12);
  const [resistance, setResistance] = useState(6);

  const [n1, setN1] = useState(1.0);
  const [n2, setN2] = useState(1.5);
  const [angleInc, setAngleInc] = useState(38);

  const [launchV, setLaunchV] = useState(22);
  const [launchDeg, setLaunchDeg] = useState(45);

  const [tempC, setTempC] = useState(30);
  const [catalyst, setCatalyst] = useState(false);

  const [semiMajorAu, setSemiMajorAu] = useState(1.0);

  useEffect(() => {
    onDomainUsed?.(domain);
  }, [domain, onDomainUsed]);

  // Continuous lightweight animation clock
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setSimTime((t) => (t + dt) % 1000);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, domain]);

  // Physics calculations
  const fallTimeTotal = Math.sqrt((2 * height) / Math.max(0.5, gravityG));
  const tFall = simTime % (fallTimeTotal + 0.6);
  const tClamped = Math.min(tFall, fallTimeTotal);
  const curY = Math.max(0, height - 0.5 * gravityG * tClamped * tClamped);
  const curV = gravityG * tClamped;
  const totalE = mass * gravityG * height;
  const ep = mass * gravityG * curY;
  const ek = 0.5 * mass * curV * curV;

  const current = voltage / Math.max(0.5, resistance);
  const power = voltage * current;

  const incRad = (angleInc * Math.PI) / 180;
  const sinRef = (n1 / n2) * Math.sin(incRad);
  const totalReflection = Math.abs(sinRef) > 1;
  const refDeg = totalReflection ? 0 : (Math.asin(sinRef) * 180) / Math.PI;
  const critDeg = n1 > n2 ? (Math.asin(n2 / n1) * 180) / Math.PI : null;

  const launchRad = (launchDeg * Math.PI) / 180;
  const flightT = (2 * launchV * Math.sin(launchRad)) / 9.81;
  const rangeM = (launchV * launchV * Math.sin(2 * launchRad)) / 9.81;
  const maxH = (launchV * launchV * Math.pow(Math.sin(launchRad), 2)) / (2 * 9.81);
  const projT = simTime % Math.max(0.5, flightT + 0.5);
  const projTClamped = Math.min(projT, flightT);

  const ea = catalyst ? 42000 : 56000;
  const rateRel = Math.exp(-ea / (8.314 * (tempC + 273.15))) / Math.exp(-56000 / (8.314 * 298.15));

  const orbitalPeriodYr = Math.pow(semiMajorAu, 1.5);
  const orbitalSpeedKmS = 29.78 / Math.sqrt(Math.max(0.1, semiMajorAu));

  // Chemistry animated particle canvas
  useEffect(() => {
    if (domain !== 'chemistry') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const speedFactor = 0.6 + (tempC / 100) * 2.2;
    const count = 26;
    for (let i = 0; i < count; i++) {
      const seedX = (i * 73) % 100;
      const seedY = (i * 41) % 100;
      const vx = Math.cos(i * 1.7) * speedFactor * 48;
      const vy = Math.sin(i * 2.3) * speedFactor * 42;
      const rawX = (seedX * 3.8 + simTime * vx) % (w * 2);
      const rawY = (seedY * 1.8 + simTime * vy) % (h * 2);
      const x = Math.abs(rawX > w ? w * 2 - rawX : rawX);
      const y = Math.abs(rawY > h ? h * 2 - rawY : rawY);
      const isProduct = catalyst ? i % 2 === 0 : i % 4 === 0;
      ctx.beginPath();
      ctx.arc(Math.max(8, Math.min(w - 8, x)), Math.max(8, Math.min(h - 8, y)), isProduct ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = isProduct ? '#059669' : '#1D4ED8';
      ctx.fill();
    }
  }, [domain, simTime, tempC, catalyst]);

  const tabs: Array<{ id: RealityDomain; label: string }> = [
    { id: 'gravity', label: tr('Гравитация', 'Таталцал', 'Gravity') },
    { id: 'electricity', label: tr('Электричество', 'Цахилгаан', 'Electricity') },
    { id: 'optics', label: tr('Оптика', 'Оптик', 'Optics') },
    { id: 'mechanics', label: tr('Механика', 'Механик', 'Mechanics') },
    { id: 'chemistry', label: tr('Химия', 'Хими', 'Chemistry') },
    { id: 'astronomy', label: tr('Астрономия', 'Одон орон', 'Astronomy') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E2E8F0] dark:border-[#262A33]">
        <div>
          <p className="text-xs font-mono text-[#64748B] dark:text-[#848077] mb-1">
            {tr('Приоритет 06 · 6 живых анимированных симуляторов', 'Эрэмбэ 06 · Амьд хөдөлгөөнт 6 симулятор', 'Priority 06 · 6 live animated physics & chemistry sandboxes')}
          </p>
          <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
            Reality Lab
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? tr('Пауза', 'Зогсоох', 'Pause') : tr('Старт', 'Эхлүүлэх', 'Play')}</span>
          </button>
          <button
            type="button"
            onClick={() => setSimTime(0)}
            className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{tr('Сброс', 'Дахин', 'Reset')}</span>
          </button>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('lab-3d')}
              className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{tr('3D Лаб', '3D Лаб', '3D Lab')}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Domain selector */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setDomain(tab.id);
              setSimTime(0);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              domain === tab.id
                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Live animated stage */}
        <div className="lg:col-span-7 p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] flex flex-col justify-between gap-4">
          {domain === 'gravity' && (
            <>
              <div className="flex justify-between text-xs font-mono text-[#64748B] dark:text-[#848077]">
                <span>h(t) = h₀ − ½gt²</span>
                <span className="tabular-nums">t = {tClamped.toFixed(2)} / {fallTimeTotal.toFixed(2)} s</span>
              </div>
              <div className="grid grid-cols-12 gap-4 items-center">
                <svg viewBox="0 0 220 200" className="col-span-7 w-full h-48">
                  <line x1="40" y1="16" x2="40" y2="180" stroke="#94A3B8" strokeWidth="1.2" />
                  <line x1="20" y1="180" x2="200" y2="180" stroke="#64748B" strokeWidth="2" />
                  {[0, 0.25, 0.5, 0.75, 1].map((f) => (
                    <g key={f}>
                      <line x1="34" y1={16 + f * 164} x2="40" y2={16 + f * 164} stroke="#94A3B8" />
                      <text x="30" y={20 + f * 164} textAnchor="end" className="fill-[#64748B] text-[9px] font-mono tabular-nums">
                        {Math.round(height * (1 - f))}m
                      </text>
                    </g>
                  ))}
                  {(() => {
                    const yPx = 16 + ((height - curY) / Math.max(1, height)) * 156;
                    const arrowLen = Math.min(48, curV * 1.4);
                    return (
                      <>
                        <circle cx="120" cy={yPx} r="10" fill="#1D4ED8" />
                        <line x1="120" y1={yPx + 10} x2="120" y2={yPx + 10 + arrowLen} stroke="#DC2626" strokeWidth="2.5" />
                      </>
                    );
                  })()}
                </svg>
                <div className="col-span-5 space-y-3 text-xs font-mono tabular-nums">
                  <div>
                    <div className="flex justify-between text-[#64748B]"><span>Ep</span><span>{(ep / 1000).toFixed(2)} kJ</span></div>
                    <div className="h-2 rounded bg-[#E2E8F0] dark:bg-[#1E232B] overflow-hidden mt-1">
                      <div className="h-full bg-[#1D4ED8]" style={{ width: `${(ep / Math.max(1, totalE)) * 100}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[#64748B]"><span>Ek</span><span>{(ek / 1000).toFixed(2)} kJ</span></div>
                    <div className="h-2 rounded bg-[#E2E8F0] dark:bg-[#1E232B] overflow-hidden mt-1">
                      <div className="h-full bg-[#059669]" style={{ width: `${(ek / Math.max(1, totalE)) * 100}%` }} />
                    </div>
                  </div>
                  <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] text-[#0F172A] dark:text-[#F4F1EA]">
                    v = <strong>{curV.toFixed(1)} m/s</strong><br />
                    Ep+Ek = <strong>{(totalE / 1000).toFixed(2)} kJ</strong>
                  </div>
                </div>
              </div>
            </>
          )}

          {domain === 'electricity' && (
            <>
              <div className="flex justify-between text-xs font-mono text-[#64748B] dark:text-[#848077]">
                <span>I = U / R · P = U · I</span>
                <span className="tabular-nums">{current.toFixed(2)} A · {power.toFixed(1)} W</span>
              </div>
              <svg viewBox="0 0 380 180" className="w-full h-48">
                <rect x="45" y="30" width="290" height="120" rx="14" fill="none" stroke="#64748B" strokeWidth="3" />
                {/* Battery */}
                <rect x="28" y="68" width="34" height="44" rx="4" fill="#1D4ED8" />
                <text x="45" y="94" textAnchor="middle" className="fill-white text-[10px] font-mono font-bold">{voltage}V</text>
                {/* Resistor / Lamp */}
                <circle cx="335" cy="90" r={16 + Math.min(18, power / 8)} fill="#F59E0B" opacity={Math.min(0.65, 0.1 + power / 140)} />
                <circle cx="335" cy="90" r="14" fill="#0F172A" stroke="#F59E0B" strokeWidth="2.5" />
                <text x="335" y="94" textAnchor="middle" className="fill-amber-300 text-[9px] font-mono">{resistance}Ω</text>
                {/* Animated electrons */}
                {Array.from({ length: 12 }, (_, i) => {
                  const perim = 820;
                  const dist = ((i / 12) * perim + simTime * current * 45) % perim;
                  let cx: number;
                  let cy: number;
                  if (dist < 290) {
                    cx = 45 + dist;
                    cy = 30;
                  } else if (dist < 410) {
                    cx = 335;
                    cy = 30 + (dist - 290);
                  } else if (dist < 700) {
                    cx = 335 - (dist - 410);
                    cy = 150;
                  } else {
                    cx = 45;
                    cy = 150 - (dist - 700);
                  }
                  return <circle key={i} cx={cx} cy={cy} r="4" fill="#38BDF8" />;
                })}
              </svg>
              <div className="text-xs text-[#475569] dark:text-[#B8B3A8]">
                {tr('Скорость движения зарядов пропорциональна силе тока I, а ореол лампы — мощности P.', 'Цэнэгийн хурд нь гүйдэл I-тэй, чийдэнгийн гэрэл нь чадал P-тэй пропорциональ.', 'Electron drift speed scales with current I; lamp halo brightness scales with power P.')}
              </div>
            </>
          )}

          {domain === 'optics' && (
            <div className="space-y-3">
              <div className="flex justify-between text-xs font-mono text-[#64748B] dark:text-[#848077]">
                <span>n₁·sin(θ₁) = n₂·sin(θ₂)</span>
                {critDeg !== null && <span>θc = {critDeg.toFixed(1)}°</span>}
              </div>
              <svg viewBox="0 0 380 200" className="w-full h-52">
                <rect x="0" y="100" width="380" height="100" className="fill-blue-500/12 dark:fill-blue-400/12" />
                <line x1="0" y1="100" x2="380" y2="100" stroke="#64748B" strokeWidth="1.5" />
                <line x1="190" y1="10" x2="190" y2="190" stroke="#94A3B8" strokeDasharray="4 4" strokeWidth="1" />
                <text x="12" y="24" className="fill-[#64748B] text-[10px] font-mono">n₁ = {n1.toFixed(2)}</text>
                <text x="12" y="186" className="fill-[#64748B] text-[10px] font-mono">n₂ = {n2.toFixed(2)}</text>
                <line x1={190 - Math.sin(incRad) * 95} y1={100 - Math.cos(incRad) * 95} x2="190" y2="100" stroke="#1D4ED8" strokeWidth="3" />
                <line x1={190 + Math.sin(incRad) * 95} y1={100 - Math.cos(incRad) * 95} x2="190" y2="100" stroke="#DC2626" strokeWidth="1.5" strokeDasharray={totalReflection ? undefined : '4 3'} opacity={totalReflection ? 1 : 0.45} />
                {!totalReflection && (
                  <line x1="190" y1="100" x2={190 + Math.sin((refDeg * Math.PI) / 180) * 95} y2={100 + Math.cos((refDeg * Math.PI) / 180) * 95} stroke="#059669" strokeWidth="3" />
                )}
              </svg>
              <div className="font-mono text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                {totalReflection
                  ? tr('Полное внутреннее отражение!', 'Бүрэн дотоод ойлт!', 'Total internal reflection!')
                  : `θ₁ = ${angleInc}°  →  θ₂ = ${refDeg.toFixed(1)}°`}
              </div>
            </div>
          )}

          {domain === 'mechanics' && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-mono text-[#64748B] dark:text-[#848077]">
                <span>R = v₀²sin(2α)/g · H = v₀²sin²(α)/2g</span>
                <span className="tabular-nums">t = {projTClamped.toFixed(2)}s</span>
              </div>
              <svg viewBox="0 0 380 185" className="w-full h-48">
                <line x1="18" y1="160" x2="362" y2="160" stroke="#64748B" strokeWidth="1.5" />
                {(() => {
                  const maxScaleR = Math.max(100, (launchV * launchV) / 9.81 * 1.05);
                  const scaleX = 330 / maxScaleR;
                  const scaleY = 130 / Math.max(20, (launchV * launchV) / (2 * 9.81) * 1.1);
                  const ghostPath = Array.from({ length: 28 }, (_, i) => {
                    const f = i / 27;
                    const optR = (launchV * launchV) / 9.81;
                    const optH = optR / 4;
                    return `${i === 0 ? 'M' : 'L'} ${(18 + f * optR * scaleX).toFixed(1)} ${(160 - 4 * f * (1 - f) * optH * scaleY).toFixed(1)}`;
                  }).join(' ');
                  const activePath = Array.from({ length: 28 }, (_, i) => {
                    const f = i / 27;
                    return `${i === 0 ? 'M' : 'L'} ${(18 + f * rangeM * scaleX).toFixed(1)} ${(160 - 4 * f * (1 - f) * maxH * scaleY).toFixed(1)}`;
                  }).join(' ');
                  const px = 18 + launchV * Math.cos(launchRad) * projTClamped * scaleX;
                  const py = 160 - Math.max(0, launchV * Math.sin(launchRad) * projTClamped - 0.5 * 9.81 * projTClamped * projTClamped) * scaleY;
                  return (
                    <>
                      <path d={ghostPath} fill="none" stroke="#94A3B8" strokeWidth="1.4" strokeDasharray="4 4" />
                      <path d={activePath} fill="none" stroke="#1D4ED8" strokeWidth="2.5" />
                      <circle cx={px} cy={py} r="6" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.5" />
                    </>
                  );
                })()}
              </svg>
              <div className="flex flex-wrap gap-6 font-mono text-xs tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
                <span>R = <strong className="text-[#1D4ED8] dark:text-[#60A5FA]">{rangeM.toFixed(1)} m</strong></span>
                <span>H = <strong>{maxH.toFixed(1)} m</strong></span>
                <span className="text-[#64748B]">-- 45° {tr('оптимум', 'оновчтой', 'optimal')}</span>
              </div>
            </div>
          )}

          {domain === 'chemistry' && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-mono text-[#64748B] dark:text-[#848077]">
                <span>k(T) = A · exp(−Eₐ / RT)</span>
                <span className="tabular-nums text-[#059669]">{rateRel >= 100 ? rateRel.toExponential(2) : rateRel.toFixed(2)}×</span>
              </div>
              <canvas ref={canvasRef} width={420} height={180} className="w-full h-44 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418]" />
              <div className="flex justify-between text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                <span>● {tr('Реагенты', 'Урвалд орох', 'Reactants')}</span>
                <span className="text-[#059669]">● {tr('Продукт', 'Бүтээгдэхүүн', 'Product')}</span>
                <span>Eₐ = {(ea / 1000).toFixed(0)} kJ/mol</span>
              </div>
            </div>
          )}

          {domain === 'astronomy' && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-mono text-[#64748B] dark:text-[#848077]">
                <span>T² = a³ · v = 29.78 / √a</span>
                <span className="tabular-nums">{semiMajorAu.toFixed(2)} AU</span>
              </div>
              <svg viewBox="0 0 380 190" className="w-full h-48">
                {/* Earth reference orbit */}
                <circle cx="190" cy="95" r="32" fill="none" stroke="#94A3B8" strokeDasharray="3 3" strokeWidth="1" />
                {(() => {
                  const r = Math.min(82, Math.max(18, 22 + Math.sqrt(semiMajorAu) * 20));
                  const omega = 1.6 / Math.max(0.25, orbitalPeriodYr);
                  const ang = simTime * omega;
                  const px = 190 + Math.cos(ang) * r;
                  const py = 95 + Math.sin(ang) * r * 0.78;
                  return (
                    <>
                      <ellipse cx="190" cy="95" rx={r} ry={r * 0.78} fill="none" stroke="#1D4ED8" strokeWidth="1.8" />
                      <circle cx="190" cy="95" r="10" fill="#F59E0B" />
                      <circle cx={px} cy={py} r="6" fill="#06B6D4" stroke="#FFFFFF" strokeWidth="1.5" />
                    </>
                  );
                })()}
              </svg>
              <div className="flex gap-8 font-mono text-xs tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
                <span>T = <strong className="text-[#1D4ED8] dark:text-[#60A5FA]">{orbitalPeriodYr.toFixed(2)} yr</strong></span>
                <span>v = <strong>{orbitalSpeedKmS.toFixed(2)} km/s</strong></span>
                <span className="text-[#64748B]">-- Earth (1 AU)</span>
              </div>
            </div>
          )}
        </div>

        {/* Parameter Deck */}
        <div className="lg:col-span-5 p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-5">
          {domain === 'gravity' && (
            <>
              <SliderRow label={tr('Масса m', 'Масс m', 'Mass m')} value={mass} min={1} max={100} step={1} unit="kg" onChange={setMass} />
              <SliderRow label={tr('Высота h₀', 'Өндөр h₀', 'Height h₀')} value={height} min={5} max={100} step={1} unit="m" onChange={setHeight} />
              <SliderRow label={tr('Ускорение g', 'Хурдатгал g', 'Gravity g')} value={gravityG} min={1.62} max={24.8} step={0.1} unit="m/s²" onChange={setGravityG} />
              <div className="flex flex-wrap gap-2 pt-2">
                {[{ l: tr('Луна', 'Сар', 'Moon'), g: 1.62 }, { l: tr('Марс', 'Ангараг', 'Mars'), g: 3.72 }, { l: tr('Земля', 'Дэлхий', 'Earth'), g: 9.81 }, { l: tr('Юпитер', 'Бархасбадь', 'Jupiter'), g: 24.8 }].map((p) => (
                  <button key={p.l} type="button" onClick={() => setGravityG(p.g)} className="px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] text-xs cursor-pointer text-[#0F172A] dark:text-[#F4F1EA]">
                    {p.l}
                  </button>
                ))}
              </div>
            </>
          )}
          {domain === 'electricity' && (
            <>
              <SliderRow label={tr('Напряжение U', 'Хүчдэл U', 'Voltage U')} value={voltage} min={1} max={48} step={1} unit="V" onChange={setVoltage} />
              <SliderRow label={tr('Сопротивление R', 'Эсэргүүцэл R', 'Resistance R')} value={resistance} min={1} max={40} step={1} unit="Ω" onChange={setResistance} />
            </>
          )}
          {domain === 'optics' && (
            <>
              <SliderRow label={tr('Среда 1 (n₁)', 'Орчин 1 (n₁)', 'Medium 1 (n₁)')} value={n1} min={1.0} max={2.4} step={0.05} unit="" onChange={setN1} />
              <SliderRow label={tr('Среда 2 (n₂)', 'Орчин 2 (n₂)', 'Medium 2 (n₂)')} value={n2} min={1.0} max={2.4} step={0.05} unit="" onChange={setN2} />
              <SliderRow label={tr('Угол падения θ₁', 'Тусгалын өнцөг θ₁', 'Incidence angle θ₁')} value={angleInc} min={0} max={85} step={1} unit="°" onChange={setAngleInc} />
            </>
          )}
          {domain === 'mechanics' && (
            <>
              <SliderRow label={tr('Начальная скорость v₀', 'Анхны хурд v₀', 'Launch speed v₀')} value={launchV} min={8} max={40} step={1} unit="m/s" onChange={setLaunchV} />
              <SliderRow label={tr('Угол броска α', 'Шидэх өнцөг α', 'Launch angle α')} value={launchDeg} min={10} max={80} step={1} unit="°" onChange={setLaunchDeg} />
            </>
          )}
          {domain === 'chemistry' && (
            <>
              <SliderRow label={tr('Температура T', 'Температур T', 'Temperature T')} value={tempC} min={0} max={100} step={1} unit="°C" onChange={setTempC} />
              <label className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] cursor-pointer pt-2">
                <input type="checkbox" checked={catalyst} onChange={(e) => setCatalyst(e.target.checked)} className="accent-[#1D4ED8]" />
                <span>{tr('Добавить катализатор (−14 кДж/моль)', 'Катализатор нэмэх (−14 кЖ/моль)', 'Add catalyst (−14 kJ/mol)')}</span>
              </label>
            </>
          )}
          {domain === 'astronomy' && (
            <>
              <SliderRow label={tr('Большая полуось a', 'Их хагас тэнхлэг a', 'Semi-major axis a')} value={semiMajorAu} min={0.39} max={9.5} step={0.05} unit="AU" onChange={setSemiMajorAu} />
              <div className="flex flex-wrap gap-2 pt-2">
                {[{ l: tr('Меркурий', 'Буд', 'Mercury'), a: 0.39 }, { l: tr('Земля', 'Дэлхий', 'Earth'), a: 1.0 }, { l: tr('Марс', 'Ангараг', 'Mars'), a: 1.52 }, { l: tr('Юпитер', 'Бархасбадь', 'Jupiter'), a: 5.2 }].map((p) => (
                  <button key={p.l} type="button" onClick={() => setSemiMajorAu(p.a)} className="px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] text-xs cursor-pointer text-[#0F172A] dark:text-[#F4F1EA]">
                    {p.l}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const SliderRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, step, unit, onChange }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <span className="font-medium text-[#0F172A] dark:text-[#F4F1EA]">{label}</span>
      <span className="font-mono font-bold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
        {value} {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-[#1D4ED8] cursor-pointer"
    />
  </div>
);
