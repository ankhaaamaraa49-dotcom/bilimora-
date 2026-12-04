import React from 'react';
import { PLATFORM_FEATURES } from '../data/features.ts';

export const FeaturesSection: React.FC = () => {
  return (
    <section
      id="features"
      className="py-16 lg:py-24 border-b border-[#DED9CE] dark:border-[#262A33] bg-[#F9F7F2] dark:bg-[#0B0C0E]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#787268] dark:text-[#848077] mb-2">
            07 · Архитектура платформы
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#181715] dark:text-[#F4F1EA] tracking-tight">
            Возможности Bilimora
          </h2>
          <p className="mt-2 text-base text-[#524E48] dark:text-[#B8B3A8]">
            Инструменты для глубокого понимания науки, исследований и подготовки к экзаменам.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#DED9CE] dark:border-[#262A33]">
          {PLATFORM_FEATURES.map((feature) => (
            <div
              key={feature.number}
              className="p-6 border-r border-b border-[#DED9CE] dark:border-[#262A33] bg-white/60 dark:bg-[#121418]/60 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-sm font-semibold text-[#1D4ED8] dark:text-[#3B82F6] tabular-nums">
                    {feature.number}
                  </span>
                  {feature.badge && (
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#787268] dark:text-[#848077]">
                      {feature.badge}
                    </span>
                  )}
                </div>

                <h3 className="font-serif text-lg font-semibold text-[#181715] dark:text-[#F4F1EA] mb-2">
                  {feature.title}
                </h3>

                <p className="text-xs text-[#524E48] dark:text-[#B8B3A8] leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
