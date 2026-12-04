import React from 'react';
import { 
  X, Check, Sparkles, Shield, Zap, BookOpen, Award, CheckCircle2 
} from 'lucide-react';
import type { UserPlan } from '../types.ts';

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
  if (!isOpen) return null;

  const userEmail = typeof window !== 'undefined' ? localStorage.getItem('ai_user_email') || '' : '';
  const isArchitect = userEmail === 'ankhaaamaraa49@gmail.com' || currentPlan === 'ultra';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl bg-zinc-950 border border-zinc-800 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Top Header */}
        <div className="flex items-start justify-between pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-zinc-900 border border-zinc-700 flex items-center justify-center shadow-sm">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                Открытая платформа Bilimora
              </h2>
              <p className="text-xs text-zinc-400">
                100% Бесплатный доступ · Создатель: Амаржаргал
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Open Education Notice */}
        <div className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800 space-y-2">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Shield className="w-4 h-4 text-white" />
            <span>Никаких платных подписок</span>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">
            По решению создателя и главного архитектора платформы <strong>Амаржаргала</strong> любые платные тарифы и подписки полностью упразднены. Bilimora AI работает по принципу открытого образования — каждый пользователь имеет свободный равный доступ.
          </p>
        </div>

        {/* Current Plan Card */}
        <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-700 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-white" />
              <span className="text-sm font-black text-white uppercase tracking-wider">
                {isArchitect ? 'Тариф Архитектора' : 'Единый открытый доступ'}
              </span>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-zinc-800 text-zinc-200 border border-zinc-700">
              {isArchitect ? '∞ Безлимит' : '$0 / навсегда'}
            </span>
          </div>

          <ul className="space-y-2.5 text-xs text-zinc-200">
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-white shrink-0 font-bold" />
              <span><strong>500 запросов в день</strong> к ИИ-собеседнику Архи</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-white shrink-0 font-bold" />
              <span>Генератор презентаций <strong>до 30 слайдов</strong></span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-white shrink-0 font-bold" />
              <span>Полный доступ к <strong>700 научным открытиям</strong></span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-white shrink-0 font-bold" />
              <span>Мультиязычность: Монгольский (🇲🇳), Русский (🇷🇺), Английский (🇬🇧)</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-white shrink-0 font-bold" />
              <span>Голосовой ввод, озвучка и экспорт конспектов в Markdown</span>
            </li>
          </ul>
        </div>

        {/* Creator Info Footer */}
        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-zinc-900/60 border border-zinc-800 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-white" />
            <span>Главный разработчик: <strong>Амаржаргал</strong></span>
          </div>
          <span className="text-[11px] text-zinc-500">ankhaaamaraa49@gmail.com</span>
        </div>

        {/* Close Button */}
        <div className="pt-2">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-sm transition-all cursor-pointer shadow-lg"
          >
            Понятно, спасибо
          </button>
        </div>
      </div>
    </div>
  );
};
