import type { FontPairingConfig, PresentationFontFamily } from '../types.ts';

export const PRESENTATION_FONTS: FontPairingConfig[] = [
  {
    id: 'montserrat',
    name: 'Montserrat + Manrope',
    badge: 'Современный Премиум',
    titleFont: "'Montserrat', sans-serif",
    bodyFont: "'Manrope', sans-serif",
    description: 'Выразительный геометрический заголовок с высокой читаемостью тезисов. Идеален для докладов, науки и бизнес-питчей.',
    previewClass: 'font-["Montserrat"]',
  },
  {
    id: 'playfair',
    name: 'Playfair Display + Manrope',
    badge: 'Академическая Антиква',
    titleFont: "'Playfair Display', serif",
    bodyFont: "'Manrope', sans-serif",
    description: 'Классическая благородная антиква с элегантными засечками. Идеальна для истории, литературы, медицины и гуманитарных наук.',
    previewClass: 'font-["Playfair_Display"]',
  },
  {
    id: 'space',
    name: 'Oswald + Manrope',
    badge: 'Динамичный TED-Стиль',
    titleFont: "'Oswald', sans-serif",
    bodyFont: "'Manrope', sans-serif",
    description: 'Плотный акцидентный заголовок с сильным ритмом для выступлений, питч-деков, технологий и космоса.',
    previewClass: 'font-["Oswald"]',
  },
  {
    id: 'jetbrains',
    name: 'JetBrains Mono + Manrope',
    badge: 'Инженерия & Код',
    titleFont: "'JetBrains Mono', monospace",
    bodyFont: "'Manrope', sans-serif",
    description: 'Инженерный моноширинный акцент с табличными цифрами для программирования, математики и системного анализа.',
    previewClass: 'font-["JetBrains_Mono"]',
  },
  {
    id: 'jakarta',
    name: 'Manrope + Cormorant',
    badge: 'Швейцарский Стандарт',
    titleFont: "'Manrope', sans-serif",
    bodyFont: "'Manrope', sans-serif",
    description: 'Сбалансированный неогротеск международного уровня с безупречной кириллицей и лёгким восприятием.',
    previewClass: 'font-["Manrope"]',
  },
];

export const getFontConfig = (fontId?: PresentationFontFamily): FontPairingConfig => {
  return PRESENTATION_FONTS.find((f) => f.id === fontId) || PRESENTATION_FONTS[0];
};
