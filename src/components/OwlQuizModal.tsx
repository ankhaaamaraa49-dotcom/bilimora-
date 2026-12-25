import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  X, CheckCircle2, AlertCircle, RefreshCw, 
  Trophy, ArrowRight, Volume2, VolumeX, Clock, Flame, 
  Users, BookOpen, Shuffle 
} from 'lucide-react';
import { CuteOwlMascot, type OwlEmotion } from './CuteOwlMascot.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';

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

interface OwlQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OwlQuizModal: React.FC<OwlQuizModalProps> = ({ isOpen, onClose }) => {
  const { language, tr } = useLanguage();

  const fallbackQuestions: QuizQuestion[] = useMemo(
    () => [
      {
        id: 1,
        subject: tr('История', 'Түүх', 'History'),
        difficulty: 'средний',
        question: tr(
          'Какой ключевой переломный момент произошел в ходе Сталинградской битвы (1942–1943 гг.)?',
          'Сталинградын тулалдааны (1942–1943 он) гол эргэлтийн мөч юу байсан бэ?',
          'What was the key turning point during the Battle of Stalingrad (1942–1943)?'
        ),
        options: [
          tr(
            'Окружение и капитуляция 6-й армии фельдмаршала Паулюса',
            'Фельдмаршал Паулюсын 6-р армийг бүсэлж буулган авсан явдал',
            'The encirclement and surrender of Field Marshal Paulus’s 6th Army'
          ),
          tr(
            'Первое боевое применение реактивной артиллерии "Катюша"',
            '"Катюша" тийрэлтэт их бууг анх удаа тулаанд хэрэглэсэн нь',
            'The first combat deployment of "Katyusha" rocket artillery'
          ),
          tr(
            'Подписание сепаратного мирного соглашения',
            'Тусдаа энхийн гэрээ байгуулсан нь',
            'The signing of a separate peace treaty'
          ),
          tr(
            'Танковое сражение под Прохоровкой на Курской дуге',
            'Курскийн цүлхэнд Прохоровкийн дэргэд болсон танкийн тулаан',
            'The tank battle at Prokhorovka in the Kursk Bulge'
          ),
        ],
        correctIndex: 0,
        explanation: tr(
          'Сталинградская битва завершилась окружением и ликвидацией 300-тысячной группировки врага под командованием Паулюса, что переломило ход всей войны!',
          'Сталинградын тулалдаан Паулюсын удирдсан 300 мянган цэргийг бүслэн устгаснаар дуусаж, дайны явцыг бүхэлд нь эргүүлсэн юм!',
          'The Battle of Stalingrad ended with the encirclement and defeat of Paulus’s 300,000-strong force, marking the decisive turning point of the war!'
        ),
        joke: tr(
          'Фельдмаршал Паулюс пытался вызвать техподдержку, но связь в котлах не работала! 📶❌',
          'Фельдмаршал Паулюс техникийн тусламж дуудах гэсэн боловч бүслэлт дотор сүлжээ барьсангүй! 📶❌',
          'Field Marshal Paulus tried calling tech support, but there was no signal inside the pocket! 📶❌'
        ),
      },
      {
        id: 2,
        subject: tr('Физика', 'Физик', 'Physics'),
        difficulty: 'легкий',
        question: tr(
          'Какая формула выражает фундаментальный закон взаимосвязи массы и энергии Альберта Эйнштейна?',
          'Альберт Эйнштейний масс ба энергийн харилцан хамаарлын суурь хуулийг ямар томьёо илэрхийлдэг вэ?',
          'Which formula expresses Albert Einstein’s fundamental mass–energy equivalence law?'
        ),
        options: ['F = ma', 'E = mc²', 'S = vt', 'U = IR'],
        correctIndex: 1,
        explanation: tr(
          'Энергия (E) равна произведению массы (m) на квадрат скорости света (c). Это краеугольный камень современной физики!',
          'Энерги (E) нь масс (m)-ыг гэрлийн хурд (c)-ын квадратаар үржүүлсэнтэй тэнцүү. Энэ бол орчин үеийн физикийн тулгын чулуу юм!',
          'Energy (E) equals mass (m) times the speed of light (c) squared — a cornerstone of modern physics!'
        ),
        joke: tr(
          'Эйнштейн знал толк в уравнениях, но шнурки на ботинках завязывать терпеть не мог! 👟🌀',
          'Эйнштейн тэгшитгэлийг гарамгай мэддэг байсан ч гутлын үдээсээ үдэх дургүй байжээ! 👟🌀',
          'Einstein mastered relativity equations, yet famously hated tying his shoelaces! 👟🌀'
        ),
      },
      {
        id: 3,
        subject: tr('Химия', 'Хими', 'Chemistry'),
        difficulty: 'легкий',
        question: tr(
          'Кто в 1869 году сформулировал фундаментальный периодический закон химических элементов?',
          '1869 онд химийн элементүүдийн үелэх суурь хуулийг хэн томьёолсон бэ?',
          'Who formulated the fundamental periodic law of chemical elements in 1869?'
        ),
        options: [
          tr('Антуан Лавуазье', 'Антуан Лавуазье', 'Antoine Lavoisier'),
          tr('Мария Склодовская-Кюри', 'Мария Склодовская-Кюри', 'Marie Skłodowska-Curie'),
          tr('Дмитрий Иванович Менделеев', 'Дмитрий Иванович Менделеев', 'Dmitri Ivanovich Mendeleev'),
          tr('Михаил Ломоносов', 'Михаил Ломоносов', 'Mikhail Lomonosov'),
        ],
        correctIndex: 2,
        explanation: tr(
          'Д.И. Менделеев обобщил свойства элементов и создал Периодическую таблицу, предсказав свойства ещё не открытых элементов.',
          'Д.И. Менделеев элементүүдийн шинж чанарыг нэгтгэн Үелэх системийг бүтээж, хараахан нээгдээгүй элементүүдийн шинж чанарыг урьдчилан хэлсэн.',
          'Dmitri Mendeleev unified elemental properties into the Periodic Table and predicted the traits of then-undiscovered elements.'
        ),
        joke: tr(
          'Таблица приснилась Менделееву во сне, но студенты перед экзаменом видят её в кошмарах! 😴🧪',
          'Хүснэгт Менделеевт зүүдэнд нь харагдсан бол оюутнууд шалгалтын өмнө хар дарсан зүүдэндээ хардаг! 😴🧪',
          'Mendeleev saw the table in a dream, while students see it in nightmares right before finals! 😴🧪'
        ),
      },
      {
        id: 4,
        subject: tr('Астрономия', 'Одон орон', 'Astronomy'),
        difficulty: 'легкий',
        question: tr(
          'Какая планета Солнечной системы находится ближе всего к Солнцу?',
          'Нарны аймгийн аль гараг Наранд хамгийн ойр оршдог вэ?',
          'Which planet in the Solar System is closest to the Sun?'
        ),
        options: [
          tr('Венера', 'Сугар', 'Venus'),
          tr('Марс', 'Ангараг', 'Mars'),
          tr('Земля', 'Дэлхий', 'Earth'),
          tr('Меркурий', 'Буд', 'Mercury'),
        ],
        correctIndex: 3,
        explanation: tr(
          'Меркурий — первая планета от Солнца и самая маленькая планета земной группы в нашей системе.',
          'Буд гараг бол Нарнаас хамгийн эхний бөгөөд манай аймаг дахь дэлхий төрлийн хамгийн жижиг гараг юм.',
          'Mercury is the innermost planet from the Sun and the smallest terrestrial planet in our Solar System.'
        ),
        joke: tr(
          'На Меркурии жарко днем и морозно ночью — идеальное место для тех, кто не может определиться с погодой! ☀️❄️',
          'Буд гараг дээр өдөр халуун, шөнө хүйтэн — цаг агаараа сонгож чаддаггүй хүмүүст яг тохирно! ☀️❄️',
          'Mercury is scorching by day and freezing by night — ideal for anyone who hates steady weather! ☀️❄️'
        ),
      },
      {
        id: 5,
        subject: tr('Биология', 'Биологи', 'Biology'),
        difficulty: 'средний',
        question: tr(
          'Какой органоид клетки образно называют её главной "энергетической станцией"?',
          'Эсийн аль эрхтэнцрийг эсийн гол "эрчим хүчний станц" хэмээн нэрлэдэг вэ?',
          'Which cell organelle is famously called the cell’s "powerhouse"?'
        ),
        options: [
          tr('Рибосома', 'Рибосом', 'Ribosome'),
          tr('Митохондрия', 'Митохондри', 'Mitochondrion'),
          tr('Комплекс Гольджи', 'Гольджийн аппарат', 'Golgi apparatus'),
          tr('Ядрышко', 'Бөөмхөн', 'Nucleolus'),
        ],
        correctIndex: 1,
        explanation: tr(
          'В митохондриях происходит окислительное фосфорилирование и синтез молекул АТФ — основного переносчика энергии в клетке.',
          'Митохондрид исэлдэн фосфоржих урвал явагдаж, эсийн гол эрчим хүч тээгч болох АТФ молекул нийлэгждэг.',
          'Mitochondria drive oxidative phosphorylation to synthesize ATP, the primary energy carrier in cells.'
        ),
        joke: tr(
          'Митохондрия синтезирует АТФ быстрее, чем школьник перед контрольной поглощает шоколад! ⚡🍫',
          'Митохондри шалгалтын өмнө сурагчийн шоколад идэхээс ч хурдан АТФ нийлэгжүүлдэг! ⚡🍫',
          'Mitochondria synthesize ATP faster than a student eats chocolate before an exam! ⚡🍫'
        ),
      },
      {
        id: 6,
        subject: tr('Информатика', 'Мэдээлэл зүй', 'Computer Science'),
        difficulty: 'легкий',
        question: tr(
          'Чему равен ровно один байт в компьютерных битах?',
          'Компьютерийн нэг байт яг хэдэн биттэй тэнцүү вэ?',
          'How many bits are in exactly one byte?'
        ),
        options: [
          tr('4 бита', '4 бит', '4 bits'),
          tr('16 бит', '16 бит', '16 bits'),
          tr('8 бит', '8 бит', '8 bits'),
          tr('10 бит', '10 бит', '10 bits'),
        ],
        correctIndex: 2,
        explanation: tr(
          'Один байт состоит из 8 бит. Это общепринятая стандартная единица измерения объема цифровой информации.',
          'Нэг байт нь 8 битээс бүрдэнэ. Энэ нь дижитал мэдээллийн хэмжээг хэмжих олон улсын стандарт нэгж юм.',
          'One byte equals 8 bits — the universal standard unit of digital information.'
        ),
        joke: tr(
          'В байте ровно 8 бит, как 8 лапок у дружелюбного паучка, плетущего мировую паутину интернета! 🕷️💻',
          'Нэг байтад яг 8 бит бий — яг л дэлхийн интернэт сүлжээг нэхэж буй найрсаг аалзны 8 хөл шиг! 🕷️💻',
          'A byte has 8 bits — just like the 8 legs of a friendly spider spinning the World Wide Web! 🕷️💻'
        ),
      },
    ],
    [tr]
  );

  const quizSubjects = useMemo(
    () => [
      { key: 'Все предметы', label: tr('Все предметы', 'Бүх хичээл', 'All subjects') },
      { key: 'История', label: tr('История', 'Түүх', 'History') },
      { key: 'Физика', label: tr('Физика', 'Физик', 'Physics') },
      { key: 'Астрономия', label: tr('Астрономия', 'Одон орон', 'Astronomy') },
      { key: 'Химия', label: tr('Химия', 'Хими', 'Chemistry') },
      { key: 'Биология', label: tr('Биология', 'Биологи', 'Biology') },
      { key: 'Информатика', label: tr('Информатика', 'Мэдээлэл зүй', 'Computer Science') },
      { key: 'География', label: tr('География', 'Газарзүй', 'Geography') },
      { key: 'Литература', label: tr('Литература', 'Уран зохиол', 'Literature') },
    ],
    [tr]
  );

  const [questions, setQuestions] = useState<QuizQuestion[]>(fallbackQuestions);
  const [hasCustomQuestions, setHasCustomQuestions] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(20);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [quizMode, setQuizMode] = useState<'classic' | 'argue_why'>('argue_why');
  const [whyArgument, setWhyArgument] = useState('');
  const [argumentSubmitted, setArgumentSubmitted] = useState(false);
  const [argumentError, setArgumentError] = useState<string | null>(null);
  const [reasoningBonusCount, setReasoningBonusCount] = useState(0);
  const [owlEmotion, setOwlEmotion] = useState<OwlEmotion>('idle');
  const [selectedSubject, setSelectedSubject] = useState('Все предметы');
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);

  useEffect(() => {
    if (!hasCustomQuestions) {
      setQuestions(fallbackQuestions);
    }
  }, [fallbackQuestions, hasCustomQuestions]);

  const currentQ = questions[currentIndex] || fallbackQuestions[0];

  const getDifficultyLabel = (diff: QuizQuestion['difficulty']) => {
    if (diff === 'легкий') return tr('легкий', 'хөнгөн', 'easy');
    if (diff === 'сложный') return tr('сложный', 'хүнд', 'hard');
    return tr('средний', 'дунд', 'medium');
  };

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
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subject === 'Все предметы' ? 'Школьные науки и открытия' : subject,
          count: 6,
          difficulty: 'средний',
        }),
      });

      if (!res.ok) throw new Error('Quiz generation failed');
      const data = await res.json();
      if (data.questions && Array.isArray(data.questions) && data.questions.length > 0) {
        const shuffled = shuffleQuestionOptions(data.questions);
        setHasCustomQuestions(true);
        setQuestions(shuffled);
        setCurrentIndex(0);
        setSelectedOption(null);
        setIsAnswered(false);
        setScore(0);
        setStreak(0);
        setMaxStreak(0);
        setQuizFinished(false);
        setTimeLeft(20);
        setWhyArgument('');
        setArgumentSubmitted(false);
        setArgumentError(null);
        setReasoningBonusCount(0);
        setOwlEmotion('happy');
      }
    } catch (err) {
      console.warn('Using client-side shuffled question bank:', err);
      const shuffledFallback = shuffleQuestionOptions(fallbackQuestions);
      setHasCustomQuestions(false);
      setQuestions(shuffledFallback);
      setCurrentIndex(0);
      setSelectedOption(null);
      setIsAnswered(false);
      setScore(0);
      setStreak(0);
      setMaxStreak(0);
      setQuizFinished(false);
      setTimeLeft(20);
      setWhyArgument('');
      setArgumentSubmitted(false);
      setArgumentError(null);
      setReasoningBonusCount(0);
      setOwlEmotion('idle');
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  useEffect(() => {
    setMaxStreak((prev) => (streak > prev ? streak : prev));
  }, [streak]);

  useEffect(() => {
    if (!isOpen && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isOpen]);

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
    if (isGeneratingQuiz) {
      return tr(
        'Генерирую свежие вопросы по теме... 🧠✨',
        'Сэдвийн шинэ асуултууд үүсгэж байна... 🧠✨',
        'Generating fresh questions on the topic... 🧠✨'
      );
    }
    switch (owlEmotion) {
      case 'thinking':
        return tr(
          'Хм-м… сосредоточься, ты точно знаешь ответ! 💡',
          'Хм-м… анхаарлаа төвлөрүүл, чи хариуг нь гарцаагүй мэдэж байгаа! 💡',
          'Hmm… focus, you definitely know this one! 💡'
        );
      case 'happy':
        return tr(
          'Великолепно! В яблочко! +Очки скорости! 🎉',
          'Гайхалтай! Яг ончлоо! +Хурдны оноо! 🎉',
          'Brilliant! Spot on! +Speed bonus! 🎉'
        );
      case 'sad':
        return tr(
          'Упс! Ничего страшного, учимся на ошибках! 🦉',
          'Өө! Зүгээр ээ, алдаанаасаа суралцацгаая! 🦉',
          'Oops! No worries, we learn from mistakes! 🦉'
        );
      default:
        return tr(
          'Время идёт! Выбирай один из 4 вариантов! ⚡',
          'Цаг явж байна! 4 хувилбараас нэгийг сонгоорой! ⚡',
          'Clock is ticking! Pick one of the 4 options! ⚡'
        );
    }
  };

  const handleSelectOption = useCallback(
    (index: number) => {
      if (isAnswered || isGeneratingQuiz) return;
      setSelectedOption(index);
      setIsAnswered(true);

      if (index === currentQ.correctIndex) {
        const speedBonus = Math.round(500 + (timeLeft / 20) * 500);
        setScore((s) => s + speedBonus);
        setStreak((st) => st + 1);
      } else {
        setStreak(0);
      }
    },
    [isAnswered, isGeneratingQuiz, currentQ, timeLeft]
  );

  // Timer countdown
  useEffect(() => {
    if (!isOpen || quizFinished || isAnswered || isGeneratingQuiz) return;

    if (timeLeft <= 0) {
      handleSelectOption(-1);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, quizFinished, isAnswered, timeLeft, isGeneratingQuiz, handleSelectOption]);

  if (!isOpen) return null;

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setTimeLeft(20);
      setWhyArgument('');
      setArgumentSubmitted(false);
      setArgumentError(null);
    } else {
      setQuizFinished(true);
    }
  };

  const handleSubmitArgument = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = whyArgument.trim().replace(/\s+/g, ' ');
    const words = cleaned.split(' ').filter((w) => w.length >= 2);
    if (cleaned.length < 15 || words.length < 3) {
      setArgumentError(
        tr(
          'Опишите причину или закон в 1–2 осмысленных предложениях (минимум 3 слова).',
          'Шалтгаан эсвэл хуулийг 1–2 утга бүхий өгүүлбэрээр тайлбарлана уу (хамгийн багадаа 3 үг).',
          'Explain the reason or underlying law in 1–2 meaningful sentences (at least 3 words).'
        )
      );
      return;
    }
    setArgumentError(null);
    if (!argumentSubmitted) {
      setArgumentSubmitted(true);
      setScore((s) => s + 250);
      setReasoningBonusCount((c) => c + 1);
    }
  };

  const restartQuiz = () => {
    const shuffled = shuffleQuestionOptions(questions);
    setQuestions(shuffled);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setQuizFinished(false);
    setTimeLeft(20);
    setWhyArgument('');
    setArgumentSubmitted(false);
    setArgumentError(null);
    setReasoningBonusCount(0);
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
    utter.lang = language === 'mn' ? 'mn-MN' : language === 'en' ? 'en-US' : 'ru-RU';
    utter.rate = 1.05;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const optionColors = [
    { bg: 'bg-rose-600 hover:bg-rose-500 border-rose-400', shadow: 'shadow-rose-950/50', icon: language === 'en' ? 'A' : 'А' },
    { bg: 'bg-blue-600 hover:bg-blue-500 border-blue-400', shadow: 'shadow-blue-950/50', icon: language === 'en' ? 'B' : 'Б' },
    { bg: 'bg-amber-500 hover:bg-amber-400 border-amber-300', shadow: 'shadow-amber-950/50', icon: language === 'en' ? 'C' : 'В' },
    { bg: 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400', shadow: 'shadow-emerald-950/50', icon: language === 'en' ? 'D' : 'Г' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 dark:bg-black/70 backdrop-blur-sm animate-fadeIn overflow-y-auto">
      <div className="relative w-full max-w-4xl rounded-3xl bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] shadow-2xl overflow-hidden flex flex-col my-auto text-slate-900 dark:text-[#F4F1EA]">

        {/* Quiz Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-[#262A33] bg-white dark:bg-[#121418] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-amber-500 flex items-center justify-center shadow-sm text-white font-black text-xl">
              🦉
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-[#F4F1EA] tracking-wide">
                  {tr(
                    'БИТВА ЗНАТОКОВ: СОВА АРХИ & УЧИТЕЛЬ',
                    'МЭДЛЭГИЙН ТУЛААН: УХААНТ ШАР ШУВУУ АРХИ',
                    'KNOWLEDGE ARENA: OWL ARCHI'
                  )}
                </h3>
                <span className="text-[11px] font-mono text-blue-700 dark:text-[#60A5FA]">
                  {tr('· Интеллектуальный Квиз', '· Оюун ухааны асуулт хариулт', '· Smart Quiz')}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-[#848077]">
                {tr(
                  'Школьная викторина с 4 вариантами, таймером и проверкой аргументации',
                  '4 хувилбар, цаг хэмжигч болон үндэслэл шалгах сургуулийн асуулт хариулт',
                  '4-choice school quiz with speed timer and reasoning verification'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            {/* Dynamic Question Generation Button */}
            <button
              onClick={() => handleGenerateQuestions(selectedSubject)}
              disabled={isGeneratingQuiz}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title={tr('Подобрать новый набор вопросов', 'Шинэ багц асуулт бэлдэх', 'Generate a fresh set of questions')}
            >
              {isGeneratingQuiz ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>{tr('Подбираем вопросы…', 'Асуултууд бэлдэж байна…', 'Generating questions…')}</span>
                </>
              ) : (
                <>
                  <Shuffle className="w-3.5 h-3.5 text-amber-200" />
                  <span>{tr('Новые вопросы', 'Шинэ асуултууд', 'New questions')}</span>
                </>
              )}
            </button>

            {/* Argumentation Mode Toggle */}
            <button
              onClick={() => setQuizMode((m) => (m === 'argue_why' ? 'classic' : 'argue_why'))}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                quizMode === 'argue_why'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-[#34D399] border-emerald-300 dark:border-emerald-800/60'
                  : 'bg-slate-100 dark:bg-[#1A1D23] text-slate-700 dark:text-[#B8B3A8] border-slate-200 dark:border-[#262A33] hover:bg-slate-200 dark:hover:bg-[#262A33]'
              }`}
              title={tr(
                'Переключить режим объяснения ответа (+250 бонус)',
                'Хариугаа тайлбарлах горим солих (+250 урамшуулал)',
                'Toggle reasoning explanation mode (+250 bonus)'
              )}
            >
              <Users className="w-3.5 h-3.5" />
              <span>
                {quizMode === 'argue_why'
                  ? tr('Режим аргументации (+250)', 'Үндэслэлийн горим (+250)', 'Reasoning Mode (+250)')
                  : tr('Скоростной режим', 'Хурдны горим', 'Speed Mode')}
              </span>
            </button>

            <button
              onClick={() => {
                if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                onClose();
              }}
              aria-label={tr('Закрыть', 'Хаах', 'Close')}
              className="p-2 rounded-xl bg-slate-100 dark:bg-[#1A1D23] hover:bg-slate-200 dark:hover:bg-[#262A33] text-slate-500 dark:text-[#848077] hover:text-slate-900 dark:hover:text-[#F4F1EA] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Subject Filter Bar */}
        <div className="px-6 py-2.5 bg-slate-50 dark:bg-[#0B0C0E] border-b border-slate-200 dark:border-[#262A33] flex items-center gap-2 overflow-x-auto text-xs no-scrollbar">
          <span className="text-[11px] font-bold text-slate-500 dark:text-[#848077] shrink-0 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-[#3B82F6]" />
            <span>{tr('Предмет:', 'Хичээл:', 'Subject:')}</span>
          </span>
          {quizSubjects.map((subj) => {
            const isSel = selectedSubject === subj.key;
            return (
              <button
                key={subj.key}
                onClick={() => {
                  setSelectedSubject(subj.key);
                  handleGenerateQuestions(subj.key);
                }}
                disabled={isGeneratingQuiz}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  isSel
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white dark:bg-[#121418] text-slate-600 dark:text-[#B8B3A8] hover:text-slate-900 dark:hover:text-[#F4F1EA] hover:bg-slate-100 dark:hover:bg-[#1A1D23] border border-slate-200 dark:border-[#262A33]'
                }`}
              >
                {subj.label}
              </button>
            );
          })}
        </div>

        {/* Main Quiz Area */}
        <div className="p-4 sm:p-8 bg-slate-50/70 dark:bg-[#0B0C0E]/60 flex flex-col gap-6 flex-1">

          {quizMode === 'argue_why' && (
            <div className="p-3 rounded-2xl bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] text-xs text-slate-700 dark:text-[#B8B3A8] flex flex-wrap items-center justify-between gap-2 animate-fadeIn">
              <span>
                {tr(
                  <>
                    <strong>Human First:</strong> после ответа кратко объясните «почему» в 1–2 предложениях и получите <strong className="font-mono text-emerald-700 dark:text-[#34D399]">+250</strong> очков за аргументацию.
                  </>,
                  <>
                    <strong>Human First:</strong> хариулсны дараа яагаад гэдгийг 1–2 өгүүлбэрээр товч тайлбарлаад үндэслэлийн <strong className="font-mono text-emerald-700 dark:text-[#34D399]">+250</strong> оноо аваарай.
                  </>,
                  <>
                    <strong>Human First:</strong> after answering, briefly explain “why” in 1–2 sentences to earn a <strong className="font-mono text-emerald-700 dark:text-[#34D399]">+250</strong> reasoning bonus.
                  </>
                )}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-[#848077]">
                {tr(
                  `Аргументов защищено: ${reasoningBonusCount}`,
                  `Хамгаалсан үндэслэл: ${reasoningBonusCount}`,
                  `Arguments defended: ${reasoningBonusCount}`
                )}
              </span>
            </div>
          )}

          {!quizFinished ? (
            <>
              {/* Top Stats Bar: Progress, Timer, Score, Streak */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] rounded-2xl p-3 flex items-center justify-between shadow-xs">
                  <span className="text-xs text-slate-500 dark:text-[#848077] font-medium">
                    {tr('Вопрос', 'Асуулт', 'Question')}
                  </span>
                  <span className="text-sm font-black font-mono tabular-nums text-slate-900 dark:text-[#F4F1EA]">{currentIndex + 1} / {questions.length}</span>
                </div>

                <div className={`bg-white dark:bg-[#121418] border rounded-2xl p-3 flex items-center justify-between transition-all shadow-xs ${
                  timeLeft <= 5 ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/30' : 'border-slate-200 dark:border-[#262A33]'
                }`}>
                  <span className="text-xs text-slate-500 dark:text-[#848077] font-medium flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    <span>{tr('Таймер', 'Цаг', 'Timer')}</span>
                  </span>
                  <span className={`text-sm font-black font-mono tabular-nums ${timeLeft <= 5 ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'}`}>
                    00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}
                  </span>
                </div>

                <div className="bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] rounded-2xl p-3 flex items-center justify-between shadow-xs">
                  <span className="text-xs text-slate-500 dark:text-[#848077] font-medium flex items-center gap-1">
                    <Trophy className="w-3.5 h-3.5 text-amber-500" />
                    <span>{tr('Очки', 'Оноо', 'Score')}</span>
                  </span>
                  <span className="text-sm font-black font-mono tabular-nums text-blue-700 dark:text-blue-400">{score}</span>
                </div>

                <div className="bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] rounded-2xl p-3 flex items-center justify-between shadow-xs">
                  <span className="text-xs text-slate-500 dark:text-[#848077] font-medium flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-orange-500" />
                    <span>{tr('Серия', 'Цуврал', 'Streak')}</span>
                  </span>
                  <span className="text-sm font-black font-mono tabular-nums text-orange-600 dark:text-orange-400">x{streak}</span>
                </div>
              </div>

              {/* Teacher Prompt Card & Animated Owl Teacher Section */}
              <div className="relative rounded-3xl bg-white dark:bg-[#121418] border border-blue-200 dark:border-blue-500/30 p-5 shadow-sm flex flex-col md:flex-row items-center gap-5">
                {/* Owl Character */}
                <div className="relative shrink-0 flex flex-col items-center">
                  <div className="relative">
                    <CuteOwlMascot
                      emotion={owlEmotion}
                      size={120}
                      isWaving={quizFinished || (isAnswered && selectedOption === currentQ.correctIndex)}
                      isWinking={isAnswered && selectedOption === currentQ.correctIndex}
                    />

                    {/* Live speech bubble from Owl */}
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 rounded-xl bg-white dark:bg-[#1A1D23] border border-blue-200 dark:border-blue-500/40 text-[11px] font-bold text-blue-800 dark:text-blue-300 shadow-md pointer-events-none flex items-center gap-1.5 animate-fadeIn">
                      <span>{getOwlDialogue()}</span>
                    </div>
                  </div>

                  <div className="mt-1 text-center">
                    <span className="text-[11px] font-black text-blue-800 dark:text-blue-300">
                      {tr('Учитель Архи', 'Багш Архи', 'Teacher Archi')}
                    </span>
                    <p className="text-[10px] text-slate-500 dark:text-[#848077] mt-0.5 font-medium">
                      {tr('профессор викторины', 'асуулт хариултын профессор', 'quiz professor')}
                    </p>
                  </div>
                </div>

                {/* Question Board */}
                <div className="flex-1 bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] rounded-2xl p-5 text-slate-900 dark:text-[#F4F1EA] relative">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 px-2.5 py-0.5 rounded-lg border border-blue-200 dark:border-blue-500/30">
                        {currentQ.subject}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-500/30">
                        {tr('Сложность:', 'Хүндрэл:', 'Difficulty:')} {getDifficultyLabel(currentQ.difficulty)}
                      </span>
                    </div>
                    <button
                      onClick={() => handleSpeakText(currentQ.question)}
                      className="p-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#1A1D23] border border-slate-200 dark:border-[#262A33] text-slate-700 dark:text-[#B8B3A8] transition-colors cursor-pointer flex items-center gap-1 text-xs"
                      title={tr('Озвучить вопрос', 'Асуултыг уншуулах', 'Read question aloud')}
                    >
                      {isSpeaking ? <VolumeX className="w-4 h-4 text-blue-600 dark:text-blue-400" /> : <Volume2 className="w-4 h-4" />}
                      <span>{tr('Читать', 'Унших', 'Read')}</span>
                    </button>
                  </div>

                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-[#F4F1EA] leading-snug">
                    {currentQ.question}
                  </h2>
                </div>
              </div>

              {/* 4 Distinct Answer Choice Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {currentQ.options.map((opt, idx) => {
                  let btnColorClass = optionColors[idx].bg + ' text-white shadow-md';
                  let ringEffect = '';

                  if (isAnswered) {
                    if (idx === currentQ.correctIndex) {
                      btnColorClass = 'bg-emerald-600 text-white border-emerald-300 dark:border-emerald-400 shadow-lg scale-[1.02]';
                      ringEffect = 'ring-4 ring-emerald-400/70';
                    } else if (idx === selectedOption) {
                      btnColorClass = 'bg-rose-600 text-white border-rose-300 dark:border-rose-400 shadow-lg opacity-90';
                      ringEffect = 'ring-4 ring-rose-400/70';
                    } else {
                      btnColorClass = 'bg-slate-100 dark:bg-[#121418] text-slate-400 dark:text-[#66635B] border-slate-200 dark:border-[#262A33] opacity-65';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectOption(idx)}
                      disabled={isAnswered || isGeneratingQuiz}
                      className={`relative p-4 sm:p-5 rounded-2xl border-2 font-bold text-left transition-all duration-200 cursor-pointer flex items-center gap-4 ${btnColorClass} ${ringEffect}`}
                    >
                      <span className="w-9 h-9 rounded-xl bg-black/20 border border-white/25 text-white font-black text-sm shrink-0 flex items-center justify-center">
                        {optionColors[idx].icon}
                      </span>
                      <span className="flex-1 text-sm sm:text-base leading-snug font-medium">
                        {opt}
                      </span>
                      {isAnswered && idx === currentQ.correctIndex && (
                        <CheckCircle2 className="w-6 h-6 text-white shrink-0" />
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
                <div className="p-5 rounded-3xl bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] animate-fadeIn space-y-3 shadow-md">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-black text-sm">
                      {selectedOption === currentQ.correctIndex ? (
                        <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                          <span>
                            {tr(
                              'Правильно! Бонус за скорость начислен.',
                              'Зөв! Хурдны урамшууллын оноо нэмэгдлээ.',
                              'Correct! Speed bonus awarded.'
                            )}
                          </span>
                        </span>
                      ) : (
                        <span className="text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                          <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                          <span>
                            {tr(
                              'Время вышло или ответ неверный. Правильный — зелёный.',
                              'Хугацаа дууссан эсвэл буруу хариулт. Зөв нь — ногоон.',
                              'Time’s up or incorrect answer. The green option is correct.'
                            )}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-800 dark:text-[#D5D0C5] leading-relaxed font-medium">
                    {currentQ.explanation}
                  </p>

                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] text-xs font-semibold text-slate-700 dark:text-[#B8B3A8] italic flex items-center justify-between gap-3">
                    <span>
                      {tr('Комментарий Архи:', 'Архигийн тайлбар:', 'Archi’s note:')} {currentQ.joke}
                    </span>
                    <button
                      onClick={() => handleSpeakText(currentQ.explanation + '. ' + currentQ.joke)}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#1A1D23] border border-slate-200 dark:border-[#262A33] hover:bg-slate-100 dark:hover:bg-[#232730] text-slate-800 dark:text-[#F4F1EA] text-[10px] not-italic cursor-pointer shrink-0"
                    >
                      {tr('Озвучить', 'Унших', 'Listen')}
                    </button>
                  </div>

                  {quizMode === 'argue_why' && (
                    <form onSubmit={handleSubmitArgument} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] space-y-2">
                      <label htmlFor="quiz-why-input" className="block text-xs font-bold text-slate-800 dark:text-[#F4F1EA]">
                        {tr(
                          'Объясните почему (1–2 предложения) для бонуса +250:',
                          '+250 оноо авахын тулд яагаад гэдгийг (1–2 өгүүлбэрээр) тайлбарлана уу:',
                          'Explain why (1–2 sentences) for a +250 bonus:'
                        )}
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id="quiz-why-input"
                          type="text"
                          value={whyArgument}
                          onChange={(e) => setWhyArgument(e.target.value)}
                          disabled={argumentSubmitted}
                          placeholder={tr('Потому что...', 'Учир нь...', 'Because...')}
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs text-slate-900 dark:text-[#F4F1EA] placeholder-slate-400 dark:placeholder-[#66635B] focus:outline-none focus:ring-1 focus:ring-blue-600"
                        />
                        <button
                          type="submit"
                          disabled={argumentSubmitted || !whyArgument.trim()}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          {argumentSubmitted
                            ? tr('Засчитано +250', 'Тооцогдлоо +250', 'Awarded +250')
                            : tr('Защитить ответ', 'Хариугаа хамгаалах', 'Defend answer')}
                        </button>
                      </div>
                      {argumentError && (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">{argumentError}</p>
                      )}
                    </form>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                    {quizMode === 'argue_why' && !argumentSubmitted && (
                      <button
                        type="button"
                        onClick={handleNext}
                        className="text-xs font-semibold text-slate-500 dark:text-[#848077] hover:text-slate-800 dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        {tr('Пропустить объяснение', 'Тайлбарыг алгасах', 'Skip explanation')}
                      </button>
                    )}
                    <button
                      onClick={handleNext}
                      className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm shadow-sm flex items-center gap-2 cursor-pointer transition-all"
                    >
                      <span>
                        {currentIndex < questions.length - 1
                          ? tr('Следующий вопрос', 'Дараагийн асуулт', 'Next question')
                          : tr('Итоги викторины', 'Асуулт хариултын дүн', 'View quiz results')}
                      </span>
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
                <div className="w-20 h-20 rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center shadow-sm text-amber-600 dark:text-amber-400">
                  <Trophy className="w-9 h-9" />
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-[#F4F1EA]">
                  {tr('Викторина завершена!', 'Асуулт хариулт дууслаа!', 'Quiz complete!')}
                </h2>
                <p className="text-sm text-slate-600 dark:text-[#B8B3A8] max-w-md mx-auto">
                  {tr(
                    'Итоги интеллектуальной сессии с профессором Архи:',
                    'Профессор Архитай хийсэн оюун ухааны тэмцээний дүн:',
                    'Results of your quiz session with Professor Archi:'
                  )}
                </p>
              </div>

              <div className="inline-flex flex-col items-center p-6 rounded-3xl bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] shadow-sm">
                <span className="text-xs uppercase font-extrabold tracking-widest text-slate-500 dark:text-[#848077]">
                  {tr('Набрано очков', 'Цуглуулсан оноо', 'Total score')}
                </span>
                <span className="text-4xl sm:text-5xl font-black font-mono text-blue-700 dark:text-blue-400 mt-1 tabular-nums">{score}</span>
                <span className="text-xs text-emerald-700 dark:text-emerald-400 mt-2 font-semibold tabular-nums">
                  {tr(
                    `Максимальная серия: x${maxStreak} · Аргументов: ${reasoningBonusCount}`,
                    `Хамгийн урт цуврал: x${maxStreak} · Үндэслэл: ${reasoningBonusCount}`,
                    `Best streak: x${maxStreak} · Reasoning bonuses: ${reasoningBonusCount}`
                  )}
                </span>
              </div>

              <div className="flex flex-wrap justify-center gap-4 pt-4">
                <button
                  onClick={restartQuiz}
                  className="px-6 py-3.5 rounded-2xl bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] hover:bg-slate-100 dark:hover:bg-[#1A1D23] text-slate-800 dark:text-[#F4F1EA] font-extrabold text-sm flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{tr('Переиграть эти вопросы', 'Эдгээр асуултыг дахин тоглох', 'Replay these questions')}</span>
                </button>

                <button
                  onClick={() => handleGenerateQuestions(selectedSubject)}
                  className="px-8 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm shadow-sm flex items-center gap-2 cursor-pointer transition-all"
                >
                  <Shuffle className="w-4 h-4 text-white" />
                  <span>{tr('Сгенерировать новые вопросы', 'Шинэ асуулт үүсгэх', 'Generate new questions')}</span>
                </button>

                <button
                  onClick={() => {
                    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                    onClose();
                  }}
                  className="px-6 py-3.5 rounded-2xl bg-slate-100 dark:bg-[#1A1D23] border border-slate-200 dark:border-[#262A33] hover:bg-slate-200 dark:hover:bg-[#232730] text-slate-700 dark:text-[#D5D0C5] font-extrabold text-sm cursor-pointer"
                >
                  {tr('Вернуться на сайт', 'Сайт руу буцах', 'Back to site')}
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
