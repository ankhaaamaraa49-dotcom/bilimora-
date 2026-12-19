import React from 'react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface FooterProps {
  onNavigate?: (sectionId: string) => void;
  onOpenAbout?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenAbout }) => {
  const { lang, t } = useLanguage();
  const isMn = lang === 'mn';

  return (
    <footer className="bg-[#FFFFFF] dark:bg-[#0B0C0E] py-12 text-[#475569] dark:text-[#B8B3A8] text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 space-y-2">
            <div className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
              Bilimora · {t.brandTitle}
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#848077] max-w-sm leading-relaxed">
              {isMn
                ? 'Bilimora ба Архи-г бүтээгч: Амаржаргал · Хүн нэгдүгээрт, Хиймэл оюун хоёрдугаарт.'
                : 'Создатель Bilimora и Архи: Амаржаргал · Наука от Первых Принципов (Human First. AI Second).'}
            </p>
          </div>

          <div className="md:col-span-7 flex flex-wrap items-center md:justify-end gap-x-5 gap-y-2.5 text-xs font-medium">
            {onNavigate && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('shiva-lab')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors whitespace-nowrap"
                >
                  SHIVA 3D
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('discoveries')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors whitespace-nowrap"
                >
                  {t.navDiscoveries}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('subjects')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors whitespace-nowrap"
                >
                  {t.navSubjects}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('ai-teacher')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors whitespace-nowrap"
                >
                  {t.navAiTeacher}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('agents-catalog')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors whitespace-nowrap"
                >
                  {isMn ? 'Агентууд (101)' : 'Агенты (101)'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('cognitive-engine')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors whitespace-nowrap"
                >
                  {isMn ? 'Танин мэдэхүй' : 'Когнитив-профиль'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('knowledge-graph')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors whitespace-nowrap"
                >
                  {isMn ? 'Мэдлэгийн граф' : 'Граф знаний'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('simulation-labs')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors whitespace-nowrap"
                >
                  {isMn ? 'Симуляц' : 'Симуляторы'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('agi-architecture')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors whitespace-nowrap"
                >
                  BILIMORA AGI
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('generator')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors whitespace-nowrap"
                >
                  {t.navGenerator}
                </button>
              </>
            )}
            {onOpenAbout && (
              <button
                type="button"
                onClick={onOpenAbout}
                className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors whitespace-nowrap"
              >
                {t.navAbout}
              </button>
            )}
          </div>
        </div>

        <div className="pt-6 border-t border-[#E2E8F0] dark:border-[#262A33] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[#64748B] dark:text-[#848077] font-mono text-[11px] tabular-nums">
          <p>
            © 2026 Bilimora · {t.footerRights}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <span>700+ {isMn ? 'нээлт' : 'открытий'}</span>
            <span aria-hidden="true">·</span>
            <span>2 280 {isMn ? 'хичээл' : 'уроков'}</span>
            <span aria-hidden="true">·</span>
            <span>100% Open Access</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
