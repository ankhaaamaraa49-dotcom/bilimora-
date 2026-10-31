import type { FontPairingConfig, PresentationFontFamily } from '../types.ts';

export const PRESENTATION_FONTS: FontPairingConfig[] = [
  {
    id: 'montserrat',
    name: 'Montserrat + Inter',
    badge: 'Современный Премиум',
    titleFont: "'Montserrat', sans-serif",
    bodyFont: "'Inter', sans-serif",
    description: 'Плотный, геометрический заголовок с высокой читаемостью тезисов. Идеален для бизнеса, докладов и ключевых идей.',
    previewClass: 'font-["Montserrat"]',
  },
  {
    id: 'playfair',
    name: 'Playfair Display + Inter',
    badge: 'Академическая Антиква',
    titleFont: "'Playfair Display', serif",
    bodyFont: "'Inter', sans-serif",
    description: 'Классическая благородная антиква с элегантными засечками. Идеальна для истории, гуманитарных наук, литературы и медицины.',
    previewClass: 'font-["Playfair_Display"]',
  },
  {
    id: 'space',
    name: 'Space Grotesk + Inter',
    badge: 'Техно & Футуризм',
    titleFont: "'Space Grotesk', sans-serif",
    bodyFont: "'Inter', sans-serif",
    description: 'Характерный дисплейный гротеск для IT-стартапов, физики, космоса, ИИ и передовой науки.',
    previewClass: 'font-["Space_Grotesk"]',
  },
  {
    id: 'jetbrains',
    name: 'JetBrains Mono + Sans',
    badge: 'Инженерия & Код',
    titleFont: "'JetBrains Mono', monospace",
    bodyFont: "'Plus Jakarta Sans', sans-serif",
    description: 'Инженерный моноширинный акцент для программирования, математики, архитектуры и системного анализа.',
    previewClass: 'font-["JetBrains_Mono"]',
  },
  {
    id: 'jakarta',
    name: 'Plus Jakarta Sans',
    badge: 'Швейцарский Стандарт',
    titleFont: "'Plus Jakarta Sans', sans-serif",
    bodyFont: "'Plus Jakarta Sans', sans-serif",
    description: 'Сбалансированный неогротеск международного уровня с безупречной контрастностью и легким восприятием.',
    previewClass: 'font-["Plus_Jakarta_Sans"]',
  },
];

export const getFontConfig = (fontId?: PresentationFontFamily): FontPairingConfig => {
  return PRESENTATION_FONTS.find((f) => f.id === fontId) || PRESENTATION_FONTS[0];
};
