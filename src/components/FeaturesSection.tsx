import React from 'react';
import { PLATFORM_FEATURES } from '../data/features.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { getLocalizedFeature } from '../i18n/catalogTranslations.ts';

export const FeaturesSection: React.FC = () => {
  const { lang, tr } = useLanguage();

  return (
    <section
      id="features"
      className="py-16 lg:py-24 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/60 dark:bg-[#0F1115]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight text-balance">
            {tr('Что есть в Bilimora', 'Bilimora-д юу байгаа вэ', 'What’s inside Bilimora')}
          </h2>
          <p className="mt-2 text-base text-[#475569] dark:text-[#B8B3A8]">
            {tr(
              'Практичные разделы для учёбы, проверки решений и подготовки материалов.',
              'Суралцах, бодлого шалгах, хичээлийн материал бэлтгэхэд хэрэгтэй бүх хэсэг.',
              'Practical tools for studying, checking solutions, and preparing class materials.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418]">
          {PLATFORM_FEATURES.map((rawFeature) => {
            const feature = getLocalizedFeature(rawFeature, lang);
            return (
              <div
                key={feature.number}
                className="p-6 border-r border-b border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23]/60 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-sm font-semibold text-[#1D4ED8] dark:text-[#3B82F6] tabular-nums">
                      {feature.number}
                    </span>
                    {feature.badge && (
                      <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077]">
                        {feature.badge}
                      </span>
                    )}
                  </div>

                  <h3 className="font-serif text-lg font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-2">
                    {feature.title}
                  </h3>

                  <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
