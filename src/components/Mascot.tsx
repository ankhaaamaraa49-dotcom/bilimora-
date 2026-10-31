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

export const Mascot: React.FC<MascotProps> = ({
  mood = 'idle',
  onAskMascot,
  onOpenPricing,
  onOpenQuiz,
  userPlan = 'free',
  requestsLeft = 15,
  maxRequests = 15,
}) => {
  const { lang, t } = useLanguage();
  const isMn = lang === 'mn';

  const phrasesList = isMn ? MASCOT_PHRASES_MN : MASCOT_PHRASES_RU;

  const [currentMood, setCurrentMood] = useState<'idle' | 'happy' | 'thinking' | 'waving'>(mood);
  const [bubbleText, setBubbleText] = useState<string>(
    isMn
      ? 'Сайн байна уу! Би бол Архи шар шувуу — таны мэдлэгийн ертөнцийн хөтөч. Өдрийн сонирхолтой баримт унших эсвэл квиз тоглох бол над дээр дараарай! ✨'
      : 'Привет! Я сова Архи — твой проводник в мир знаний. Нажми на меня, чтобы узнать факт дня или сыграть в квиз! ✨'
  );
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
    setBubbleText(
      isMn
        ? 'Сайн байна уу! Би бол Архи шар шувуу — таны мэдлэгийн ертөнцийн хөтөч. Өдрийн сонирхолтой баримт унших эсвэл квиз тоглох бол над дээр дараарай! ✨'
        : 'Привет! Я сова Архи — твой проводник в мир знаний. Нажми на меня, чтобы узнать факт дня или сыграть в квиз! ✨'
    );
  }, [isMn]);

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
    utterance.lang = isMn ? 'mn-MN' : 'ru-RU';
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
        onClick={() => setIsMinimized(false)}
        className="fixed bottom-5 right-5 z-40 p-3 rounded-full bg-gradient-to-tr from-indigo-600 via-violet-600 to-amber-500 text-white shadow-2xl hover:scale-110 active:scale-95 transition-all cursor-pointer border-2 border-indigo-400/80 group"
        title="Нээх"
      >
        <Sparkles className="w-6 h-6 animate-spin text-amber-300" style={{ animationDuration: '6s' }} />
        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-400 rounded-full ring-2 ring-slate-900 animate-pulse" />
        <span className="absolute -bottom-1 -left-1 px-1.5 py-0.2 rounded-full bg-slate-950 text-[9px] font-bold text-amber-300 border border-amber-500/40">
          Архи
        </span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end pointer-events-none select-none">
      {/* Speech Bubble */}
      {isBubbleVisible && (
        <div className="pointer-events-auto mb-3 max-w-xs sm:max-w-sm rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-indigo-500/40 shadow-2xl shadow-indigo-950/80 p-4 text-xs text-slate-100 animate-fadeIn relative mr-2">
          {/* Bubble Header */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 font-bold text-indigo-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="bg-gradient-to-r from-indigo-300 to-violet-200 bg-clip-text text-transparent">
                {isMn ? 'Архи (Мэдлэгийн туслах)' : 'Архи (Маскот Энциклопедии)'}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleVoiceBubble}
                className="text-slate-400 hover:text-amber-300 p-1 rounded hover:bg-slate-800 transition-colors cursor-pointer"
                title={isSpeaking ? 'Зогсоох' : 'Сонсох'}
              >
                {isSpeaking ? (
                  <VolumeX className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                onClick={() => setIsBubbleVisible(false)}
                className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors cursor-pointer"
                title="Хаах"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Bubble Message */}
          <div className="leading-relaxed text-slate-200 font-medium text-xs sm:text-[13px]">
            <ScientificMarkdown content={bubbleText} inlineOnly />
          </div>

          {/* Interactive Fast Actions */}
          <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap gap-1.5">
            <button
              onClick={() => handleQuickQuestion(isMn ? 'Шинжлэх ухааны нэг сонирхолтой баримт хэлж өгөөч!' : 'Расскажи интересный исторический или научный факт!')}
              className="text-[10px] font-bold px-2 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 transition-colors cursor-pointer flex items-center gap-1"
            >
              <span>🦉 {isMn ? 'Архигийн зөвлөгөө' : 'Совет Архи'}</span>
            </button>

            <button
              onClick={() => handleQuickQuestion(isMn ? 'Хүн төрөлхтний хамгийн гайхалтай нээлтийн талаар ярьж өгөөч!' : 'Расскажи самое удивительное научное открытие!')}
              className="text-[10px] font-semibold px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors cursor-pointer"
            >
              💡 {isMn ? 'Өдрийн баримт' : 'Факт дня'}
            </button>

            {onOpenQuiz && (
              <button
                onClick={() => {
                  onOpenQuiz();
                  setIsBubbleVisible(false);
                }}
                className="text-[10px] font-black px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 transition-colors cursor-pointer flex items-center gap-1 shadow-sm"
              >
                <span>🦉 {isMn ? 'Квиз тоглох' : 'Сыграть в квиз'}</span>
              </button>
            )}

            {userPlan === 'free' && onOpenPricing && (
              <button
                onClick={onOpenPricing}
                className="text-[10px] font-black px-2 py-1 rounded-lg bg-gradient-to-r from-amber-500/20 to-orange-500/20 hover:from-amber-500/30 hover:to-orange-500/30 text-amber-300 border border-amber-500/40 transition-colors cursor-pointer flex items-center gap-1"
              >
                <span>⭐ {isMn ? 'PRO $5' : 'PRO за $5'}</span>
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
        {/* Creator Name Tag */}
        <div className="mb-1 opacity-90 group-hover:opacity-100 transition-opacity">
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-950/90 text-amber-300 border border-amber-500/40 shadow-sm flex items-center gap-1">
            <Award className="w-2.5 h-2.5 text-amber-400" />
            <span>{isMn ? 'Зохиогч: Амаржаргал' : 'Создано: Амаржаргал'}</span>
          </span>
        </div>

        {/* Floating Sparks */}
        {sparkleCount > 0 && (
          <div className="absolute -top-3 right-0 text-amber-300 animate-bounce pointer-events-none text-xs">
            ✨
          </div>
        )}

        {/* Mascot Avatar */}
        <div className="relative">
          <div className="w-16 h-16 sm:w-20 sm:h-20 transition-transform duration-300 group-hover:scale-105 active:scale-95 drop-shadow-xl">
            <CuteOwlMascot
              mood={isWelcoming ? 'waving' : isWinking ? 'happy' : currentMood}
              isBlinking={isBlinking}
              isSpeaking={isSpeaking}
            />
          </div>

          {/* Online badge */}
          <span className="absolute bottom-1 right-1 w-3.5 h-3.5 bg-emerald-400 border-2 border-slate-900 rounded-full animate-pulse" />
        </div>

        {/* Minimize button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsMinimized(true);
            setIsBubbleVisible(false);
          }}
          className="mt-1 opacity-0 group-hover:opacity-100 text-[10px] text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-900/80 border border-slate-800 transition-opacity cursor-pointer"
        >
          {isMn ? 'Нуух' : 'Свернуть'}
        </button>
      </div>
    </div>
  );
};
