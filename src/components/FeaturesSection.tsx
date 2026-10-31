import React from 'react';
import { PLATFORM_FEATURES } from '../data/features.ts';
import { 
  GraduationCap, Search, Sparkles, Camera, CheckCircle2, 
  UserCheck, TrendingUp, FileText, Gift, Languages, Smartphone 
} from 'lucide-react';

const ICON_MAP: Record<string, React.ElementType> = {
  GraduationCap,
  Search,
  Sparkles,
  Camera,
  CheckCircle2,
  UserCheck,
  TrendingUp,
  FileText,
  Gift,
  Languages,
  Smartphone,
};

export const FeaturesSection: React.FC = () => {
  return (
    <section id="features" className="py-20 border-t border-slate-800 bg-slate-900/40 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs font-bold text-emerald-400 mb-3 shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Преимущества платформы</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Возможности
          </h2>
          <p className="mt-2 text-lg text-slate-300 font-medium">
            Всё для успешной учёбы, подготовки к экзаменам и исследований
          </p>
        </div>

        {/* 11 Features Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {PLATFORM_FEATURES.map((feature) => {
            const Icon = ICON_MAP[feature.iconName] || GraduationCap;

            return (
              <div
                key={feature.number}
                className="group relative rounded-3xl p-6 bg-slate-950/70 hover:bg-slate-900 border border-slate-800/90 hover:border-indigo-500/40 transition-all duration-300 shadow-lg hover:shadow-indigo-500/15 flex flex-col justify-between hover:-translate-y-1.5"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-2xl font-black font-mono text-slate-700 group-hover:text-indigo-400 transition-colors">
                      {feature.number}
                    </span>
                    {feature.badge && (
                      <span className="text-[10px] uppercase font-extrabold tracking-wider px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                        {feature.badge}
                      </span>
                    )}
                  </div>

                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-sm">
                    <Icon className="w-6 h-6" />
                  </div>

                  <h3 className="text-lg font-bold text-white mb-2 group-hover:text-indigo-200 transition-colors">
                    {feature.title}
                  </h3>

                  <p className="text-xs text-slate-400 leading-relaxed">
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
