import React from 'react';
import {
  X, Check, Shield, Zap, Award
} from 'lucide-react';
import type { UserPlan } from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface StripeCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlan: UserPlan;
  onUpgradeToPlan?: (plan: UserPlan) => void;
}

export const StripeCheckoutModal: React.FC<StripeCheckoutModalProps> = ({
  isOpen,
  onClose,
  currentPlan,
}) => {
  const { tr } = useLanguage();
  if (!isOpen) return null;

  const isArchitect = currentPlan === 'ultra';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Top Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center shadow-xs">
              <Zap className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                {tr('Открытая платформа Bilimora', 'Нээлттэй Bilimora платформ', 'Bilimora Open Platform')}
              </h2>
              <p className="text-xs text-slate-500">
                {tr(
                  '100% Бесплатный доступ · Создатель: Амаржаргал',
                  '100% Үнэгүй хандалт · Бүтээгч: Амаржаргал',
                  '100% Free Access · Creator: Amarjargal'
                )}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label={tr('Закрыть', 'Хаах', 'Close')}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Open Education Notice */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <Shield className="w-4 h-4 text-blue-600" />
            <span>{tr('Никаких платных подписок', 'Төлбөртэй захиалга байхгүй', 'No Paid Subscriptions')}</span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            {tr(
              <>
                По решению создателя и главного архитектора платформы <strong>Амаржаргала</strong> любые платные тарифы и подписки полностью упразднены. Bilimora AI работает по принципу открытого образования — каждый пользователь имеет свободный равный доступ.
              </>,
              <>
                Платформыг бүтээгч бөгөөд ерөнхий архитектор <strong>Амаржаргалын</strong> шийдвэрээр аливаа төлбөртэй багц, захиалгыг бүрэн цуцалсан. Bilimora AI нь нээлттэй боловсролын зарчмаар ажилладаг бөгөөд хэрэглэгч бүр чөлөөтэй, тэгш эрхтэй ашиглах боломжтой.
              </>,
              <>
                By decision of creator and chief architect <strong>Amarjargal</strong>, all paid plans and subscriptions have been permanently eliminated. Bilimora AI operates on open-education principles — every user receives free and equal access.
              </>
            )}
          </p>
        </div>

        {/* Current Plan Card */}
        <div className="p-5 rounded-2xl bg-blue-50/50 border border-blue-200 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
              <span className="text-sm font-black text-slate-900 uppercase tracking-wider">
                {isArchitect
                  ? tr('Тариф Архитектора', 'Архитекторын багц', 'Architect Tier')
                  : tr('Единый открытый доступ', 'Нэгдсэн нээлттэй хандалт', 'Unified Open Access')}
              </span>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white text-blue-700 border border-blue-200">
              {isArchitect
                ? tr('∞ Безлимит', '∞ Хязгааргүй', '∞ Unlimited')
                : tr('$0 / навсегда', '$0 / үүрд үнэгүй', '$0 / forever')}
            </span>
          </div>

          <ul className="space-y-2.5 text-xs text-slate-800">
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 font-bold" />
              <span>
                {tr(
                  <><strong>500 запросов в день</strong> к ИИ-собеседнику Архи</>,
                  <>AI багш Архи руу <strong>өдөрт 500 хүсэлт</strong></>,
                  <><strong>500 requests per day</strong> to AI mentor Archi</>
                )}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 font-bold" />
              <span>
                {tr(
                  <>Генератор презентаций <strong>до 30 слайдов</strong></>,
                  <><strong>30 хүртэл слайдтай</strong> танилцуулга бүтээгч</>,
                  <>Presentation generator <strong>up to 30 slides</strong></>
                )}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 font-bold" />
              <span>
                {tr(
                  <>Полный доступ к <strong>700 научным открытиям</strong></>,
                  <><strong>700 шинжлэх ухааны нээлтэд</strong> бүрэн нэвтрэх эрх</>,
                  <>Full access to <strong>700 scientific discoveries</strong></>
                )}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 font-bold" />
              <span>
                {tr(
                  'Мультиязычность: Монгольский (🇲🇳), Русский (🇷🇺), Английский (🇬🇧)',
                  'Олон хэл: Монгол (🇲🇳), Орос (🇷🇺), Англи (🇬🇧)',
                  'Multilingual: Mongolian (🇲🇳), Russian (🇷🇺), English (🇬🇧)'
                )}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 font-bold" />
              <span>
                {tr(
                  'Голосовой ввод, озвучка и экспорт конспектов в Markdown',
                  'Дуут оруулалт, уншиж сонсгох болон Markdown таталт',
                  'Voice input, text-to-speech, and Markdown notes export'
                )}
              </span>
            </li>
          </ul>
        </div>

        {/* Creator Info Footer */}
        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-blue-600" />
            <span>
              {tr(
                <>Главный разработчик: <strong>Амаржаргал</strong></>,
                <>Ерөнхий хөгжүүлэгч: <strong>Амаржаргал</strong></>,
                <>Lead Developer: <strong>Amarjargal</strong></>
              )}
            </span>
          </div>
          <span className="text-[11px] text-slate-500">
            {tr('Открытая образовательная инициатива', 'Нээлттэй боловсролын санаачилга', 'Open Educational Initiative')}
          </span>
        </div>

        {/* Close Button */}
        <div className="pt-2">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm transition-all cursor-pointer shadow-sm"
          >
            {tr('Понятно, спасибо', 'Ойлголоо, баярлалаа', 'Got it, thanks')}
          </button>
        </div>
      </div>
    </div>
  );
};
