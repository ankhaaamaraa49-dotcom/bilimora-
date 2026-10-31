import React, { useState, useEffect } from 'react';
import { 
  Sparkles, X, Award, CheckCircle2, AlertCircle, RefreshCw, 
  Trophy, ArrowRight, Zap, Volume2, VolumeX, Clock, Flame, 
  Users, BookOpen, BrainCircuit, Shuffle 
} from 'lucide-react';
import { CuteOwlMascot, type OwlEmotion } from './CuteOwlMascot.tsx';

export interface QuizQuestion {
  id: number;
  subject: string;
  difficulty: 'легкий' | 'средний' | 'сложный';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  joke: string;
}

const INITIAL_FALLBACK_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    subject: 'История',
    difficulty: 'средний',
    question: 'Какой ключевой переломный момент произошел в ходе Сталинградской битвы (1942–1943 гг.)?',
    options: [
      'Окружение и капитуляция 6-й армии фельдмаршала Паулюса',
      'Первое боевое применение реактивной артиллерии "Катюша"',
      'Подписание сепаратного мирного соглашения',
      'Танковое сражение под Прохоровкой на Курской дуге'
    ],
    correctIndex: 0,
    explanation: 'Сталинградская битва завершилась окружением и ликвидацией 300-тысячной группировки врага под командованием Паулюса, что переломило ход всей войны!',
    joke: 'Фельдмаршал Паулюс пытался вызвать техподдержку, но связь в котлах не работала! 📶❌'
  },
  {
    id: 2,
    subject: 'Физика',
    difficulty: 'легкий',
    question: 'Какая формула выражает фундаментальный закон взаимосвязи массы и энергии Альберта Эйнштейна?',
    options: [
      'F = ma',
      'E = mc²',
      'S = vt',
      'U = IR'
    ],
    correctIndex: 1,
    explanation: 'Энергия (E) равна произведению массы (m) на квадрат скорости света (c). Это краеугольный камень современной физики!',
    joke: 'Эйнштейн знал толк в уравнениях, но шнурки на ботинках завязывать терпеть не мог! 👟🌀'
  },
  {
    id: 3,
    subject: 'Химия',
    difficulty: 'легкий',
    question: 'Кто в 1869 году сформулировал фундаментальный периодический закон химических элементов?',
    options: [
      'Антуан Лавуазье',
      'Мария Склодовская-Кюри',
      'Дмитрий Иванович Менделеев',
      'Михаил Ломоносов'
    ],
    correctIndex: 2,
    explanation: 'Д.И. Менделеев обобщил свойства элементов и создал Периодическую таблицу, предсказав свойства ещё не открытых элементов.',
    joke: 'Таблица приснилась Менделееву во сне, но студенты перед экзаменом видят её в кошмарах! 😴🧪'
  },
  {
    id: 4,
    subject: 'Астрономия',
    difficulty: 'легкий',
    question: 'Какая планета Солнечной системы находится ближе всего к Солнцу?',
    options: [
      'Венера',
      'Марс',
      'Земля',
      'Меркурий'
    ],
    correctIndex: 3,
    explanation: 'Меркурий — первая планета от Солнца и самая маленькая планета земной группы в нашей системе.',
    joke: 'На Меркурии жарко днем и морозно ночью — идеальное место для тех, кто не может определиться с погодой! ☀️❄️'
  },
  {
    id: 5,
    subject: 'Биология',
    difficulty: 'средний',
    question: 'Какой органоид клетки образно называют её главной "энергетической станцией"?',
    options: [
      'Рибосома',
      'Митохондрия',
      'Комплекс Гольджи',
      'Ядрышко'
    ],
    correctIndex: 1,
    explanation: 'В митохондриях происходит окислительное фосфорилирование и синтез молекул АТФ — основного переносчика энергии в клетке.',
    joke: 'Митохондрия синтезирует АТФ быстрее, чем школьник перед контрольной поглощает шоколад! ⚡🍫'
  },
  {
    id: 6,
    subject: 'Информатика',
    difficulty: 'легкий',
    question: 'Чему равен ровно один байт в компьютерных битах?',
    options: [
      '4 бита',
      '16 бит',
      '8 бит',
      '10 бит'
    ],
    correctIndex: 2,
    explanation: 'Один байт состоит из 8 бит. Это общепринятая стандартная единица измерения объема цифровой информации.',
    joke: 'В байте ровно 8 бит, как 8 лапок у дружелюбного паучка, плетущего мировую паутину интернета! 🕷️💻'
  }
];

const QUIZ_SUBJECTS = [
  'Все предметы',
  'История',
  'Физика',
  'Астрономия',
  'Химия',
  'Биология',
  'Информатика',
  'География',
  'Литература'
];

interface OwlQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OwlQuizModal: React.FC<OwlQuizModalProps> = ({ isOpen, onClose }) => {
  const [questions, setQuestions] = useState<QuizQuestion[]>(INITIAL_FALLBACK_QUESTIONS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(20);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMultiplayerMode, setIsMultiplayerMode] = useState(false);
  const [owlEmotion, setOwlEmotion] = useState<OwlEmotion>('idle');
  const [selectedSubject, setSelectedSubject] = useState('Все предметы');
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);

  const currentQ = questions[currentIndex] || INITIAL_FALLBACK_QUESTIONS[0];

  // Randomize / shuffle answers helper
  const shuffleQuestionOptions = (qList: QuizQuestion[]): QuizQuestion[] => {
    return qList.map((q) => {
      const correctText = q.options[q.correctIndex] || q.options[0];
      const opts = [...q.options];
      for (let i = opts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [opts[i], opts[j]] = [opts[j], opts[i]];
      }
      const newCorrectIndex = opts.indexOf(correctText);
      return {
        ...q,
        options: opts,
        correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
      };
    });
  };

  // Generate / Fetch dynamic questions via server endpoint
  const handleGenerateQuestions = async (subject: string = selectedSubject) => {
    setIsGeneratingQuiz(true);
    setOwlEmotion('thinking');
    try {
      const res = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subject === 'Все предметы' ? 'Школьные науки и открытия' : subject,
          count: 6,
          difficulty: 'средний',
        }),
      });

      if (!res.ok) throw new Error('Ошибка генерации викторины');
      const data = await res.json();
      if (data.questions && Array.isArray(data.questions) && data.questions.length > 0) {
        // Guarantee each question has 4 options and shuffle
        const shuffled = shuffleQuestionOptions(data.questions);
        setQuestions(shuffled);
        setCurrentIndex(0);
        setSelectedOption(null);
        setIsAnswered(false);
        setScore(0);
        setStreak(0);
        setQuizFinished(false);
        setTimeLeft(20);
        setOwlEmotion('happy');
      }
    } catch (err) {
      console.warn('Using client-side shuffled question bank:', err);
      const shuffledFallback = shuffleQuestionOptions(INITIAL_FALLBACK_QUESTIONS);
      setQuestions(shuffledFallback);
      setCurrentIndex(0);
      setSelectedOption(null);
      setIsAnswered(false);
      setTimeLeft(20);
      setOwlEmotion('idle');
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  // Update owl emotion based on game state
  useEffect(() => {
    if (quizFinished) {
      setOwlEmotion('happy');
    } else if (isAnswered) {
      setOwlEmotion(selectedOption === currentQ.correctIndex ? 'happy' : 'sad');
    } else {
      setOwlEmotion(selectedOption !== null ? 'thinking' : 'idle');
    }
  }, [quizFinished, isAnswered, selectedOption, currentQ]);

  const getOwlDialogue = () => {
    if (isGeneratingQuiz) return 'Генерирую свежие вопросы по теме... 🧠✨';
    switch (owlEmotion) {
      case 'thinking': return 'Хм-м… сосредоточься, ты точно знаешь ответ! 💡';
      case 'happy': return 'Великолепно! В яблочко! +Очки скорости! 🎉';
      case 'sad': return 'Упс! Ничего страшного, учимся на ошибках! 🦉';
      default: return 'Время идёт! Выбирай один из 4 вариантов! ⚡';
    }
  };

  // Timer countdown
  useEffect(() => {
    if (!isOpen || quizFinished || isAnswered || isGeneratingQuiz) return;

    if (timeLeft <= 0) {
      // Time's up! Mark as incorrect automatically
      handleSelectOption(-1);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, quizFinished, isAnswered, timeLeft, isGeneratingQuiz]);

  if (!isOpen) return null;

  const handleSelectOption = (index: number) => {
    if (isAnswered || isGeneratingQuiz) return;
    setSelectedOption(index);
    setIsAnswered(true);

    if (index === currentQ.correctIndex) {
      // Points calculation based on speed (500 to 1000 points)
      const speedBonus = Math.round(500 + (timeLeft / 20) * 500);
      setScore((s) => s + speedBonus);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setTimeLeft(20);
    } else {
      setQuizFinished(true);
    }
  };

  const restartQuiz = () => {
    // Reshuffle questions and answer order on restart
    const shuffled = shuffleQuestionOptions(questions);
    setQuestions(shuffled);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setStreak(0);
    setQuizFinished(false);
    setTimeLeft(20);
  };

  const handleSpeakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const clean = text.replace(/[\u{1F300}-\u{1F9FF}]/gu, '');
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'ru-RU';
    utter.rate = 1.05;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  // 4 Vibrant answer button styles (Red, Blue, Amber, Emerald)
  const optionColors = [
    { bg: 'bg-rose-600 hover:bg-rose-500 border-rose-400', shadow: 'shadow-rose-950/50', icon: 'А', label: 'Вариант А' },
    { bg: 'bg-blue-600 hover:bg-blue-500 border-blue-400', shadow: 'shadow-blue-950/50', icon: 'Б', label: 'Вариант Б' },
    { bg: 'bg-amber-500 hover:bg-amber-400 border-amber-300', shadow: 'shadow-amber-950/50', icon: 'В', label: 'Вариант В' },
    { bg: 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400', shadow: 'shadow-emerald-950/50', icon: 'Г', label: 'Вариант Г' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-md animate-fadeIn overflow-y-auto">
      <div className="relative w-full max-w-4xl rounded-3xl bg-slate-900 border border-indigo-500/40 shadow-2xl shadow-indigo-950/90 overflow-hidden flex flex-col my-auto">
        
        {/* Quiz Modal Header */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-600 to-amber-500 flex items-center justify-center shadow-lg text-white font-black text-xl animate-pulse">
              🦉
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-white tracking-wide">
                  БИТВА ЗНАТОКОВ: СОВА АРХИ & УЧИТЕЛЬ
                </h3>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                  Интеллектуальный Квиз
                </span>
              </div>
              <p className="text-xs text-slate-400">Школьная викторина с 4 вариантами ответа, таймером и очками скорости</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            {/* Dynamic Question Generation Button */}
            <button
              onClick={() => handleGenerateQuestions(selectedSubject)}
              disabled={isGeneratingQuiz}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="Подобрать новый набор вопросов"
            >
              {isGeneratingQuiz ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Подбираем вопросы…</span>
                </>
              ) : (
                <>
                  <Shuffle className="w-3.5 h-3.5 text-amber-300" />
                  <span>Новые вопросы</span>
                </>
              )}
            </button>

            {/* Multiplayer Room Prep Toggle */}
            <button
              onClick={() => setIsMultiplayerMode(!isMultiplayerMode)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                isMultiplayerMode 
                  ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/50' 
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
              title="Классный режим викторины"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{isMultiplayerMode ? 'Режим класса (Онлайн)' : 'Классный режим'}</span>
            </button>

            <button
              onClick={() => {
                if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                onClose();
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Subject Filter Bar */}
        <div className="px-6 py-2.5 bg-slate-950/60 border-b border-slate-800 flex items-center gap-2 overflow-x-auto text-xs no-scrollbar">
          <span className="text-[11px] font-bold text-slate-400 shrink-0 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 text-indigo-400" /> Предмет:
          </span>
          {QUIZ_SUBJECTS.map((subj) => {
            const isSel = selectedSubject === subj;
            return (
              <button
                key={subj}
                onClick={() => {
                  setSelectedSubject(subj);
                  handleGenerateQuestions(subj);
                }}
                disabled={isGeneratingQuiz}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  isSel
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
                }`}
              >
                {subj}
              </button>
            );
          })}
        </div>

        {/* Main Quiz Area */}
        <div className="p-4 sm:p-8 bg-slate-900/95 flex flex-col gap-6 flex-1">
          
          {isMultiplayerMode && (
            <div className="p-3 rounded-2xl bg-indigo-950/60 border border-indigo-500/40 text-xs text-indigo-200 flex items-center justify-between animate-fadeIn">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span>Комната викторины активна. ПИН-код класса: <strong className="text-white font-mono tracking-wider">#OWL-8842</strong></span>
              </div>
              <span className="text-[10px] text-slate-400">Одиночный и командный раунд</span>
            </div>
          )}

          {!quizFinished ? (
            <>
              {/* Top Stats Bar: Progress, Timer, Score, Streak */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-medium">Вопрос</span>
                  <span className="text-sm font-black text-indigo-300">{currentIndex + 1} / {questions.length}</span>
                </div>

                <div className={`bg-slate-950/80 border rounded-2xl p-3 flex items-center justify-between transition-all ${
                  timeLeft <= 5 ? 'border-rose-500 animate-pulse bg-rose-950/20' : 'border-slate-800'
                }`}>
                  <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>Таймер</span>
                  </span>
                  <span className={`text-sm font-black font-mono ${timeLeft <= 5 ? 'text-rose-400' : 'text-amber-400'}`}>
                    00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}
                  </span>
                </div>

                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                    <Trophy className="w-3.5 h-3.5 text-yellow-400" />
                    <span>Очки</span>
                  </span>
                  <span className="text-sm font-black text-yellow-300">{score}</span>
                </div>

                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-orange-400" />
                    <span>Серия</span>
                  </span>
                  <span className="text-sm font-black text-orange-400">x{streak}</span>
                </div>
              </div>

              {/* Blackboard & Animated Owl Teacher Section */}
              <div className="relative rounded-3xl bg-emerald-950/50 border-4 border-amber-900/70 p-5 shadow-2xl flex flex-col md:flex-row items-center gap-5">
                {/* Owl Character (High-Fidelity Animated Mascot) */}
                <div className="relative shrink-0 flex flex-col items-center">
                  <div className="relative">
                    <CuteOwlMascot 
                      emotion={owlEmotion} 
                      size={120} 
                      isWaving={quizFinished || (isAnswered && selectedOption === currentQ.correctIndex)}
                      isWinking={isAnswered && selectedOption === currentQ.correctIndex}
                    />
                    
                    {/* Live speech bubble from Owl */}
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 rounded-full bg-slate-950/95 border border-amber-400/60 text-[11px] font-bold text-amber-300 shadow-xl pointer-events-none flex items-center gap-1.5 animate-fadeIn">
                      <span>{getOwlDialogue()}</span>
                    </div>
                  </div>

                  <div className="mt-1 text-center">
                    <span className="px-3 py-0.5 rounded-full bg-slate-950 text-[11px] font-black text-amber-300 border border-amber-500/50 shadow-md">
                      Учитель Архи
                    </span>
                    <p className="text-[10px] text-emerald-400 mt-0.5 font-medium">профессор викторины</p>
                  </div>
                </div>

                {/* Blackboard Question Prompt */}
                <div className="flex-1 bg-emerald-900/50 border border-emerald-500/30 rounded-2xl p-5 text-emerald-100 relative shadow-inner">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 bg-amber-500/15 px-2.5 py-0.5 rounded-lg border border-amber-500/30">
                        {currentQ.subject}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-300 bg-emerald-800/50 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                        Сложность: {currentQ.difficulty}
                      </span>
                    </div>
                    <button
                      onClick={() => handleSpeakText(currentQ.question)}
                      className="p-1.5 rounded-lg bg-emerald-800/60 hover:bg-emerald-700 text-emerald-200 transition-colors cursor-pointer flex items-center gap-1 text-xs"
                      title="Озвучить вопрос"
                    >
                      {isSpeaking ? <VolumeX className="w-4 h-4 text-amber-300 animate-pulse" /> : <Volume2 className="w-4 h-4" />}
                      <span>Читать</span>
                    </button>
                  </div>

                  <h2 className="text-base sm:text-lg font-black text-white leading-snug">
                    {currentQ.question}
                  </h2>
                </div>
              </div>

              {/* 4 Distinct Answer Choice Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {currentQ.options.map((opt, idx) => {
                  let btnColorClass = optionColors[idx].bg + ' text-white shadow-lg ' + optionColors[idx].shadow;
                  let ringEffect = '';

                  if (isAnswered) {
                    if (idx === currentQ.correctIndex) {
                      btnColorClass = 'bg-emerald-600 text-white border-emerald-300 shadow-2xl scale-[1.02]';
                      ringEffect = 'ring-4 ring-emerald-400';
                    } else if (idx === selectedOption) {
                      btnColorClass = 'bg-rose-600 text-white border-rose-300 shadow-2xl opacity-90';
                      ringEffect = 'ring-4 ring-rose-400';
                    } else {
                      btnColorClass = 'bg-slate-900/80 text-slate-500 border-slate-800 opacity-40';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectOption(idx)}
                      disabled={isAnswered || isGeneratingQuiz}
                      className={`relative p-4 sm:p-5 rounded-2xl border-2 font-bold text-left transition-all duration-200 cursor-pointer flex items-center gap-4 ${btnColorClass} ${ringEffect}`}
                    >
                      <span className="w-9 h-9 rounded-xl bg-black/30 border border-white/20 text-white font-black text-sm shrink-0 flex items-center justify-center shadow-inner">
                        {optionColors[idx].icon}
                      </span>
                      <span className="flex-1 text-sm sm:text-base leading-snug font-medium">
                        {opt}
                      </span>
                      {isAnswered && idx === currentQ.correctIndex && (
                        <CheckCircle2 className="w-6 h-6 text-white shrink-0 animate-bounce" />
                      )}
                      {isAnswered && idx === selectedOption && idx !== currentQ.correctIndex && (
                        <AlertCircle className="w-6 h-6 text-white shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Explanation & Next Step Banner after answering */}
              {isAnswered && (
                <div className="p-5 rounded-3xl bg-slate-950/90 border border-indigo-500/50 animate-fadeIn space-y-3 shadow-xl">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-black text-sm">
                      {selectedOption === currentQ.correctIndex ? (
                        <span className="text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-5 h-5" /> Правильно! +Бонус за скорость! 🎉
                        </span>
                      ) : (
                        <span className="text-rose-400 flex items-center gap-1.5">
                          <AlertCircle className="w-5 h-5" /> Время вышло или ответ неверный. Правильный — зелёный!
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
                    {currentQ.explanation}
                  </p>

                  <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-300 italic flex items-center justify-between">
                    <span>🦉 Шутка учителя Архи: {currentQ.joke}</span>
                    <button
                      onClick={() => handleSpeakText(currentQ.explanation + '. ' + currentQ.joke)}
                      className="p-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-[10px]"
                    >
                      🔊 Слушать
                    </button>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={handleNext}
                      className="px-6 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white font-extrabold text-sm shadow-xl flex items-center gap-2 cursor-pointer transform hover:scale-105 transition-all"
                    >
                      <span>{currentIndex < questions.length - 1 ? 'Следующий вопрос' : 'Итоги викторины'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Final Scoreboard Screen */
            <div className="py-8 text-center space-y-6 animate-fadeIn">
              <div className="flex items-center justify-center gap-4">
                <CuteOwlMascot emotion="happy" size={130} />
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-400 via-orange-500 to-red-500 flex items-center justify-center shadow-2xl text-4xl animate-bounce border-2 border-amber-300">
                  🏆
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black text-white">Викторина завершена!</h2>
                <p className="text-sm text-slate-300 max-w-md mx-auto">
                  Сова Архи в восторге от ваших знаний! Ваш итоговый результат в интеллектуальной битве:
                </p>
              </div>

              <div className="inline-flex flex-col items-center p-6 rounded-3xl bg-slate-950 border border-amber-500/40 shadow-2xl">
                <span className="text-xs uppercase font-extrabold tracking-widest text-slate-400">Набрано очков</span>
                <span className="text-4xl sm:text-5xl font-black text-amber-400 mt-1">{score}</span>
                <span className="text-xs text-emerald-400 mt-2 font-semibold">🔥 Максимальная серия: x{streak}</span>
              </div>

              <div className="flex flex-wrap justify-center gap-4 pt-4">
                <button
                  onClick={restartQuiz}
                  className="px-6 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-extrabold text-sm flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Переиграть эти вопросы</span>
                </button>

                <button
                  onClick={() => handleGenerateQuestions(selectedSubject)}
                  className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white font-extrabold text-sm shadow-xl flex items-center gap-2 cursor-pointer transform hover:scale-105 transition-all"
                >
                  <Shuffle className="w-4 h-4 text-amber-300" />
                  <span>Сгенерировать новые вопросы</span>
                </button>

                <button
                  onClick={() => {
                    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                    onClose();
                  }}
                  className="px-6 py-3.5 rounded-2xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 font-extrabold text-sm cursor-pointer"
                >
                  Вернуться на сайт
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
