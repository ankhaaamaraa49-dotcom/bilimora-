import React from 'react';
import { ArrowUpRight, Compass, BrainCircuit, FlaskConical, BookOpen } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface ObservatoryIndexBarProps {
  onNavigate: (sectionId: string) => void;
  onOpenJuryDemo: () => void;
}

export const ObservatoryIndexBar: React.FC<ObservatoryIndexBarProps> = ({
  onNavigate,
  onOpenJuryDemo,
}) => {
  const { lang } = useLanguage();
  const isMn = lang === 'mn';

  const pillars = [
    {
      index: '01',
      title: isMn ? '3D Ертөнц ба Симуляци' : '3D-мир SHIVA и симуляции',
      subtitle: isMn
        ? 'Автомат 3D экосистем ба 7 физик-математик загвар'
        : 'Автономная 3D-среда жизни и 7 интерактивных моделей',
      icon: FlaskConical,
      links: [
        { label: isMn ? '3D Физик ба Хими' : '3D Физика и Химия', id: 'lab-3d' },
        { label: 'SHIVA 3D', id: 'shiva-lab' },
        { label: isMn ? '7 Лаборатори' : '7 Симуляций', id: 'simulation-labs' },
      ],
    },
    {
      index: '02',
      title: isMn ? 'Мэдлэгийн Нэвтэрхий Толь' : 'Энциклопедия и куррикулум',
      subtitle: isMn
        ? '12 салбар ухаан, 700+ нээлт, 2 280 KaTeX хичээл'
        : '12 дисциплин, 700+ открытий и 2 280 уроков с формулами',
      icon: BookOpen,
      links: [
        { label: isMn ? 'Ангилал' : 'Дисциплины', id: 'categories' },
        { label: isMn ? 'Нээлтүүд' : 'Архив 700+', id: 'discoveries' },
        { label: isMn ? 'Хичээлүүд' : '18 Предметов', id: 'subjects' },
      ],
    },
    {
      index: '03',
      title: isMn ? 'Архи Багш ба Студи' : 'ИИ Архи и студия материалов',
      subtitle: isMn
        ? '12 горимт сократ багш, 101 мэргэжилтэн, слайд бүтээгч'
        : 'Сократовский наставник, 101 агент и генератор слайдов',
      icon: BrainCircuit,
      links: [
        { label: isMn ? 'Архи чат' : 'Чат с Архи', id: 'ai-teacher' },
        { label: isMn ? '101 Агент' : '101 Агент', id: 'agents-catalog' },
        { label: isMn ? 'Генератор' : 'Материалы', id: 'generator' },
      ],
    },
    {
      index: '04',
      title: isMn ? 'Танин мэдэхүй ба Судалгаа' : 'Когнитивный профиль и граф',
      subtitle: isMn
        ? 'Бие даасан байдлын индекс, мэдлэгийн граф, Research Lab'
        : 'Индекс самостоятельности, проверка гипотез и Pre/Post-тесты',
      icon: Compass,
      links: [
        { label: isMn ? 'Профиль' : 'Когнитив-профиль', id: 'cognitive-engine' },
        { label: isMn ? 'Граф' : 'Граф знаний', id: 'knowledge-graph' },
        { label: 'Research Lab', id: 'research-lab' },
      ],
    },
  ];

  return (
    <section
      aria-label={isMn ? 'Платформын бүтэц' : 'Навигатор модулей Bilimora'}
      className="border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/70 dark:bg-[#0F1115]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono uppercase tracking-[0.16em] text-[#64748B] dark:text-[#848077]">
              {isMn ? 'Платформын газрын зураг' : 'Архитектурный навигатор'}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenJuryDemo}
            className="self-start sm:self-auto text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{isMn ? '4 үе шаттай шүүгчийн демо нээх' : 'Запустить 4-актное демо для жюри'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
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
