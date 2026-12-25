import React, { useState, useEffect } from 'react';
import { 
  Sparkles, X, Volume2, Award, VolumeX 
} from 'lucide-react';
import { CuteOwlMascot } from './CuteOwlMascot.tsx';
import type { UserPlan } from '../types.ts';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface MascotProps {
  mood?: 'idle' | 'happy' | 'thinking' | 'waving';
  onAskMascot?: (prompt: string) => void;
  onOpenPricing?: () => void;
  onOpenQuiz?: () => void;
  userPlan?: UserPlan;
  requestsLeft?: number;
  maxRequests?: number;
}

const MASCOT_PHRASES_RU = [
  'Привет! Я сова Архи — меня создал и обучил Амаржаргал, чтобы я помогал тебе в любых науках! 🦉✨',
  'Знаешь ли ты, что свет от Солнца долетает до Земли ровно за 8 минут и 20 секунд? ☀️',
  'Если задача по физике или геометрии кажется сложной — не переживай, разберём её по шагам! 📐',
  'В 1869 году Менделеев создал периодическую таблицу, предугадав свойства ещё не открытых элементов! 🧪',
  'Сердце синего кита размером с небольшой легковой автомобиль, а весит около тонны! 🐋',
  'Хочешь проверить себя? Сыграй со мной в викторину у доски — проверим твои знания! 🦉🎯',
  'Эйнштейн говорил: главное — не переставать задавать вопросы. Любопытство дано нам не просто так! 🌌',
  'Один байт информации — это ровно 8 бит. В мире кода всё подчиняется строгой гармонии! 💻',
];

const MASCOT_PHRASES_MN = [
  'Сайн байна уу! Би бол Архи шар шувуу — намайг Амаржаргал бүтээж, чамд туслуулахаар сургасан! 🦉✨',
  'Нарны гэрэл Дэлхийд хүрэхэд ердөө 8 минут 20 секунд зарцуулдгийг чи мэдэх үү? ☀️',
  'Физик, геометр, математикийн бодлого хэцүү санагдвал бүү санаа зов, хамтдаа алхам алхмаар бодъё! 📐',
  '1869 онд Менделеев үелэх системийг нээж, хараахан нээгдээгүй байсан элементүүдийн шинж чанарыг урьдчилан таамагласан байдаг! 🧪',
  'Хөх халимны зүрх суудлын жижиг автомашинтай адил хэмжээтэй, 1 тонн орчим жинтэй байдаг! 🐋',
  'Мэдлэгээ шалгах уу? Самбарын дэргэд надтай хамт сорил викторина тоглоцгооё! 🦉🎯',
  'Эйнштейн: «Хамгийн гол нь асуулт асуухаа хэзээ ч бүү зогсоо. Сониуч зан бол хүн төрөлхтний хамгийн том бэлэг» гэж хэлсэн! 🌌',
  'Нэг байт мэдээлэл нь яг 8 бит байдаг. Кодын ертөнцөд бүх зүйл төгс зохицолтой! 💻',
];

const MASCOT_PHRASES_EN = [
  'Hi! I am Archi the Owl — created and trained by Amarjargal to help you master any science! 🦉✨',
  'Did you know sunlight takes just 8 minutes and 20 seconds to reach Earth? ☀️',
  'If physics or geometry feels tough — no worries, we will break it down step by step! 📐',
  'In 1869 Mendeleev created the periodic table and predicted properties of undiscovered elements! 🧪',
  'A blue whale’s heart is about the size of a compact car and weighs nearly a ton! 🐋',
  'Want to test yourself? Play an interactive board quiz with me and check your skills! 🦉🎯',
  'Einstein said: never stop questioning. Curiosity exists for a reason! 🌌',
  'One byte equals 8 bits. In the world of code, everything follows strict harmony! 💻',
];

export const Mascot: React.FC<MascotProps> = ({
  mood = 'idle',
  onAskMascot,
  onOpenPricing: _onOpenPricing,
  onOpenQuiz,
  userPlan: _userPlan = 'free',
  requestsLeft: _requestsLeft = 15,
  maxRequests: _maxRequests = 15,
}) => {
  const { lang, tr } = useLanguage();

  const phrasesList =
    lang === 'mn' ? MASCOT_PHRASES_MN : lang === 'en' ? MASCOT_PHRASES_EN : MASCOT_PHRASES_RU;

  const defaultBubbleText = tr(
    'Привет! Я сова Архи — твой проводник в мир знаний. Нажми на меня, чтобы узнать факт дня или сыграть в квиз! ✨',
    'Сайн байна уу! Би бол Архи шар шувуу — таны мэдлэгийн ертөнцийн хөтөч. Өдрийн сонирхолтой баримт унших эсвэл квиз тоглох бол над дээр дараарай! ✨',
    'Hi! I am Archi the Owl — your guide to the world of science. Click me for a daily fact or to play a quiz! ✨'
  );

  const [currentMood, setCurrentMood] = useState<'idle' | 'happy' | 'thinking' | 'waving'>(mood);
  const [bubbleText, setBubbleText] = useState<string>(defaultBubbleText);
  const [isBubbleVisible, setIsBubbleVisible] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [isBlinking, setIsBlinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [sparkleCount, setSparkleCount] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isWinking, setIsWinking] = useState(false);
  const [isWelcoming, setIsWelcoming] = useState(true);

  useEffect(() => {
    setCurrentMood(mood);
  }, [mood]);

  useEffect(() => {
    setBubbleText(defaultBubbleText);
  }, [defaultBubbleText]);

  // Initial welcoming gesture when mascot appears
  useEffect(() => {
    const welcomeTimer = setTimeout(() => {
      setIsWelcoming(false);
    }, 4500);
    return () => clearTimeout(welcomeTimer);
  }, []);

  // Periodic natural multi-frame blinking and playful winking
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 160);
    }, 3800);

    const winkInterval = setInterval(() => {
      if (!isHovered && Math.random() > 0.4) {
        setIsWinking(true);
        setTimeout(() => setIsWinking(false), 500);
      }
    }, 8000);

    return () => {
      clearInterval(blinkInterval);
      clearInterval(winkInterval);
    };
  }, [isHovered]);

  const handleMascotClick = () => {
    setCurrentMood('happy');
    setSparkleCount((c) => c + 1);
    const next = (phraseIndex + 1) % phrasesList.length;
    setPhraseIndex(next);
    setBubbleText(phrasesList[next]);
    setIsBubbleVisible(true);
    setTimeout(() => setCurrentMood('idle'), 2400);
  };

  const handleQuickQuestion = (text: string) => {
    if (onAskMascot) {
      onAskMascot(text);
      setIsBubbleVisible(false);
    }
  };

  const handleVoiceBubble = () => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = bubbleText.replace(/[\u{1F300}-\u{1F9FF}]/gu, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = lang === 'mn' ? 'mn-MN' : lang === 'en' ? 'en-US' : 'ru-RU';
    utterance.pitch = 1.15;
    utterance.rate = 1.05;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  if (isMinimized) {
    return (
      <button
        type="button"
        onClick={() => setIsMinimized(false)}
        className="fixed bottom-5 right-5 z-40 px-3.5 py-2 rounded-xl bg-white dark:bg-[#121418] hover:bg-slate-50 dark:hover:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA] shadow-lg transition-colors cursor-pointer border border-[#E2E8F0] dark:border-[#262A33] flex items-center gap-2 text-xs font-semibold"
        title={tr('Открыть помощника Архи', 'Архи туслахыг нээх', 'Open Archi assistant')}
      >
        <Sparkles className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
        <span>{tr('Архи', 'Архи', 'Archi')}</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end pointer-events-none select-none">
      {/* Speech Bubble */}
      {isBubbleVisible && (
        <div className="pointer-events-auto mb-3 max-w-xs sm:max-w-sm rounded-xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] shadow-xl p-4 text-xs text-[#0F172A] dark:text-[#F4F1EA] animate-fadeIn relative mr-2">
          {/* Bubble Header */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr('Архи · Помощник обсерватории', 'Архи · Мэдлэгийн туслах', 'Archi · Observatory Assistant')}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleVoiceBubble}
                className="text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] p-1 rounded hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer"
                title={
                  isSpeaking
                    ? tr('Остановить', 'Зогсоох', 'Stop')
                    : tr('Озвучить', 'Сонсох', 'Listen')
                }
              >
                {isSpeaking ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsBubbleVisible(false)}
                className="text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] p-1 rounded hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer"
                title={tr('Закрыть', 'Хаах', 'Close')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Bubble Message */}
          <div className="leading-relaxed text-[#475569] dark:text-[#B8B3A8] font-medium text-xs sm:text-[13px]">
            <ScientificMarkdown content={bubbleText} inlineOnly />
          </div>

          {/* Interactive Fast Actions */}
          <div className="mt-3 pt-2.5 border-t border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() =>
                handleQuickQuestion(
                  tr(
                    'Расскажи интересный исторический или научный факт!',
                    'Шинжлэх ухааны нэг сонирхолтой баримт хэлж өгөөч!',
                    'Tell me an interesting historical or scientific fact!'
                  )
                )
              }
              className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] hover:bg-slate-100 dark:hover:bg-[#232730] text-[#0F172A] dark:text-[#F4F1EA] border border-[#E2E8F0] dark:border-[#262A33] transition-colors cursor-pointer"
            >
              {tr('Совет Архи', 'Архигийн зөвлөгөө', 'Archi Tip')}
            </button>

            <button
              type="button"
              onClick={() =>
                handleQuickQuestion(
                  tr(
                    'Расскажи самое удивительное научное открытие!',
                    'Хүн төрөлхтний хамгийн гайхалтай нээлтийн талаар ярьж өгөөч!',
                    'Tell me about the most amazing scientific discovery!'
                  )
                )
              }
              className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] hover:bg-slate-100 dark:hover:bg-[#232730] text-[#0F172A] dark:text-[#F4F1EA] border border-[#E2E8F0] dark:border-[#262A33] transition-colors cursor-pointer"
            >
              {tr('Факт дня', 'Өдрийн баримт', 'Fact of the Day')}
            </button>

            {onOpenQuiz && (
              <button
                type="button"
                onClick={() => {
                  onOpenQuiz();
                  setIsBubbleVisible(false);
                }}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] text-white transition-colors cursor-pointer"
              >
                {tr('Сыграть в квиз', 'Квиз тоглох', 'Play Quiz')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mascot Animated Character */}
      <div
        className="pointer-events-auto relative group cursor-pointer flex flex-col items-center"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={handleMascotClick}
      >
        <div className="mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border border-[#E2E8F0] dark:border-[#262A33] flex items-center gap-1">
            <Award className="w-3 h-3 text-[#1D4ED8] dark:text-[#3B82F6]" />
            <span>{tr('Амаржаргал', 'Амаржаргал', 'Amarjargal')}</span>
          </span>
        </div>

        {sparkleCount > 0 && (
          <div className="absolute -top-3 right-0 text-amber-500 animate-bounce pointer-events-none text-xs">
            ✨
          </div>
        )}

        <div className="relative">
          <div className="w-16 h-16 sm:w-20 sm:h-20 transition-transform duration-300 group-hover:scale-105 active:scale-95">
            <CuteOwlMascot
              emotion={isWelcoming ? 'waving' : isWinking ? 'happy' : currentMood}
              isWinking={isWinking || isBlinking}
              isSpeaking={isSpeaking}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsMinimized(true);
            setIsBubbleVisible(false);
          }}
          className="mt-1 opacity-0 group-hover:opacity-100 text-[11px] text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] px-2 py-0.5 rounded bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] transition-opacity cursor-pointer"
        >
          {tr('Свернуть', 'Нуух', 'Minimize')}
        </button>
      </div>
    </div>
  );
};
