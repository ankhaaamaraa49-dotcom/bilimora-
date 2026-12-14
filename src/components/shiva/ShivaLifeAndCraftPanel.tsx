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
} from '../../simulation/shivaCraftingEngine.ts';
import { getDayPhase, getDayPhaseLabel } from '../../simulation/shivaLifeEngine.ts';
import type {
  ShivaExperimentRecord,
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

const EXPERIMENT_MATS = [
  { id: 'quartz_crystal', label: 'Кварцевый кристалл' },
  { id: 'iron_ingot', label: 'Железный слиток' },
  { id: 'herb', label: 'Целебная трава' },
  { id: 'berries', label: 'Лесные ягоды' },
  { id: 'wood', label: 'Древесина' },
  { id: 'stone', label: 'Камень' },
];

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
        <div className="px-4 py-2.5 rounded-lg border border-blue-200 bg-blue-50 text-xs text-slate-900 flex items-center justify-between">
          <span>{actionNotice}</span>
          <button
            onClick={() => setActionNotice(null)}
            className="text-blue-700 font-medium cursor-pointer ml-4"
          >
            Закрыть
          </button>
        </div>
      )}

      {/* 1. LIFE NEEDS, HEALTH & EQUIPPED GEAR */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Биологические и жизненные параметры Арчи
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Программное моделирование 10 показателей жизнедеятельности в реальном времени.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-700 font-medium">
              День {state.environment.dayCount || 1} · {getDayPhaseLabel(dayPhase)}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
            {NEED_SPECS.map((n) => {
              const val = Math.round(needs[n.key]);
              const isDanger =
                val < 30 && n.key !== 'curiosity' && n.key !== 'socialNeed';
              return (
                <div key={n.key} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className={isDanger ? 'text-rose-700 font-semibold' : 'text-slate-700'}>
                      {n.label}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {val}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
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

          <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs">
              <HeartPulse
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  infection.status === 'healthy' ? 'text-emerald-600' : 'text-rose-600'
                }`}
              />
              <div>
                <div className="font-semibold text-slate-900">
                  Медкарта:{' '}
                  {infection.status === 'healthy'
                    ? 'Здоров (инфекций нет)'
                    : `${infection.status} (${Math.round(infection.severity)}%)`}
                </div>
                <div className="text-slate-500">{infection.cause}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <button
                onClick={() => setActionNotice(onConsumeOrHeal('berries'))}
                className="px-2.5 py-1.5 rounded-md border border-[#E2E8F0] bg-slate-50 hover:bg-slate-100 text-slate-800 cursor-pointer"
              >
                Покормить ягодами
              </button>
              <button
                onClick={() => setActionNotice(onConsumeOrHeal('cooked_meat'))}
                className="px-2.5 py-1.5 rounded-md border border-[#E2E8F0] bg-slate-50 hover:bg-slate-100 text-slate-800 cursor-pointer"
              >
                Дать жареное мясо
              </button>
              <button
                onClick={() => setActionNotice(onConsumeOrHeal('heal'))}
                className="px-2.5 py-1.5 rounded-md border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-medium cursor-pointer"
              >
                Применить лекарство
              </button>
            </div>
          </div>
        </div>

        {/* EQUIPMENT & STRUCTURES */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-600" />
                <span>Экипировка и вооружение Арчи</span>
              </h3>
              <span className="font-mono text-slate-500 tabular-nums">
                Этап техн.: {state.techStage || 1}/4
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-slate-50 border border-[#E2E8F0]">
                <div className="text-slate-500">В правой руке</div>
                <div className="font-semibold text-slate-900 mt-1 flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5 text-blue-600" />
                  <span>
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
                <div className="text-slate-500 mt-1 font-mono tabular-nums">
                  Урон: {equipment.attackDamage}
                  {equipment.weaponType === 'pistol' ? ` · Патроны: ${equipment.ammoCount}` : ''}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-[#E2E8F0]">
                <div className="text-slate-500">Броня и щит</div>
                <div className="font-semibold text-slate-900 mt-1 truncate">
                  {equipment.armorName}
                </div>
                <div className="text-slate-500 mt-1 font-mono tabular-nums">
                  Защита: {equipment.defenseRating} {equipment.shieldEquipped ? '+ Щит' : ''}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-600" />
                <span>Построенные объекты базы ({structures.length})</span>
              </h3>
            </div>
            {structures.length === 0 ? (
              <p className="text-slate-500 py-3">
                Арчи ещё собирает древесину и камень для первых построек (Костёр, Верстак, Укрытие).
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] max-h-40 overflow-y-auto">
                {structures.map((st) => (
                  <div key={st.id} className="py-2 flex items-center justify-between">
                    <div>
                      <div className="font-medium text-slate-900">{st.name}</div>
                      <div className="text-[11px] text-slate-500">
                        День постройки: {st.builtAtDay} · Tier {st.tier}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                      x:{st.x} z:{st.z} · {st.hp}/{st.maxHp} HP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. INVENTORY & CRAFTING WORKBENCH */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-600" />
              <span>Инвентарь ({inventory.length} поз.)</span>
            </h3>
            <span className="font-mono text-xs text-slate-600 tabular-nums">
              Масса: {totalWeight} кг
            </span>
          </div>

          {inventory.length === 0 ? (
            <div className="text-xs text-slate-500 py-6 text-center">Инвентарь пуст.</div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] max-h-[420px] overflow-y-auto text-xs">
              {inventory.map((item) => (
                <div key={item.id} className="py-2.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">
                      {item.name} ×{item.quantity}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {(item.weightKg * item.quantity).toFixed(2)} кг · прочн. {item.durability}/{item.maxDurability}
                    </span>
                  </div>
                  <div className="text-slate-600">{item.purpose}</div>
                  <div className="text-[11px] text-slate-400">
                    Применение: {item.uses.join(' · ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Hammer className="w-4 h-4 text-blue-600" />
              <span>Верстак, технологии и постройки</span>
            </h3>
            <div className="flex flex-wrap gap-1 text-[11px]">
              {[
                { id: 'all', label: 'Все' },
                { id: 'tools', label: 'Инструменты' },
                { id: 'weapons', label: 'Оружие / Пистолет' },
                { id: 'armor', label: 'Броня' },
                { id: 'structures', label: 'База' },
                { id: 'medicine', label: 'Медицина' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setRecipeCategoryFilter(cat.id)}
                  className={`px-2 py-1 rounded border cursor-pointer ${
                    recipeCategoryFilter === cat.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-[#E2E8F0] bg-slate-50 text-slate-700'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#E2E8F0] max-h-[420px] overflow-y-auto text-xs">
            {filteredRecipes.map((rec) => {
              const check = canCraftRecipe(rec, inventory, structures);
              return (
                <div key={rec.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{rec.name}</span>
                      <span className="font-mono text-[10px] text-slate-400">Этап {rec.techStage}</span>
                    </div>
                    <p className="text-slate-600">{rec.description}</p>
                    <div className="text-[11px] text-slate-500">
                      Нужно:{' '}
                      {rec.ingredients.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                      {rec.requiresStructure ? ` · Требуется: ${rec.requiresStructure}` : ''}
                    </div>
                  </div>

                  <button
                    onClick={() => handleCraft(rec.id)}
                    disabled={!check.ok}
                    title={check.reason || 'Создать'}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                      check.ok
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {check.ok ? 'Создать' : 'Нет ресурсов'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. OPEN SCIENTIFIC EXPERIMENTATION LAB */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-blue-600" />
              <span>Открытая лаборатория экспериментов и гипотез</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Комбинируйте материалы и проверяйте гипотезы — Арчи фиксирует как открытия, так и неудачи.
            </p>
          </div>
        </div>

        <form onSubmit={handleRunExp} className="grid lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-6 space-y-2">
            <label className="block font-medium text-slate-700">Формулировка гипотезы</label>
            <input
              type="text"
              value={expHypothesis}
              onChange={(e) => setExpHypothesis(e.target.value)}
              className="w-full bg-slate-50 border border-[#E2E8F0] rounded-lg px-3 py-2 text-slate-900"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {EXPERIMENT_MATS.map((m) => {
                const selected = expIngredients.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleToggleExpIngredient(m.id)}
                    className={`px-2.5 py-1 rounded border cursor-pointer ${
                      selected
                        ? 'border-blue-600 bg-blue-50 text-blue-700 font-medium'
                        : 'border-[#E2E8F0] bg-white text-slate-600'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between gap-2">
            <div className="text-slate-600">
              Выбранные компоненты: {expIngredients.join(', ') || 'наблюдательный тест'}
            </div>
            <button
              type="submit"
              disabled={expBusy}
              className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer w-fit"
            >
              <Sparkles className="w-4 h-4 text-sky-400" />
              <span>{expBusy ? 'Анализ эксперимента...' : 'Провести эксперимент'}</span>
            </button>
          </div>
        </form>

        {experiments.length > 0 && (
          <div className="border-t border-[#E2E8F0] pt-3 divide-y divide-[#E2E8F0] max-h-52 overflow-y-auto text-xs">
            {experiments.slice(0, 8).map((exp) => (
              <div key={exp.id} className="py-2.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{exp.title}</span>
                  <span className={exp.success ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                    {exp.success ? 'Гипотеза подтверждена' : 'Отрицательный результат'}
                  </span>
                </div>
                <div className="text-slate-700">{exp.actualOutcome}</div>
                <div className="text-slate-500">Вывод Арчи: {exp.insightGained}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
