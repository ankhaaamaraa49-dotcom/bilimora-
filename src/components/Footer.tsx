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
    <footer className="bg-[#F8FAFC]/70 dark:bg-[#0B0C0E] py-12 text-[#475569] dark:text-[#B8B3A8] text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
              Bilimora · {t.brandTitle}
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#848077] mt-1">
              {isMn
                ? 'Bilimora ба Архи-г бүтээгч: Амаржаргал'
                : 'Создатель Bilimora и Архи: Амаржаргал'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
            {onNavigate && (
              <>
                <button
                  onClick={() => onNavigate('discoveries')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors"
                >
                  {t.navDiscoveries}
                </button>
                <button
                  onClick={() => onNavigate('subjects')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors"
                >
                  {t.navSubjects}
                </button>
                <button
                  onClick={() => onNavigate('ai-teacher')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors"
                >
                  {t.navAiTeacher}
                </button>
                <button
                  onClick={() => onNavigate('agents-catalog')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors"
                >
                  {isMn ? 'Агентууд (101)' : 'Агенты (101)'}
                </button>
                <button
                  onClick={() => onNavigate('cognitive-engine')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors"
                >
                  {isMn ? 'Танин мэдэхүй' : 'Когнитив-профиль'}
                </button>
                <button
                  onClick={() => onNavigate('knowledge-graph')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors"
                >
                  {isMn ? 'Мэдлэгийн граф' : 'Граф знаний'}
                </button>
                <button
                  onClick={() => onNavigate('simulation-labs')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors"
                >
                  {isMn ? 'Симуляц' : 'Симуляторы'}
                </button>
                <button
                  onClick={() => onNavigate('generator')}
                  className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors"
                >
                  {t.navGenerator}
                </button>
              </>
            )}
            {onOpenAbout && (
              <button
                onClick={onOpenAbout}
                className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors"
              >
                {t.navAbout}
              </button>
            )}
          </div>
        </div>

        <div className="pt-6 border-t border-[#E2E8F0] dark:border-[#262A33] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[#64748B] dark:text-[#848077] font-mono text-[11px]">
          <p>
            © 2026 Bilimora · {t.footerRights}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <span>700+ {isMn ? 'нээлт' : 'открытий'}</span>
            <span>·</span>
            <span>2 280 {isMn ? 'хичээл' : 'уроков'}</span>
            <span>·</span>
            <span>100% Open Access</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
