import React, { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

export interface ThinkingFlowGate {
  id: string;
  passed: boolean;
  detail?: string;
}

interface ThinkingFlowVisualizerProps {
  gates: ThinkingFlowGate[];
  score?: number | null;
  checksum?: string;
}

type NodeStatus = 'pass' | 'fail' | 'pending';

const STAGES: Array<{
  key: string;
  gateIds: string[];
  ru: string;
  mn: string;
  en: string;
}> = [
  { key: 'hyp', gateIds: ['hypothesis_claim'], ru: 'Гипотеза', mn: 'Таамаг', en: 'Hypothesis' },
  {
    key: 'form',
    gateIds: ['formula_syntax', 'data_fit', 'holdout_fit'],
    ru: 'Формула и опыты',
    mn: 'Томьёо ба өгөгдөл',
    en: 'Formula & Data',
  },
  {
    key: 'si',
    gateIds: ['si_or_induction'],
    ru: 'СИ / Индукция',
    mn: 'СИ / Индукц',
    en: 'SI / Induction',
  },
  {
    key: 'proof',
    gateIds: ['proof_steps'],
    ru: 'Доказательство',
    mn: 'Баталгаа',
    en: 'Proof Audit',
  },
  {
    key: 'fals',
    gateIds: ['falsification'],
    ru: 'Опровержение',
    mn: 'Няцаалт',
    en: 'Falsification',
  },
  {
    key: 'deck',
    gateIds: ['presentation_deck'],
    ru: 'Презентация',
    mn: 'Презентаци',
    en: 'Defense Deck',
  },
];

function resolveStatus(gates: ThinkingFlowGate[], gateIds: string[]): NodeStatus {
  const matched = gates.filter((g) => gateIds.includes(g.id));
  if (matched.length === 0) return 'pending';
  return matched.every((g) => g.passed) ? 'pass' : 'fail';
}

export const ThinkingFlowVisualizer: React.FC<ThinkingFlowVisualizerProps> = ({
  gates,
  score,
  checksum,
}) => {
  const { language, tr } = useLanguage();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const labelOf = (s: (typeof STAGES)[number]) =>
    language === 'mn' ? s.mn : language === 'en' ? s.en : s.ru;

  const activeStage = STAGES.find((s) => s.key === selectedKey) ?? null;
  const activeGates = activeStage ? gates.filter((g) => activeStage.gateIds.includes(g.id)) : [];

  return (
    <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
          {tr(
            'Цепочка мышления (нажми на этап для разбора)',
            'Сэтгэлгээний гинжин зураглал (дарж харах)',
            'Thinking Chain (click any stage to inspect)'
          )}
        </span>
        <span className="text-[#64748B]">
          {score !== undefined && score !== null ? `${score}/100` : tr('Ожидает проверки', 'Шалгалт хүлээж байна', 'Pending')}
          {checksum ? ` · ${checksum}` : ''}
        </span>
      </div>

      <svg viewBox="0 0 660 88" className="w-full h-auto" role="img" aria-label="Scientific reasoning pipeline">
        {STAGES.map((stage, idx) => {
          const x = 6 + idx * 110;
          const status = resolveStatus(gates, stage.gateIds);
          const isSelected = selectedKey === stage.key;
          const fill =
            status === 'pass'
              ? '#10B981'
              : status === 'fail'
              ? '#F43F5E'
              : '#64748B';
          const bgFill =
            status === 'pass'
              ? 'rgba(16,185,129,0.12)'
              : status === 'fail'
              ? 'rgba(244,63,94,0.12)'
              : 'rgba(100,116,139,0.10)';

          return (
            <g
              key={stage.key}
              onClick={() => setSelectedKey((prev) => (prev === stage.key ? null : stage.key))}
              style={{ cursor: 'pointer' }}
            >
              {idx < STAGES.length - 1 && (
                <line
                  x1={x + 98}
                  y1={44}
                  x2={x + 110}
                  y2={44}
                  stroke={fill}
                  strokeWidth="2"
                  strokeOpacity={status === 'pending' ? 0.35 : 0.85}
                />
              )}
              <rect
                x={x}
                y={16}
                width={98}
                height={56}
                rx={10}
                fill={bgFill}
                stroke={fill}
                strokeWidth={isSelected ? '2.8' : '1.5'}
              />
              <circle cx={x + 16} cy={32} r={5} fill={fill} />
              <text
                x={x + 26}
                y={35}
                fill={fill}
                fontSize="9"
                fontFamily="ui-monospace, monospace"
                fontWeight="700"
              >
                {status === 'pass' ? 'PASS' : status === 'fail' ? 'FIX' : `0${idx + 1}`}
              </text>
              <text
                x={x + 10}
                y={56}
                fontSize="10"
                fontWeight="600"
                className="fill-[#0F172A] dark:fill-[#F4F1EA]"
              >
                {labelOf(stage)}
              </text>
            </g>
          );
        })}
      </svg>

      {activeStage && (
        <div className="p-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] font-mono space-y-1">
          <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">{labelOf(activeStage)}</div>
          {activeGates.length === 0 ? (
            <div className="text-[#64748B]">
              {tr('Этот этап не требуется для текущего режима.', 'Энэ горимд шаардлагагүй.', 'Not applicable for this mission mode.')}
            </div>
          ) : (
            activeGates.map((g) => (
              <div
                key={g.id}
                className={g.passed ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}
              >
                {g.passed ? '✓' : '✗'} {g.detail || g.id}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
