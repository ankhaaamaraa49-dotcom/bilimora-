import React from 'react';
import { Sparkles, Heart, Award } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

export const Footer: React.FC = () => {
  const { lang, t } = useLanguage();
  const isMn = lang === 'mn';

  return (
    <footer className="border-t border-slate-800 bg-slate-950 py-12 text-slate-400 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center shadow-lg shadow-indigo-600/20">
              <Sparkles className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <div className="font-bold text-sm text-white">{t.brandTitle}</div>
              <div className="text-[11px] text-slate-400">
                {isMn ? 'Шинэ үеийн ухаалаг боловсролын систем' : 'Интеллектуальная образовательная платформа'}
              </div>
            </div>
          </div>

          {/* Author Badge */}
          <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-900 border border-amber-500/30 text-slate-300">
            <Award className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs">
              {isMn ? 'Платформыг үүсгэн байгуулагч, хөгжүүлэгч: ' : 'Автор и разработчик платформы: '}
              <strong className="text-amber-300 font-bold">Амаржаргал</strong>
            </span>
          </div>

          {/* Created with love */}
          <div className="flex items-center gap-1.5 text-slate-300 font-medium">
            <span>{isMn ? 'Амаржаргал' : 'Создано с'}</span>
            <Heart className="w-4 h-4 text-rose-500 fill-current animate-pulse" />
            <span>{isMn ? 'шинжлэх ухаан, боловсролд зориулан бүтээв' : 'Амаржаргалом для науки и образования'}</span>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-400 text-[11px]">
          <p>
            © 2026 {t.brandTitle}. {t.footerRights} {isMn ? 'Зохиогч:' : 'Автор проекта:'} Амаржаргал.
          </p>
          <div className="flex items-center gap-4">
            <span>{isMn ? '700+ шинжлэх ухааны нээлт' : '700+ фундаментальных открытий'}</span>
            <span>·</span>
            <span>{isMn ? '2 280 интерактив хичээл' : '2 280 интерактивных уроков'}</span>
            <span>·</span>
            <span>{isMn ? 'Архи хиймэл оюун' : 'ИИ-модель Архи'}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
