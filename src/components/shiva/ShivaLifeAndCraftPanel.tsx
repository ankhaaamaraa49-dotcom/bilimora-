import React, { useState } from 'react';
import {
  Crosshair,
  FlaskConical,
  Hammer,
  HeartPulse,
  Package,
  Shield,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  SHIVA_RECIPES,
  canCraftRecipe,
  getInventoryWeight,
  getItemQuantity,
} from '../../simulation/shivaCraftingEngine.ts';
import { getDayPhase, getDayPhaseLabel } from '../../simulation/shivaLifeEngine.ts';
import type {
  ShivaExperimentRecord,
  ShivaInfectionState,
  ShivaPersistedState,
} from '../../types/shiva.ts';

interface ShivaLifeAndCraftPanelProps {
  state: ShivaPersistedState;
  onCraftRecipe: (recipeId: string) => { ok: boolean; message: string };
  onConsumeOrHeal: (kind: 'berries' | 'cooked_meat' | 'raw_meat' | 'heal') => string;
  onRunExperiment: (hypothesis: string, ingredients: string[]) => Promise<ShivaExperimentRecord>;
}

const NEED_SPECS: Array<{
  key: keyof NonNullable<ShivaPersistedState['needs']>;
  label: string;
  color: string;
}> = [
  { key: 'hunger', label: 'Голод (сытость)', color: '#D97706' },
  { key: 'thirst', label: 'Жажда (гидратация)', color: '#0284C7' },
  { key: 'health', label: 'Здоровье', color: '#059669' },
  { key: 'sleep', label: 'Сон и бодрость', color: '#4F46E5' },
  { key: 'energy', label: 'Энергия', color: '#2563EB' },
  { key: 'hygiene', label: 'Гигиена', color: '#0D9488' },
  { key: 'temperature', label: 'Температура комфорта', color: '#EA580C' },
  { key: 'safety', label: 'Безопасность', color: '#1D4ED8' },
  { key: 'curiosity', label: 'Любознательность', color: '#7C3AED' },
  { key: 'socialNeed', label: 'Социальный контакт', color: '#475569' },
];

const INFECTION_LABELS_RU: Record<ShivaInfectionState['status'], string> = {
  healthy: 'Здоров (инфекций нет)',
  hypothermia: 'Переохлаждение',
  wound_infection: 'Раневая инфекция',
  fever: 'Лихорадка',
  food_poisoning: 'Пищевое отравление',
};

const STRUCTURE_PREREQ_RU: Record<string, string> = {
  campfire: 'Костёр',
  workbench: 'Верстак',
  workshop: 'Мастерская',
  shelter: 'Укрытие',
};

const EXPERIMENT_MATS = [
  { id: 'quartz_crystal', label: 'Кварцевый кристалл' },
  { id: 'iron_ingot', label: 'Железный слиток' },
  { id: 'herb', label: 'Целебная трава' },
  { id: 'berries', label: 'Лесные ягоды' },
  { id: 'wood', label: 'Древесина' },
  { id: 'stone', label: 'Камень' },
];

const TECH_STAGE_NAMES: Record<number, string> = {
  1: 'Камень и дерево',
  2: 'Металлургия',
  3: 'Инженерный импульс',
  4: 'Автономная база',
};

export const ShivaLifeAndCraftPanel: React.FC<ShivaLifeAndCraftPanelProps> = ({
  state,
  onCraftRecipe,
  onConsumeOrHeal,
  onRunExperiment,
}) => {
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [recipeCategoryFilter, setRecipeCategoryFilter] = useState<string>('all');
  const [expHypothesis, setExpHypothesis] = useState(
    'Пьезо-резонатор из кварца и железа создаст стабильный импульсный затвор.'
  );
  const [expIngredients, setExpIngredients] = useState<string[]>(['quartz_crystal', 'iron_ingot']);
  const [expBusy, setExpBusy] = useState(false);

  const needs = state.needs!;
  const infection = state.infection!;
  const inventory = state.inventory || [];
  const equipment = state.equipment!;
  const structures = state.structures || [];
  const experiments = state.experiments || [];
  const dayPhase = getDayPhase(state.environment.timeOfDay);
  const totalWeight = getInventoryWeight(inventory);
  const techStage = state.techStage || 1;

  const handleCraft = (recipeId: string) => {
    const res = onCraftRecipe(recipeId);
    setActionNotice(res.message);
  };

  const handleToggleExpIngredient = (id: string) => {
    setExpIngredients((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 4)
    );
  };

  const handleRunExp = async (e: React.FormEvent) => {
    e.preventDefault();
    setExpBusy(true);
    try {
      const rec = await onRunExperiment(expHypothesis, expIngredients);
      setActionNotice(`${rec.title}: ${rec.actualOutcome}`);
    } finally {
      setExpBusy(false);
    }
  };

  const filteredRecipes = SHIVA_RECIPES.filter(
    (r) => recipeCategoryFilter === 'all' || r.category === recipeCategoryFilter
  );

  return (
    <div className="space-y-6">
      {actionNotice && (
        <div className="px-4 py-3 rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-950/30 text-xs text-slate-900 dark:text-[#F4F1EA] flex items-center justify-between">
          <span className="font-medium">{actionNotice}</span>
          <button
            onClick={() => setActionNotice(null)}
            className="text-blue-700 dark:text-[#60A5FA] hover:text-blue-900 font-semibold cursor-pointer ml-4 whitespace-nowrap"
          >
            Закрыть
          </button>
        </div>
      )}

      {/* 1. LIFE NEEDS, HEALTH & EQUIPPED GEAR */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#262A33] pb-3.5">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-[#F4F1EA]">
                  Биологические и жизненные параметры Арчи
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#848077] mt-0.5">
                  Программное моделирование 10 показателей жизнедеятельности в реальном времени.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-700 dark:text-[#B8B3A8] font-medium">
                День {state.environment.dayCount || 1} · {getDayPhaseLabel(dayPhase)}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-x-7 gap-y-3.5">
              {NEED_SPECS.map((n) => {
                const val = Math.round(needs[n.key]);
                const isDanger =
                  val < 30 && n.key !== 'curiosity' && n.key !== 'socialNeed';
                const isWarn =
                  !isDanger && val < 55 && n.key !== 'curiosity' && n.key !== 'socialNeed';
                return (
                  <div key={n.key} className="space-y-1.5 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className={isDanger ? 'text-rose-700 dark:text-rose-400 font-semibold' : 'text-slate-700 dark:text-[#B8B3A8] font-medium'}>
                        {n.label}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-[#F4F1EA] shrink-0">
                        {val}%
                        <span
                          className={`ml-1.5 text-[10px] font-sans font-medium ${
                            isDanger
                              ? 'text-rose-600 dark:text-rose-400'
                              : isWarn
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-400 dark:text-[#64748B]'
                          }`}
                        >
                          {isDanger ? 'Критично' : isWarn ? 'Снижено' : 'Норма'}
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 rounded-sm bg-slate-100 dark:bg-[#1A1D23] overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${val}%`,
                          backgroundColor: isDanger ? '#DC2626' : n.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs">
              <HeartPulse
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  infection.status === 'healthy' ? 'text-emerald-600 dark:text-[#34D399]' : 'text-rose-600 dark:text-rose-400'
                }`}
              />
              <div>
                <div className="font-semibold text-slate-900 dark:text-[#F4F1EA]">
                  Медкарта: {INFECTION_LABELS_RU[infection.status]}
                  {infection.status !== 'healthy' ? ` (${Math.round(infection.severity)}%)` : ''}
                </div>
                <div className="text-slate-500 dark:text-[#848077] mt-0.5">{infection.cause}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <button
                onClick={() => setActionNotice(onConsumeOrHeal('berries'))}
                className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-slate-50 dark:bg-[#171A21] hover:bg-slate-100 dark:hover:bg-[#1A1D23] text-slate-800 dark:text-[#F4F1EA] font-medium cursor-pointer transition-colors"
              >
                Покормить ягодами
              </button>
              <button
                onClick={() => setActionNotice(onConsumeOrHeal('cooked_meat'))}
                className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-slate-50 dark:bg-[#171A21] hover:bg-slate-100 dark:hover:bg-[#1A1D23] text-slate-800 dark:text-[#F4F1EA] font-medium cursor-pointer transition-colors"
              >
                Дать жареное мясо
              </button>
              <button
                onClick={() => setActionNotice(onConsumeOrHeal('heal'))}
                className="px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 text-emerald-800 dark:text-[#34D399] font-semibold cursor-pointer transition-colors"
              >
                Применить лекарство
              </button>
            </div>
          </div>
        </div>

        {/* EQUIPMENT & STRUCTURES */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#262A33] pb-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA] flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-600 dark:text-[#3B82F6]" />
                <span>Экипировка и технологии</span>
              </h3>
              <span className="font-mono text-slate-600 dark:text-[#B8B3A8] tabular-nums">
                Этап {techStage}/4 · {TECH_STAGE_NAMES[techStage] || 'Развитие'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] space-y-1.5">
                <div className="text-slate-500 dark:text-[#848077]">В правой руке</div>
                <div className="font-semibold text-slate-900 dark:text-[#F4F1EA] flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5 text-blue-600 dark:text-[#3B82F6] shrink-0" />
                  <span className="truncate">
                    {equipment.weaponType === 'pistol'
                      ? 'Пистолет «Импульс-1»'
                      : equipment.weaponType === 'crystal_blade'
                      ? 'Стальной клинок'
                      : equipment.weaponType === 'spear'
                      ? 'Охотничье копьё'
                      : equipment.weaponType === 'axe'
                      ? 'Каменный топор'
                      : equipment.weaponType === 'pickaxe'
                      ? 'Каменная кирка'
                      : 'Без инструмента'}
                  </span>
                </div>
                <div className="text-slate-600 dark:text-[#B8B3A8] font-mono tabular-nums pt-0.5">
                  Урон: {equipment.attackDamage}
                  {equipment.weaponType === 'pistol' ? ` · Заряд: ${equipment.ammoCount}` : ''}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] space-y-1.5">
                <div className="text-slate-500 dark:text-[#848077]">Броня и щит</div>
                <div className="font-semibold text-slate-900 dark:text-[#F4F1EA] truncate">
                  {equipment.armorName}
                </div>
                <div className="text-slate-600 dark:text-[#B8B3A8] font-mono tabular-nums pt-0.5">
                  Защита: {equipment.defenseRating} {equipment.shieldEquipped ? '· Щит' : ''}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-3 text-xs flex-1">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#262A33] pb-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA] flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Построенные объекты базы ({structures.length})</span>
              </h3>
            </div>
            {structures.length === 0 ? (
              <p className="text-slate-500 dark:text-[#848077] py-4 leading-relaxed">
                Арчи собирает древесину и камень для первых построек — костра, верстака и укрытия.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#262A33] max-h-44 overflow-y-auto">
                {structures.map((st) => (
                  <div key={st.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-[#F4F1EA] truncate">{st.name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-[#848077]">
                        День постройки: {st.builtAtDay} · Уровень {st.tier}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-600 dark:text-[#B8B3A8] tabular-nums shrink-0">
                      ({st.x}, {st.z}) · {st.hp}/{st.maxHp}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. INVENTORY & CRAFTING WORKBENCH */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#262A33] pb-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA] flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-600 dark:text-[#3B82F6]" />
              <span>Инвентарь ({inventory.length} поз.)</span>
            </h3>
            <span className="font-mono text-xs text-slate-600 dark:text-[#B8B3A8] tabular-nums">
              Масса: {totalWeight} кг
            </span>
          </div>

          {inventory.length === 0 ? (
            <div className="text-xs text-slate-500 dark:text-[#848077] py-8 text-center">Инвентарь пуст.</div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#262A33] max-h-[440px] overflow-y-auto text-xs pr-1">
              {inventory.map((item) => (
                <div key={item.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-[#F4F1EA]">
                      {item.name} ×{item.quantity}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-[#848077] tabular-nums shrink-0">
                      {(item.weightKg * item.quantity).toFixed(2)} кг · {item.durability}/{item.maxDurability}
                    </span>
                  </div>
                  <div className="text-slate-600 dark:text-[#B8B3A8]">{item.purpose}</div>
                  <div className="text-[11px] text-slate-400 dark:text-[#64748B]">
                    Применение: {item.uses.join(' · ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#262A33] pb-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA] flex items-center gap-2">
              <Hammer className="w-4 h-4 text-blue-600 dark:text-[#3B82F6]" />
              <span>Верстак, технологии и постройки</span>
            </h3>
            <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] text-[11px]">
              {[
                { id: 'all', label: 'Все' },
                { id: 'tools', label: 'Инструменты' },
                { id: 'weapons', label: 'Оружие' },
                { id: 'armor', label: 'Броня' },
                { id: 'structures', label: 'База' },
                { id: 'medicine', label: 'Медицина' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setRecipeCategoryFilter(cat.id)}
                  className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer whitespace-nowrap transition-colors ${
                    recipeCategoryFilter === cat.id
                      ? 'bg-white dark:bg-[#1A1D23] text-slate-900 dark:text-[#F4F1EA] shadow-xs'
                      : 'text-slate-600 dark:text-[#848077] hover:text-slate-900 dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#E2E8F0] dark:divide-[#262A33] max-h-[440px] overflow-y-auto text-xs pr-1">
            {filteredRecipes.map((rec) => {
              const check = canCraftRecipe(rec, inventory, structures);
              const reqStructMissing =
                rec.requiresStructure && !structures.some((s) => s.kind === rec.requiresStructure);
              return (
                <div key={rec.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-semibold text-slate-900 dark:text-[#F4F1EA]">{rec.name}</span>
                      <span className="font-mono text-[11px] text-slate-400 dark:text-[#64748B]">
                        Этап {rec.techStage}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-[#B8B3A8] leading-relaxed">{rec.description}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums">
                      {rec.ingredients.map((ing) => {
                        const owned = getItemQuantity(inventory, ing.templateId);
                        const enough = owned >= ing.quantity;
                        return (
                          <span
                            key={ing.templateId}
                            className={enough ? 'text-emerald-700 dark:text-[#34D399] font-medium' : 'text-slate-500 dark:text-[#848077]'}
                          >
                            {ing.name}: {owned}/{ing.quantity}
                          </span>
                        );
                      })}
                      {rec.requiresStructure && (
                        <span className={reqStructMissing ? 'text-amber-700 dark:text-amber-400 font-medium' : 'text-emerald-700 dark:text-[#34D399]'}>
                          · База: {STRUCTURE_PREREQ_RU[rec.requiresStructure] || rec.requiresStructure}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => handleCraft(rec.id)}
                    disabled={!check.ok}
                    title={check.reason || 'Создать'}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold shrink-0 transition-colors whitespace-nowrap ${
                      check.ok
                        ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                        : 'bg-slate-100 dark:bg-[#1A1D23] text-slate-400 dark:text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    {check.ok ? 'Создать' : 'Недостаточно'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. OPEN SCIENTIFIC EXPERIMENTATION LAB */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#262A33] pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA] flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-blue-600 dark:text-[#3B82F6]" />
              <span>Открытая лаборатория экспериментов и гипотез</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#848077] mt-0.5">
              Комбинируйте материалы и проверяйте гипотезы — Арчи фиксирует как открытия, так и неудачи.
            </p>
          </div>
        </div>

        <form onSubmit={handleRunExp} className="grid lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-7 space-y-2.5">
            <label className="block font-medium text-slate-700 dark:text-[#B8B3A8]">Формулировка гипотезы</label>
            <input
              type="text"
              value={expHypothesis}
              onChange={(e) => setExpHypothesis(e.target.value)}
              className="w-full bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg px-3.5 py-2.5 text-slate-900 dark:text-[#F4F1EA] focus:bg-white dark:focus:bg-[#121418] focus:outline-none focus:border-blue-600"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {EXPERIMENT_MATS.map((m) => {
                const selected = expIngredients.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleToggleExpIngredient(m.id)}
                    className={`px-3 py-1.5 rounded-lg border cursor-pointer transition-colors ${
                      selected
                        ? 'border-blue-600 dark:border-[#3B82F6] bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-[#60A5FA] font-semibold'
                        : 'border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#171A21] text-slate-600 dark:text-[#B8B3A8] hover:text-slate-900 dark:hover:text-[#F4F1EA]'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-3 bg-slate-50/70 dark:bg-[#171A21] rounded-xl border border-[#E2E8F0] dark:border-[#262A33] p-4">
            <div className="space-y-1">
              <div className="text-slate-500 dark:text-[#848077] font-medium">Выбранные реагенты</div>
              <div className="text-slate-800 dark:text-[#F4F1EA] font-medium">
                {expIngredients.length > 0
                  ? expIngredients
                      .map((id) => EXPERIMENT_MATS.find((m) => m.id === id)?.label || id)
                      .join(' · ')
                  : 'Наблюдательный тест без расхода материалов'}
              </div>
            </div>
            <button
              type="submit"
              disabled={expBusy}
              className="px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-[#1D4ED8] hover:bg-slate-800 dark:hover:bg-[#1E40AF] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer w-fit transition-colors"
            >
              <Sparkles className="w-4 h-4 text-sky-400" />
              <span>{expBusy ? 'Анализ эксперимента...' : 'Провести эксперимент'}</span>
            </button>
          </div>
        </form>

        {experiments.length > 0 && (
          <div className="border-t border-[#E2E8F0] dark:border-[#262A33] pt-3 divide-y divide-[#E2E8F0] dark:divide-[#262A33] max-h-56 overflow-y-auto text-xs">
            {experiments.slice(0, 8).map((exp) => (
              <div key={exp.id} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-[#F4F1EA]">{exp.title}</span>
                  <span className={exp.success ? 'text-emerald-700 dark:text-[#34D399] font-semibold shrink-0' : 'text-amber-700 dark:text-amber-400 font-semibold shrink-0'}>
                    {exp.success ? 'Гипотеза подтверждена' : 'Отрицательный результат'}
                  </span>
                </div>
                <div className="text-slate-700 dark:text-[#B8B3A8]">{exp.actualOutcome}</div>
                <div className="text-slate-500 dark:text-[#848077]">Вывод Арчи: {exp.insightGained}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
