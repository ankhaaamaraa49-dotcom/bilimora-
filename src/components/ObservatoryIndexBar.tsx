import React from 'react';
import { Compass, BrainCircuit, FlaskConical, BookOpen, Presentation } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface ObservatoryIndexBarProps {
  onNavigate: (sectionId: string) => void;
  onOpenJuryDemo?: () => void;
}

export const ObservatoryIndexBar: React.FC<ObservatoryIndexBarProps> = ({
  onNavigate,
}) => {
  const { tr } = useLanguage();

  const pillars = [
    {
      index: '01',
      title: tr('Учить темы и открытия', 'Сэдэв ба нээлтүүд судлах', 'Study topics & discoveries'),
      subtitle: tr(
        'Каталог предметов, формулы и понятные разборы ключевых открытий',
        '18 хичээл, томьёо, шинжлэх ухааны нээлтүүдийн энгийн тайлбар',
        'Subjects, formulas, and clear guides to key scientific discoveries'
      ),
      icon: BookOpen,
      links: [
        { label: tr('Дисциплины', 'Ангилал', 'Disciplines'), id: 'categories' },
        { label: tr('Открытия', 'Нээлтүүд', 'Discoveries'), id: 'discoveries' },
        { label: tr('Предметы', 'Хичээлүүд', 'Subjects'), id: 'subjects' },
        { label: tr('Карта мира', 'Газрын зураг', 'World map'), id: 'world-map' },
      ],
    },
    {
      index: '02',
      title: tr('Разобрать задачу', 'Бодлого шалгах ба ойлгох', 'Work through a problem'),
      subtitle: tr(
        'Пошаговые объяснения, наводящие вопросы и проверка ошибок в решении',
        'Алхамчилсан тайлбар, чиглүүлэгч асуулт ба алдаагаа олох туслах',
        'Step-by-step explanations, hints, and error checking'
      ),
      icon: BrainCircuit,
      links: [
        { label: tr('ОГЭ / ЕГЭ (ФИПИ)', 'ОГЭ / ЕГЭ (ФИПИ)', 'OGE / EGE (FIPI)'), id: 'exam-prep' },
        { label: tr('Гарвард (SAT / AP)', 'Харвард (SAT / AP)', 'Harvard (SAT / AP)'), id: 'harvard-prep' },
        { label: tr('Верификатор шагов', 'Алхам шалгагч', 'Step Verifier'), id: 'reasoning-verifier' },
        { label: tr('Открыть репетитор', 'Багш нээх', 'Open tutor'), id: 'ai-teacher' },
        { label: tr('Доска', 'Самбар', 'Whiteboard'), id: 'whiteboard' },
        { label: tr('Прогресс', 'Явц', 'Progress'), id: 'cognitive-engine' },
      ],
    },
    {
      index: '03',
      title: tr('Провести эксперимент', 'Туршилт хийх', 'Run an experiment'),
      subtitle: tr(
        'Меняйте параметры в 3D-лаборатории физики, химии и симуляторах',
        '3D физик, химийн лаборатори ба симулятороор туршиж үзээрэй',
        'Adjust parameters in the 3D physics/chemistry lab and simulators'
      ),
      icon: FlaskConical,
      links: [
        { label: tr('3D-лаборатория', '3D лаборатори', '3D Lab'), id: 'lab-3d' },
        { label: tr('Симуляторы', 'Симуляц', 'Simulators'), id: 'simulation-labs' },
        { label: tr('3D-среда', '3D орчин', '3D world'), id: 'shiva-lab' },
      ],
    },
    {
      index: '04',
      title: tr('Подготовить работу', 'Илтгэл ба судалгаа', 'Prepare a project'),
      subtitle: tr(
        'Соберите презентацию, проведите учебное исследование и проверьте связи тем',
        'Илтгэл үүсгэж, судалгаагаа цэгцэлж, сэдвүүдийн холбоог хараарай',
        'Build a slide deck, organize research, and map topic connections'
      ),
      icon: Presentation,
      links: [
        { label: tr('Презентации', 'Илтгэлүүд', 'Presentations'), id: 'generator' },
        { label: tr('Исследования', 'Судалгаа', 'Research'), id: 'research-lab' },
        { label: tr('Карта тем', 'Сэдвийн зураг', 'Topic map'), id: 'knowledge-graph' },
      ],
    },
  ];

  return (
    <section
      aria-label={tr('С чего начать в Bilimora', 'Хаанаас эхлэх вэ', 'Where to start in Bilimora')}
      className="border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/70 dark:bg-[#0F1115]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
            <Compass className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
            <span>{tr('С чего начать', 'Хаанаас эхлэх вэ', 'Where to start')}</span>
          </div>
          <span className="text-xs text-[#64748B] dark:text-[#848077]">
            {tr(
              'Выберите задачу — откроется нужный раздел',
              'Хэрэгтэй хэсгээ сонгоод шууд эхлээрэй',
              'Pick a task to jump straight in'
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418]">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.index}
                className="p-5 border-r border-b border-[#E2E8F0] dark:border-[#262A33] flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="font-mono text-xs font-semibold text-[#1D4ED8] dark:text-[#3B82F6] tabular-nums">
                      {pillar.index}
                    </span>
                    <Icon className="w-4 h-4 text-[#64748B] dark:text-[#848077]" />
                  </div>
                  <h3 className="font-serif text-base font-bold text-[#0F172A] dark:text-[#F4F1EA] leading-snug">
                    {pillar.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                    {pillar.subtitle}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0]/70 dark:border-[#262A33] flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  {pillar.links.map((link) => (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => onNavigate(link.id)}
                      className="text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {link.label} →
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
