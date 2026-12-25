import React, { useCallback, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { UserCognitiveProfile } from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import {
  useInnovationProgress,
  type InnovationHandoff,
} from './innovation/innovationProgress.ts';
import { CognitiveDnaPanel } from './innovation/CognitiveDnaPanel.tsx';
import { DiscoveryEnginePanel } from './innovation/DiscoveryEnginePanel.tsx';
import { ErrorIntelligencePanel } from './innovation/ErrorIntelligencePanel.tsx';
import { KnowledgeUniversePanel } from './innovation/KnowledgeUniverse3D.tsx';
import { AiCouncilPanel } from './innovation/AiCouncilPanel.tsx';
import { RealityLabPanel } from './innovation/RealityLabPanel.tsx';
import { CivilizationSimulatorPanel } from './innovation/CivilizationSimulatorPanel.tsx';
import { IdeaGenomePanel } from './innovation/IdeaGenomePanel.tsx';
import { InventionStudioPanel } from './innovation/InventionStudioPanel.tsx';
import { TimeMachinePanel } from './innovation/TimeMachinePanel.tsx';
import { HumanVsAiPanel } from './innovation/HumanVsAiPanel.tsx';
import { UniversalProblemPanel } from './innovation/UniversalProblemPanel.tsx';
import { BilimoraResearchPanel } from './innovation/BilimoraResearchPanel.tsx';

export type InnovationModuleId =
  | 'cognitive_dna'
  | 'discovery_engine'
  | 'error_intelligence'
  | 'knowledge_universe'
  | 'ai_council'
  | 'reality_lab'
  | 'bilimora_research'
  | 'civilization_sim'
  | 'idea_genome'
  | 'invention_studio'
  | 'time_machine'
  | 'human_vs_ai'
  | 'problem_generator';

interface BilimoraInnovationHubProps {
  cognitiveProfile: UserCognitiveProfile | null;
  onNavigate?: (sectionId: string) => void;
}

export const BilimoraInnovationHub: React.FC<BilimoraInnovationHubProps> = ({
  cognitiveProfile,
  onNavigate,
}) => {
  const { tr } = useLanguage();
  const [active, setActive] = useState<InnovationModuleId>('cognitive_dna');
  const [handoff, setHandoff] = useState<InnovationHandoff | null>(null);
  const {
    progress,
    masteryPct,
    markLawDiscovered,
    markErrorPassed,
    markGalaxyExplored,
    markRealityDomain,
    markTimeNode,
    bumpCounter,
    recordCivProgress,
  } = useInnovationProgress();

  const jumpWithHandoff = useCallback(
    (target: InnovationModuleId, payload: Omit<InnovationHandoff, 'token'>) => {
      setHandoff({ ...payload, token: Date.now() });
      setActive(target);
    },
    []
  );

  const sendToCouncil = useCallback(
    (hypothesis: string, domain?: string) => {
      jumpWithHandoff('ai_council', { hypothesis, domain });
    },
    [jumpWithHandoff]
  );

  const sendToGenome = useCallback(
    (idea: string) => {
      jumpWithHandoff('idea_genome', { idea });
    },
    [jumpWithHandoff]
  );

  const sendToInvention = useCallback(
    (title: string, problem: string) => {
      jumpWithHandoff('invention_studio', { title, problem });
    },
    [jumpWithHandoff]
  );

  const sendToResearch = useCallback(
    (title: string, hypothesis: string) => {
      jumpWithHandoff('bilimora_research', { title, hypothesis });
    },
    [jumpWithHandoff]
  );

  const isCompleted = (id: InnovationModuleId): boolean => {
    switch (id) {
      case 'discovery_engine':
        return progress.lawsDiscovered.length >= 1;
      case 'error_intelligence':
        return progress.errorDrillsPassed.length >= 1;
      case 'knowledge_universe':
        return progress.galaxiesExplored.length >= 3;
      case 'ai_council':
        return progress.councilDebates >= 1;
      case 'reality_lab':
        return progress.realityDomainsUsed.length >= 3;
      case 'civilization_sim':
        return progress.civWon || progress.civBestYear >= 5;
      case 'idea_genome':
        return progress.genomesDecoded >= 1;
      case 'invention_studio':
        return progress.inventionsReviewed >= 1;
      case 'time_machine':
        return progress.timeNodesVisited.length >= 3;
      case 'human_vs_ai':
        return progress.humanVsAiCompleted >= 1;
      case 'problem_generator':
        return progress.problemsGenerated >= 1;
      case 'bilimora_research':
        return progress.researchReviews >= 1;
      default:
        return false;
    }
  };

  const priorityTabs: Array<{ id: InnovationModuleId; index: string; label: string }> = [
    { id: 'cognitive_dna', index: '01', label: 'Cognitive DNA' },
    { id: 'discovery_engine', index: '02', label: 'Discovery Engine' },
    { id: 'error_intelligence', index: '03', label: 'Error Intelligence' },
    { id: 'knowledge_universe', index: '04', label: 'Knowledge Universe' },
    { id: 'ai_council', index: '05', label: 'AI Council' },
    { id: 'reality_lab', index: '06', label: 'Reality Lab' },
  ];

  const creationTabs: Array<{ id: InnovationModuleId; index: string; label: string }> = [
    { id: 'bilimora_research', index: 'R', label: 'Bilimora Research' },
    { id: 'civilization_sim', index: '04', label: tr('Цивилизация', 'Иргэншил', 'Civilization Sim') },
    { id: 'idea_genome', index: '05', label: 'Idea Genome' },
    { id: 'invention_studio', index: '08', label: 'Invention Studio' },
    { id: 'time_machine', index: '10', label: tr('Машина времени', 'Цагийн машин', 'Time Machine') },
    { id: 'human_vs_ai', index: '11', label: 'Human vs AI' },
    { id: 'problem_generator', index: '12', label: tr('Генератор задач', 'Бодлого үүсгэгч', 'Problem Generator') },
  ];

  const completedCount = [...priorityTabs, ...creationTabs].filter((t) => isCompleted(t.id)).length;

  return (
    <section
      id="innovation-hub"
      className="py-16 lg:py-24 border-b border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Manifesto header + live mastery bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <p className="text-xs font-mono tracking-[0.08em] text-[#1D4ED8] dark:text-[#60A5FA] mb-2">
              {tr(
                'Bilimora Next-Gen · 12 систем + Bilimora Research',
                'Bilimora Next-Gen · 12 систем + Bilimora Research',
                'Bilimora Next-Gen · 12 Systems + Bilimora Research'
              )}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight text-balance">
              {tr(
                'Не измерять, сколько человек знает — а помогать создавать новое знание',
                'Мэдлэгийг хэмжих бус, шинэ мэдлэг бүтээхэд туслах',
                'Not just measuring knowledge — helping learners create new knowledge'
              )}
            </h2>
          </div>

          <div className="w-full lg:w-72 space-y-2 shrink-0">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="text-[#64748B] dark:text-[#848077]">
                {tr('Освоено систем:', 'Эзэмшсэн систем:', 'Systems active:')} {completedCount}/12
              </span>
              <span className="font-bold text-[#1D4ED8] dark:text-[#60A5FA]">{masteryPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] dark:bg-[#1E232B] overflow-hidden">
              <div
                className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-300"
                style={{ width: `${masteryPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Clean two-row selector with completion checkmarks */}
        <div className="space-y-2 border-b border-[#E2E8F0] dark:border-[#262A33] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077] mr-1">
              {tr('Приоритет', 'Тэргүүлэх', 'Priority')}
            </span>
            {priorityTabs.map((t) => {
              const done = isCompleted(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActive(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    active === t.id
                      ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                      : 'bg-[#F8FAFC] dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA] border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8]'
                  }`}
                >
                  <span className={`font-mono text-[10px] ${active === t.id ? 'text-blue-100' : 'text-[#64748B] dark:text-[#848077]'}`}>
                    {t.index}
                  </span>
                  <span>{t.label}</span>
                  {done && (
                    <CheckCircle2
                      className={`w-3.5 h-3.5 ${
                        active === t.id ? 'text-emerald-200' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077] mr-1">
              {tr('Созидание', 'Бүтээх', 'Create')}
            </span>
            {creationTabs.map((t) => {
              const done = isCompleted(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActive(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    active === t.id
                      ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] border-[#0F172A] dark:border-[#F4F1EA]'
                      : 'bg-white dark:bg-[#0B0C0E] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-75">{t.index}</span>
                  <span>{t.label}</span>
                  {done && (
                    <CheckCircle2
                      className={`w-3.5 h-3.5 ${
                        active === t.id ? 'text-emerald-400 dark:text-emerald-600' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active module stage */}
        <div>
          {active === 'cognitive_dna' && (
            <CognitiveDnaPanel
              profile={cognitiveProfile}
              progress={progress}
              onJumpToCognitiveEngine={onNavigate ? () => onNavigate('cognitive-engine') : undefined}
              onOpenDiscovery={() => setActive('discovery_engine')}
              onOpenErrorIntel={() => setActive('error_intelligence')}
              onOpenUniverse={() => setActive('knowledge_universe')}
              onOpenCouncil={() => setActive('ai_council')}
            />
          )}
          {active === 'discovery_engine' && (
            <DiscoveryEnginePanel
              discoveredIds={progress.lawsDiscovered}
              onLawDiscovered={markLawDiscovered}
              onSendToCouncil={(hyp) => sendToCouncil(hyp)}
            />
          )}
          {active === 'error_intelligence' && (
            <ErrorIntelligencePanel
              onErrorPassed={markErrorPassed}
              onSendToCouncil={(hyp) => sendToCouncil(hyp)}
            />
          )}
          {active === 'knowledge_universe' && (
            <KnowledgeUniversePanel
              exploredIds={progress.galaxiesExplored}
              onExploreGalaxy={markGalaxyExplored}
              onSendToGenome={sendToGenome}
              onSendToCouncil={(hyp) => sendToCouncil(hyp)}
            />
          )}
          {active === 'ai_council' && (
            <AiCouncilPanel
              handoff={handoff}
              onDebateDone={() => bumpCounter('councilDebates')}
            />
          )}
          {active === 'reality_lab' && (
            <RealityLabPanel
              onNavigate={onNavigate}
              onDomainUsed={markRealityDomain}
            />
          )}
          {active === 'bilimora_research' && (
            <BilimoraResearchPanel
              handoff={handoff}
              onReviewed={() => bumpCounter('researchReviews')}
              onSendToCouncil={(hyp) => sendToCouncil(hyp)}
            />
          )}
          {active === 'civilization_sim' && (
            <CivilizationSimulatorPanel onCivProgress={recordCivProgress} />
          )}
          {active === 'idea_genome' && (
            <IdeaGenomePanel
              handoff={handoff}
              onDecoded={() => bumpCounter('genomesDecoded')}
              onSendToCouncil={(hyp) => sendToCouncil(hyp)}
              onSendToInvention={sendToInvention}
            />
          )}
          {active === 'invention_studio' && (
            <InventionStudioPanel
              handoff={handoff}
              onReviewed={() => bumpCounter('inventionsReviewed')}
            />
          )}
          {active === 'time_machine' && (
            <TimeMachinePanel
              visitedIds={progress.timeNodesVisited}
              onVisitNode={markTimeNode}
            />
          )}
          {active === 'human_vs_ai' && (
            <HumanVsAiPanel onCompleted={() => bumpCounter('humanVsAiCompleted')} />
          )}
          {active === 'problem_generator' && (
            <UniversalProblemPanel
              onGenerated={() => bumpCounter('problemsGenerated')}
              onSendToInvention={sendToInvention}
              onSendToResearch={sendToResearch}
            />
          )}
        </div>
      </div>
    </section>
  );
};
