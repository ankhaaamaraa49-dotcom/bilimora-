import type { AgentDivisionId, AgentDivisionMeta, BilimoraAgent, TeacherMode } from '../types.ts';
import type { Language as Lang } from './translations.ts';

export const TEACHER_MODE_TR: Record<
  TeacherMode,
  { ru: { label: string; desc: string }; mn: { label: string; desc: string }; en: { label: string; desc: string } }
> = {
  teacher: {
    ru: { label: 'Учитель', desc: 'Объяснение от базовых законов с примером' },
    mn: { label: 'Багш', desc: 'Суурь хуулиас эхлэн жишээтэй тайлбарлана' },
    en: { label: 'Teacher', desc: 'First-principles explanation with a worked example' },
  },
  socrates: {
    ru: { label: 'Сократ', desc: 'Наводящие вопросы без преждевременного ответа' },
    mn: { label: 'Сократ', desc: 'Шууд хариу хэлэлгүй чиглүүлэх асуултаар хөтөлнө' },
    en: { label: 'Socrates', desc: 'Guiding questions without giving away the answer too early' },
  },
  checker: {
    ru: { label: 'Рецензент', desc: 'Проверка логики, знаков и размерностей' },
    mn: { label: 'Хянагч', desc: 'Логик, тэмдэг ба хэмжээсийг нягтлан шалгана' },
    en: { label: 'Reviewer', desc: 'Audits logic, signs, and dimensional consistency' },
  },
  examiner: {
    ru: { label: 'Экзаменатор', desc: 'Проверка понимания и выявление пробелов' },
    mn: { label: 'Шалгагч', desc: 'Ойлголтын гүн ба дутуу талыг илрүүлж шалгана' },
    en: { label: 'Examiner', desc: 'Tests deep understanding and identifies conceptual gaps' },
  },
  trainer: {
    ru: { label: 'Тренер', desc: 'Практика и разбор типовых ошибок' },
    mn: { label: 'Дасгалжуулагч', desc: 'Дадлага бодлого ба түгээмэл алдааны задлан шинжилгээ' },
    en: { label: 'Trainer', desc: 'Deliberate practice and common error breakdown' },
  },
  researcher: {
    ru: { label: 'Учёный', desc: 'Гипотезы, модели и границы применимости' },
    mn: { label: 'Эрдэмтэн', desc: 'Таамаглал, загвар ба хүчинтэй байдлын хязгаар' },
    en: { label: 'Researcher', desc: 'Hypotheses, models, and domain validity limits' },
  },
  reverse: {
    ru: { label: 'Обратное обучение', desc: 'Вы объясняете тему Архи, Архи ищет пробелы' },
    mn: { label: 'Урвуу сургалт', desc: 'Та сэдвийг Архид тайлбарлаж, Архи дутууг нь олно' },
    en: { label: 'Reverse Learning', desc: 'You teach Archi the topic; Archi finds gaps' },
  },
  proof: {
    ru: { label: 'Доказательства', desc: 'Формальная логика и поиск контрпримеров' },
    mn: { label: 'Баталгаа', desc: 'Албан ёсны логик ба сөрөг жишээ хайх' },
    en: { label: 'Proofs', desc: 'Formal deduction and counterexample search' },
  },
  architect: {
    ru: { label: 'Архитектор', desc: 'Проектирование систем и алгоритмов' },
    mn: { label: 'Архитектор', desc: 'Систем ба алгоритмын бүтэц зохиомж' },
    en: { label: 'Architect', desc: 'System architecture and algorithm design' },
  },
  debater: {
    ru: { label: 'Оппонент', desc: 'Критика аргументов и проверка доказательств' },
    mn: { label: 'Маргаанч', desc: 'Аргументыг няцааж, нотолгоог шалгана' },
    en: { label: 'Challenger', desc: 'Adversarial critique of arguments and proofs' },
  },
  inventor: {
    ru: { label: 'Изобретатель', desc: 'Проработка идей и инженерных решений' },
    mn: { label: 'Зохион бүтээгч', desc: 'Шинэ санаа ба инженерийн шийдэл боловсруулах' },
    en: { label: 'Inventor', desc: 'Novel hypotheses and engineering trade-offs' },
  },
  challenge: {
    ru: { label: 'Испытание', desc: 'Нестандартные междисциплинарные задачи' },
    mn: { label: 'Сорилт', desc: 'Салбар дундын ер бусын хүнд бодлогууд' },
    en: { label: 'Challenge', desc: 'Non-standard interdisciplinary problems' },
  },
};

export function getTeacherModeMeta(mode: TeacherMode, lang: Lang): { label: string; desc: string } {
  return TEACHER_MODE_TR[mode]?.[lang] || TEACHER_MODE_TR[mode].ru;
}

export const DIVISION_TR: Record<
  AgentDivisionId,
  {
    mn: { title: string; subtitle: string; description: string; divisionName: string };
    en: { title: string; subtitle: string; description: string; divisionName: string };
  }
> = {
  featured: {
    mn: {
      title: 'Bilimora-ийн онцгой агентууд',
      subtitle: 'Онцгой агентууд',
      divisionName: 'Онцгой мэргэшсэн агентууд',
      description:
        'Архигийн шилдэг танин мэдэхүй болон судалгааны тохиргоонууд: далд таамаглал илрүүлэх, сөрөг жишээ хайх, салбар дундын холбоос ба нээлттэй асуудлууд.',
    },
    en: {
      title: 'Special Agents',
      subtitle: 'Featured Agents',
      divisionName: 'Featured Specialized Agents',
      description:
        'Flagship cognitive and research configurations of ARCHI: hidden assumption detection, counterexamples, interdisciplinary bridges, and open scientific problems.',
    },
  },
  education: {
    mn: {
      title: 'Боловсролын агентууд',
      subtitle: 'Боловсролын хэлтэс',
      divisionName: 'Боловсролын хэлтэс',
      description:
        'Багшлахуй, Сократын яриа, шалгалт, гэрийн даалгавар задлах, хэл сурах ба урт хугацааны зөвлөн туслах үйлчилгээ.',
    },
    en: {
      title: 'Education Division',
      subtitle: 'Teaching & Mentoring',
      divisionName: 'Education Division',
      description:
        'Teaching, Socratic dialogue, examining, homework coaching, language mastery, and long-term mentoring.',
    },
  },
  mathematics: {
    mn: {
      title: 'Математикийн агентууд',
      subtitle: 'Математикийн хэлтэс',
      divisionName: 'Математикийн хэлтэс',
      description:
        'Алгебр, геометр, математик анализ, тооны онол, шугаман ба дискрет математик, магадлал, топологи, хатуу баталгаа ба сөрөг жишээ.',
    },
    en: {
      title: 'Mathematics Division',
      subtitle: 'Pure & Applied Math',
      divisionName: 'Mathematics Division',
      description:
        'Algebra, geometry, calculus, number theory, linear & discrete math, probability, topology, rigorous proofs, and counterexamples.',
    },
  },
  science: {
    mn: {
      title: 'Шинжлэх ухааны агентууд',
      subtitle: 'Шинжлэх ухааны хэлтэс',
      divisionName: 'Шинжлэх ухааны хэлтэс',
      description:
        'Физик, квант механик, астрофизик, хими, биохими, биологи, мэдрэл судлал, генетик, термодинамик, электродинамик ба харьцангуйн онол.',
    },
    en: {
      title: 'Science Division',
      subtitle: 'Natural Sciences',
      divisionName: 'Science Division',
      description:
        'Physics, quantum mechanics, astrophysics, chemistry, biochemistry, biology, neuroscience, genetics, thermodynamics, electrodynamics, and relativity.',
    },
  },
  research: {
    mn: {
      title: 'Судалгааны агентууд',
      subtitle: 'Судалгааны хэлтэс',
      divisionName: 'Судалгааны хэлтэс',
      description:
        'Таамаглал дэвшүүлэх, ном зүйн тойм, туршилтын дизайн, өгөгдлийн шинжилгээ, шинжлэх ухааны шүүмж, онол бүтээх ба өгүүлэл бичих.',
    },
    en: {
      title: 'Research Division',
      subtitle: 'Scientific Method',
      divisionName: 'Research Division',
      description:
        'Hypothesis formation, literature review, experiment design, data analysis, peer critique, theory building, and academic writing.',
    },
  },
  ai_coding: {
    mn: {
      title: 'AI ба програмчлал',
      subtitle: 'AI & Кодын хэлтэс',
      divisionName: 'AI ба Програмчлалын хэлтэс',
      description:
        'Хиймэл оюуны архитектур, машин ба гүн сургалт, алгоритм, Python, Backend, Frontend, өгөгдлийн сан, код шалгах ба дибаг хийх.',
    },
    en: {
      title: 'AI & Coding Division',
      subtitle: 'AI & Engineering',
      divisionName: 'AI & Coding Division',
      description:
        'AI architecture, machine & deep learning, algorithms, Python, Backend, Frontend, databases, code review, and debugging.',
    },
  },
  cognitive: {
    mn: {
      title: 'Танин мэдэхүйн агентууд',
      subtitle: 'Когнитив хэлтэс',
      divisionName: 'Когнитив хэлтэс',
      description:
        'Сэтгэлгээний алхмын шинжилгээ, формал логик, мета-танин мэдэхүй, Error DNA, мэдлэг шилжүүлэлт, сургалтын ой тогтоолт ба бие даасан сэтгэлгээ.',
    },
    en: {
      title: 'Cognitive Division',
      subtitle: 'Metacognition & Logic',
      divisionName: 'Cognitive Division',
      description:
        'Reasoning trace analysis, formal logic, metacognition, Error DNA, transfer learning, study memory, and independent thinking.',
    },
  },
  verification: {
    mn: {
      title: 'Шалгалт ба хяналтын агентууд',
      subtitle: 'Шалгалтын хэлтэс',
      divisionName: 'Баталгаажуулалт ба Хяналтын хэлтэс',
      description:
        'Баримт, эх сурвалж, логик, тооцоо, шинжлэх ухааны дүгнэлтийг шалгах, зохиомол хий үзэгдэл болон зөрчлийг илрүүлэх.',
    },
    en: {
      title: 'Verification Division',
      subtitle: 'Fact & Logic Audit',
      divisionName: 'Verification Division',
      description:
        'Fact, source, logic, calculation, and scientific claim verification, hallucination detection, and contradiction auditing.',
    },
  },
  engineering: {
    mn: {
      title: 'Инженерийн агентууд',
      subtitle: 'Инженерийн хэлтэс',
      divisionName: 'Инженерийн хэлтэс',
      description:
        'Робот техник, механик, цахилгаан техник, электроник, 3D/CAD, тоон загварчлал, сансрын ба системийн инженерчлэл.',
    },
    en: {
      title: 'Engineering Division',
      subtitle: 'Systems & Hardware',
      divisionName: 'Engineering Division',
      description:
        'Robotics, mechanics, electrical engineering, electronics, 3D/CAD, numerical simulation, aerospace, and systems engineering.',
    },
  },
  orchestration: {
    mn: {
      title: 'Удирдлагын агентууд',
      subtitle: 'Удирдлага ба Оркестр',
      divisionName: 'Төв Оркестр давхарга',
      description:
        'Асуултын чиглүүлэлт, даалгавар төлөвлөлт, хам сэдэв удирдах, агентуудын чанарыг үнэлэх ба нөөцийг оновчлох.',
    },
    en: {
      title: 'Control & Orchestration',
      subtitle: 'Central Orchestrator',
      divisionName: 'Central Orchestration Layer',
      description:
        'Query routing, task planning, context coordination, agent quality evaluation, and compute cost optimization.',
    },
  },
};

export function getLocalizedDivision(
  div: AgentDivisionMeta,
  lang: Lang
): { title: string; subtitle: string; description: string; divisionName: string } {
  if (lang === 'ru') {
    return {
      title: div.titleRu,
      subtitle: div.titleEn,
      description: div.description,
      divisionName: div.divisionName,
    };
  }
  return DIVISION_TR[div.id][lang];
}

export const AGENT_TR: Record<
  string,
  {
    mn: { purpose: string; subject: string; starter: string };
    en: { purpose: string; subject: string; starter: string };
  }
> = {
  // 1. Education
  'tutor-agent': {
    mn: {
      purpose: 'Багш',
      subject: 'Ерөнхий шинжлэх ухаан',
      starter: 'Интегралын мөн чанарыг ойлгомжтой хэлээр, тод жишээтэй тайлбарлаж өгөөч.',
    },
    en: {
      purpose: 'Science Tutor',
      subject: 'General Sciences',
      starter: 'Explain the essence of an integral in clear, intuitive terms with a concrete example.',
    },
  },
  'socratic-agent': {
    mn: {
      purpose: 'Сократын асуултууд',
      subject: 'Логик ба бодлого бодолт',
      starter: 'Вакуумд өөр масстай биетүүд яагаад ижил хурдатгалтай унадгийг өөрөө олоход минь туслаач.',
    },
    en: {
      purpose: 'Socratic Questions',
      subject: 'Logic & Problem Solving',
      starter: 'Guide me to discover on my own why objects of different masses fall with the same acceleration in a vacuum.',
    },
  },
  'examiner-agent': {
    mn: {
      purpose: 'Шалгалт авагч',
      subject: 'Мэдлэгийн шалгалт',
      starter: '«Термодинамикийн хуулиуд» сэдвээр намайг шалгаач: ойлголтыг минь сорих 1 нарийн асуулт асуугаарай.',
    },
    en: {
      purpose: 'Examiner',
      subject: 'Knowledge Assessment',
      starter: 'Examine me on the Laws of Thermodynamics: ask 1 tricky conceptual question.',
    },
  },
  'trainer-agent': {
    mn: {
      purpose: 'Мэдлэгийн дасгалжуулалт',
      subject: 'Практик бодлого',
      starter: 'Импульс хадгалагдах хууль дээр дунд зэргийн дасгалын бодлого өгөөд миний оролдлогыг хүлээгээрэй.',
    },
    en: {
      purpose: 'Skill Trainer',
      subject: 'Deliberate Practice',
      starter: 'Give me an intermediate practice problem on conservation of momentum and wait for my attempt.',
    },
  },
  'explainer-agent': {
    mn: {
      purpose: 'Нарийн ойлголтын тайлбар',
      subject: 'Үзэл баримтлалын задаргаа',
      starter: 'Калибрын тэгш хэм эсвэл квант механикт магадлал яагаад гарч ирдгийг тайлбарлаач.',
    },
    en: {
      purpose: 'Complex Concept Explainer',
      subject: 'Conceptual Breakdown',
      starter: 'Explain what gauge symmetry is or why probabilities fundamentally arise in quantum mechanics.',
    },
  },
  'reverse-learning-agent': {
    mn: {
      purpose: 'Суралцагчийн тайлбарыг шалгана',
      subject: 'Фейнманы арга',
      starter: 'Фотосинтезийн тухай миний тайлбарыг шалгаач: ургамал зүгээр л CO2-оор амьсгалаад гэрлээр хүчилтөрөгч болгодог.',
    },
    en: {
      purpose: 'Audits Student Explanations',
      subject: 'Feynman Technique',
      starter: 'Check my explanation of photosynthesis: plants simply breathe CO2 and turn it into oxygen using sunlight.',
    },
  },
  'homework-agent': {
    mn: {
      purpose: 'Даалгавар ойлгоход тусална',
      subject: 'Сургалтын даалгавар',
      starter: 'Надад алгебр/физикийн гэрийн даалгаврын бодлого байна — хаанаас нь зөв эхлэхээ олоход туслаач.',
    },
    en: {
      purpose: 'Homework Coach',
      subject: 'Assignments',
      starter: 'I have an algebra/physics homework problem — help me structure the conditions and pick a starting method.',
    },
  },
  'curriculum-agent': {
    mn: {
      purpose: 'Сургалтын хөтөлбөр зохионо',
      subject: 'Арга зүй',
      starter: 'Суурь алгебраас шугаман алгебр болон ML ойлгох хүртэлх 4 долоо хоногийн сургалтын төлөвлөгөө гаргаач.',
    },
    en: {
      purpose: 'Curriculum Architect',
      subject: 'Learning Methodology',
      starter: 'Build a 4-week study roadmap from basic algebra to understanding linear algebra and machine learning.',
    },
  },
  'language-agent': {
    mn: {
      purpose: 'Хэл сурах туслах',
      subject: 'Хэлнүүд (RU / MN / EN)',
      starter: 'Англи хэлний өгүүлбэрийн бүтэц эсвэл монгол хэлний тийн ялгалын нарийн ялгааг тайлбарлаач.',
    },
    en: {
      purpose: 'Language Learning',
      subject: 'Languages (RU / MN / EN)',
      starter: 'Help me master subtle grammar nuances across English constructions, Russian, or Mongolian cases.',
    },
  },
  'mentor-agent': {
    mn: {
      purpose: 'Урт хугацааны зөвлөн туслах',
      subject: 'Менторшип',
      starter: 'Дээд математик судлах явцдаа гацчихлаа — сул талыг минь тодорхойлж, тогтмол хэмнэл гаргахад туслаач.',
    },
    en: {
      purpose: 'Long-Term Mentorship',
      subject: 'Mentorship',
      starter: 'I hit a plateau learning higher mathematics — help me pinpoint my weak link and build a steady study rhythm.',
    },
  },

  // 2. Mathematics
  'algebra-agent': {
    mn: { purpose: 'Алгебр', subject: 'Алгебр', starter: 'Параметртэй тэгшитгэлийн бодолтыг задалж, хаана язгуур гээгддэг болохыг харуулаач.' },
    en: { purpose: 'Algebra', subject: 'Algebra', starter: 'Break down a parametric equation and show where roots are most commonly lost.' },
  },
  'geometry-agent': {
    mn: { purpose: 'Геометр', subject: 'Геометр', starter: 'Багтсан тойргийн бодлогод гоёмсог нэмэлт байгуулалт олоход туслаач.' },
    en: { purpose: 'Geometry', subject: 'Geometry', starter: 'Help find a clean auxiliary construction for an inscribed-circle geometry problem.' },
  },
  'calculus-agent': {
    mn: { purpose: 'Математик анализ', subject: 'Математик анализ', starter: 'Уламжлалын геометр утга болон Лопиталийн дүрмийн нөхцөлийг тайлбарлаач.' },
    en: { purpose: 'Calculus & Analysis', subject: 'Mathematical Analysis', starter: "Explain the geometric meaning of the derivative and the applicability conditions for L'Hôpital's rule." },
  },
  'number-theory-agent': {
    mn: { purpose: 'Тооны онол', subject: 'Тооны онол', starter: 'Фермагийн бага теорем хэрхэн ажилладаг, ямар үед нийлмэл тоонд зөрчигддөгийг харуулаач.' },
    en: { purpose: 'Number Theory', subject: 'Number Theory', starter: "Show how Fermat's Little Theorem works and when it fails for composite numbers (Carmichael numbers)." },
  },
  'linear-algebra-agent': {
    mn: { purpose: 'Шугаман алгебр', subject: 'Шугаман алгебр', starter: 'Хувийн вектор болон матрицын сингуляр задаргааны (SVD) геометр утгыг тайлбарлаач.' },
    en: { purpose: 'Linear Algebra', subject: 'Linear Algebra', starter: 'Explain the geometric meaning of eigenvectors and Singular Value Decomposition (SVD).' },
  },
  'discrete-math-agent': {
    mn: { purpose: 'Дискрет математик', subject: 'Дискрет математик', starter: 'Дирихлейн зарчмыг тайлбарлаад графын онолын нэгэн олимпиадын бодлого өгөөч.' },
    en: { purpose: 'Discrete Math', subject: 'Discrete Mathematics', starter: 'Explain the Pigeonhole Principle and give me one non-standard olympiad graph theory problem.' },
  },
  'statistics-agent': {
    mn: { purpose: 'Статистик', subject: 'Математик статистик', starter: 'Корреляци яагаад учир шалтгааныг илэрхийлдэггүй вэ, статистик ач холбогдлыг практик ач холбогдлоос яаж ялгах вэ?' },
    en: { purpose: 'Statistics', subject: 'Mathematical Statistics', starter: 'Why does correlation not imply causation, and how do we separate statistical from practical significance?' },
  },
  'probability-agent': {
    mn: { purpose: 'Магадлалын онол', subject: 'Магадлалын онол', starter: 'Байесийн томьёог хуурамч эерэг анагаахын шинжилгээний парадокс дээр тайлбарлаач.' },
    en: { purpose: 'Probability Theory', subject: 'Probability Theory', starter: "Explain Bayes' theorem using the false-positive medical test paradox." },
  },
  'topology-agent': {
    mn: { purpose: 'Топологи', subject: 'Топологи', starter: 'Компакт чанар гэж юу болох, тор яагаад бөмбөрцгөөс топологийн хувьд ялгаатайг энгийнээр тайлбарлаач.' },
    en: { purpose: 'Topology', subject: 'Topology', starter: 'Explain in plain terms what compactness is and why a torus is topologically distinct from a sphere.' },
  },
  'proof-agent': {
    mn: { purpose: 'Математик баталгаа', subject: 'Математик логик', starter: 'Миний баталгааг шалга эсвэл эсрэгээс нь батлах стратеги санал болгооч.' },
    en: { purpose: 'Mathematical Proofs', subject: 'Mathematical Logic', starter: 'Audit my proof step by step or propose a proof-by-contradiction strategy.' },
  },
  'counterexample-agent': {
    mn: { purpose: 'Сөрөг жишээ хайх', subject: 'Сөрөг жишээнүүд', starter: '«Функц цэг дээр тасралтгүй бол тэнд дифференциалчлагдана» гэсэн өгүүлбэрт сөрөг жишээ олооч.' },
    en: { purpose: 'Counterexample Search', subject: 'Counterexamples', starter: 'Provide a counterexample to: "If a function is continuous at a point, it is differentiable there."' },
  },
  'optimization-agent': {
    mn: { purpose: 'Оновчлол', subject: 'Оновчлолын аргууд', starter: 'Гүдгэр ба гүдгэр бус оновчлолын ялгаа юу вэ, Лагранжийн үржүүлэгч хэрхэн ажилладаг вэ?' },
    en: { purpose: 'Optimization', subject: 'Optimization Methods', starter: 'What separates convex from non-convex optimization, and how do Lagrange multipliers work?' },
  },

  // 3. Science
  'physics-agent': {
    mn: { purpose: 'Ерөнхий физик', subject: 'Физик', starter: 'Энерги болон импульс хадгалагдах хууль ашиглан механикийн бодлого бодъё.' },
    en: { purpose: 'General Physics', subject: 'Physics', starter: 'Let us solve a mechanics problem using conservation of energy and momentum.' },
  },
  'quantum-agent': {
    mn: { purpose: 'Квант физик', subject: 'Квант механик', starter: 'Гейзенбергийн тодорхойгүйн зарчмыг долгионы багц ба операторын шинж чанар мэтээр мухар сүсэггүйгээр тайлбарлаач.' },
    en: { purpose: 'Quantum Physics', subject: 'Quantum Mechanics', starter: "Explain Heisenberg's uncertainty principle rigorously as a property of wave packets and non-commuting operators." },
  },
  'astrophysics-agent': {
    mn: { purpose: 'Астрофизик', subject: 'Астрофизик', starter: 'Одод хэрхэн тэнцвэрт байдлаа хадгалдаг вэ, яагаад хүнд одод супернова болж төгсдөг вэ?' },
    en: { purpose: 'Astrophysics', subject: 'Astrophysics', starter: 'How do stars stay in hydrostatic equilibrium, and why do massive stars end as supernovae?' },
  },
  'chemistry-agent': {
    mn: { purpose: 'Хими', subject: 'Хими', starter: 'Ле Шательегийн зарчим яагаад шулуун ба урвуу урвалын хурдны үүднээс ажилладаг вэ?' },
    en: { purpose: 'Chemistry', subject: 'Chemistry', starter: "Why does Le Chatelier's principle work in terms of forward and reverse reaction rates?" },
  },
  'biochemistry-agent': {
    mn: { purpose: 'Биохими', subject: 'Биохими', starter: 'Гемоглобин дахь Борын нөлөө хэрхэн ажилладаг вэ, pH буурахад яагаад идэвхтэй эдэд O2 илүү өгдөг вэ?' },
    en: { purpose: 'Biochemistry', subject: 'Biochemistry', starter: 'How does the Bohr effect in hemoglobin work, and why does a pH drop boost oxygen unloading in active tissues?' },
  },
  'biology-agent': {
    mn: { purpose: 'Биологи', subject: 'Биологи', starter: 'Байгалийн шалгарал яагаад «төгс» амьд бие бүтээхгүйгээр харилцан буулттай ажилладаг вэ?' },
    en: { purpose: 'Biology', subject: 'Biology', starter: 'Why does natural selection produce evolutionary trade-offs instead of "optimal" organisms?' },
  },
  'neuroscience-agent': {
    mn: { purpose: 'Мэдрэл судлал', subject: 'Мэдрэл судлал', starter: 'Синаптик уян хатан чанар (LTP) ба давтамжит давталт нейроны сүлжээнд хэрхэн холбогддог вэ?' },
    en: { purpose: 'Neuroscience', subject: 'Neuroscience', starter: 'How do long-term potentiation (LTP) and spaced repetition connect at the neural circuit level?' },
  },
  'genetics-agent': {
    mn: { purpose: 'Генетик', subject: 'Генетик ба молекул биологи', starter: 'CRISPR-Cas9 систем ДНХ-ийн зорилтот хэсгийг хэрхэн олдог вэ, нарийвчлалын ямар хязгаарлалттай вэ?' },
    en: { purpose: 'Genetics', subject: 'Genetics & Molecular Biology', starter: 'How does CRISPR-Cas9 locate its target DNA sequence, and what off-target limits does it face?' },
  },
  'materials-science-agent': {
    mn: { purpose: 'Материал судлал', subject: 'Материал судлал', starter: 'Бодит талстын бат бэх дислокацийн улмаас онолынхоосоо яагаад хэдэн арван дахин бага байдаг вэ?' },
    en: { purpose: 'Materials Science', subject: 'Materials Science', starter: 'Why is the real shear strength of crystals orders of magnitude lower than theoretical strength due to dislocations?' },
  },
  'thermodynamics-agent': {
    mn: { purpose: 'Термодинамик', subject: 'Термодинамик', starter: 'Битүү системийн энтропи яагаад өсдөг вэ, амьд биес үүнтэй яагаад зөрчилддөггүй вэ?' },
    en: { purpose: 'Thermodynamics', subject: 'Thermodynamics', starter: 'Why does entropy increase in isolated systems, and why do living organisms not violate the Second Law?' },
  },
  'electrodynamics-agent': {
    mn: { purpose: 'Электродинамик', subject: 'Электродинамик', starter: 'Максвеллийн тэгшитгэлүүдийн физик утга ба соронзон орон өөрчлөгдөхөд яагаад цахилгаан орон үүсдэгийг тайлбарлаач.' },
    en: { purpose: 'Electrodynamics', subject: 'Electrodynamics', starter: "Explain the physical meaning of Maxwell's equations and why changing magnetic fields induce electric fields." },
  },
  'relativity-agent': {
    mn: { purpose: 'Харьцангуйн онол', subject: 'ТУХ ба ЕХ онол', starter: 'Ихрүүдийн парадоксыг харьцангуйн тусгай онолд дэлхийн шугам ба хурдатгалаар хэрхэн тайлбарладаг вэ?' },
    en: { purpose: 'Relativity Theory', subject: 'Special & General Relativity', starter: 'How is the twin paradox resolved in special relativity via worldlines and proper time?' },
  },

  // 4. Research
  'research-agent': {
    mn: { purpose: 'Судалгааны зохион байгуулалт', subject: 'Шинжлэх ухааны арга зүй', starter: 'Шинжлэх ухааны судалгааг асуудал тавихаас туршилтын төлөвлөгөө хүртэл бүтэцжүүлэхэд туслаач.' },
    en: { purpose: 'Research Organization', subject: 'Research Methodology', starter: 'Help structure a scientific research project from research question to experimental protocol.' },
  },
  'hypothesis-agent': {
    mn: { purpose: 'Таамаглал дэвшүүлэх', subject: 'Шинжлэх ухааны таамаглал', starter: 'Миний санаанд шалгаж, няцаах боломжтой (фальсифицируемая) таамаглал томьёолоход туслаач.' },
    en: { purpose: 'Hypothesis Formation', subject: 'Scientific Hypotheses', starter: 'Help turn my idea into a testable, falsifiable scientific hypothesis with clear predictions.' },
  },
  'literature-review-agent': {
    mn: { purpose: 'Эрдэм шинжилгээний өгүүлэл задлах', subject: 'Шинжлэх ухааны ном зүй', starter: 'Эрдэм шинжилгээний өгүүллийг хэрхэн шүүмжлэлтэй уншиж, хүчтэй нотолгоог сул түүврээс ялгах вэ?' },
    en: { purpose: 'Literature Review', subject: 'Scientific Literature', starter: 'How do I read scientific papers critically and separate strong evidence from underpowered studies?' },
  },
  'experiment-designer': {
    mn: { purpose: 'Виртуал лаборатори ба туршилт', subject: 'Физик, хими ба математик (Лаборатори)', starter: 'Бодит тэгшитгэл, амьд симуляци, хэмжилттэй физик, хими эсвэл математикийн интерактив лаборатори бүтээнэ үү.' },
    en: { purpose: 'Virtual Labs & Experiments', subject: 'Physics, Chemistry & Math Labs', starter: 'Build an interactive physics, chemistry, or math lab with real differential equations, simulation, and measurements.' },
  },
  'data-analysis-agent': {
    mn: { purpose: 'Өгөгдлийн шинжилгээ', subject: 'Өгөгдлийн шинжилгээ', starter: 'Дүгнэлт нийтлэхээс өмнө өгөгдлийн шинжилгээнд ямар түгээмэл алдааг заавал шалгах ёстой вэ?' },
    en: { purpose: 'Data Analysis', subject: 'Data Analysis', starter: 'Which common data analysis pitfalls (leakage, outliers, selection bias) must be checked before publishing results?' },
  },
  'scientific-critic': {
    mn: { purpose: 'Судалгааны шүүмжлэл', subject: 'Эрдэм шинжилгээний хяналт', starter: 'Миний шинжлэх ухааны үндэслэлийг хатуу рецензентийн байр сууринаас шалгаж задлаач.' },
    en: { purpose: 'Scientific Critique', subject: 'Peer Review', starter: 'Critique my scientific argument from the perspective of a strict peer reviewer.' },
  },
  'theory-builder': {
    mn: { purpose: 'Онол ба математик загвар бүтээх', subject: 'Онолын физик, хими ба математик', starter: 'Аксиом, тэгшитгэлийн гаргалгаа, туршилтын шалгууртай шинжлэх ухааны онол эсвэл математик загвар бүтээнэ үү.' },
    en: { purpose: 'Theory & Model Builder', subject: 'Theoretical Physics, Chemistry & Math', starter: 'Formulate a falsifiable scientific theory or mathematical model with axioms, derivations, and experimental tests.' },
  },
  'discovery-agent': {
    mn: { purpose: 'Судалгааны шинэ чиглэл олох', subject: 'Нээлтийн түүх ба тэргүүн шугам', starter: 'Биологи, физик ба AI-ийн огтлолцол дээр судалгааны төсөл хийх ямар ирээдүйтэй чиглэлүүд байна вэ?' },
    en: { purpose: 'Discovery Frontiers', subject: 'Frontier Research', starter: 'What promising intersections of biology, physics, and AI are accessible for independent research projects?' },
  },
  'research-verifier': {
    mn: { purpose: 'Үр дүн шалгах', subject: 'Давтагдах чанар', starter: 'Миний судалгааны логик болон тооцооны дүгнэлтийг дотоод зөрчилгүй эсэхийг шалгаач.' },
    en: { purpose: 'Results Verifier', subject: 'Reproducibility', starter: 'Audit the logic and quantitative conclusions of my study for internal consistency.' },
  },
  'paper-writer': {
    mn: { purpose: 'Эрдэм шинжилгээний бичвэр бэлтгэх', subject: 'Академик бичлэг', starter: 'Асуудал болон хувь нэмэр тод сонсогдох байдлаар эрдэм шинжилгээний ажлын оршил засахад туслаач.' },
    en: { purpose: 'Academic Writing', subject: 'Scientific Papers', starter: 'Help tighten the introduction of my paper so the research gap and contribution stand out clearly.' },
  },

  // 5. AI & Coding
  'ai-engineer-agent': {
    mn: { purpose: 'AI архитектур', subject: 'AI Инженерчлэл', starter: 'Мэргэжлийн чиглүүлэгч болон хариултын шалгалттай AI системийн архитектурыг хэрхэн зөв зохион байгуулах вэ?' },
    en: { purpose: 'AI Architecture', subject: 'AI Engineering', starter: 'How should I design a production AI architecture with specialization routing, evals, and verification?' },
  },
  'ml-agent': {
    mn: { purpose: 'Машин сургалт', subject: 'Machine Learning', starter: 'Сургалтын өгөгдөл дээр 99% нарийвчлалтай загвар яагаад бодит өгөгдөл дээр унадаг вэ, хэрхэн оношлох вэ?' },
    en: { purpose: 'Machine Learning', subject: 'Machine Learning', starter: 'Why does a model with 99% training accuracy fail in production, and how do we diagnose overfitting?' },
  },
  'deep-learning-agent': {
    mn: { purpose: 'Гүн сургалт', subject: 'Deep Learning', starter: 'Муу нөхцөлдсөн алдааны гадаргуу дээр SGD with Momentum ба Adam хоёрын ялгаа юу вэ?' },
    en: { purpose: 'Deep Learning', subject: 'Deep Learning', starter: 'What distinguishes SGD with Momentum from Adam on ill-conditioned loss landscapes?' },
  },
  'neural-network-agent': {
    mn: { purpose: 'Нейрон сүлжээ', subject: 'Нейрон сүлжээний архитектур', starter: 'Трансформер дахь Self-Attention механизмын математикийг алхам алхмаар задлаач.' },
    en: { purpose: 'Neural Networks', subject: 'Neural Architectures', starter: 'Walk through the matrix math behind Self-Attention in Transformers step by step.' },
  },
  'algorithm-agent': {
    mn: { purpose: 'Алгоритм', subject: 'Алгоритм ба өгөгдлийн бүтэц', starter: 'Дейкстрагийн алгоритмын хугацааны үнэлгээ ба үнэн зөвийг баталж, сөрөг жин дээр хэзээ эвдэрдгийг харуулаач.' },
    en: { purpose: 'Algorithms', subject: 'Algorithms & Data Structures', starter: "Prove the complexity and correctness of Dijkstra's algorithm and show where negative edge weights break it." },
  },
  'python-agent': {
    mn: { purpose: 'Python', subject: 'Python', starter: 'Python дахь generator ба decorator хэрхэн ажилладаг, хэзээ санах ойг бодитоор хэмнэдгийг тайлбарлаач.' },
    en: { purpose: 'Python', subject: 'Python', starter: 'Explain how Python generators and decorators work under the hood and when generators genuinely save memory.' },
  },
  'backend-agent': {
    mn: { purpose: 'Backend ба том системүүд', subject: 'Backend ба системийн архитектур', starter: 'Node.js + TypeScript дээр дараалал болон гэмтлээс хамгаалах механизмтай олон файлтай backend архитектур зохио.' },
    en: { purpose: 'Backend & Scalable Systems', subject: 'Backend & System Architecture', starter: 'Design a fault-tolerant multi-file Node.js + TypeScript backend architecture with queues and idempotency.' },
  },
  'frontend-agent': {
    mn: { purpose: 'Вэбсайт, UI ба вэб төслүүд', subject: 'Вэб хөгжүүлэлт ба интерфэйс', starter: 'Харанхуй горимтой, интерактив карттай, дасан зохицох загвартай орчин үеийн танилцуулга вэбсайтыг нэг HTML файлд бичиж өгнө үү.' },
    en: { purpose: 'Websites, UI & Web Projects', subject: 'Web Development & UI Design', starter: 'Build a modern responsive portfolio website with dark theme and interactive cards in a single HTML file.' },
  },
  'database-agent': {
    mn: { purpose: 'Өгөгдлийн сан', subject: 'Өгөгдлийн сан', starter: 'B-Tree индексүүд SQL хайлтыг хэрхэн хурдасгадаг, бичих үйлдэлд хэзээ саад болж эхэлдэг вэ?' },
    en: { purpose: 'Databases', subject: 'Databases', starter: 'How do B-Tree indexes speed up SQL reads, and when does over-indexing hurt write throughput?' },
  },
  'code-reviewer': {
    mn: { purpose: 'Код шалгах', subject: 'Code Review', starter: 'Миний кодын хэсгийг логик алдаа, хязгаарын тохиолдол ба эмзэг байдлаар шалгаж өгөөч.' },
    en: { purpose: 'Code Review', subject: 'Code Review', starter: 'Review my code snippet for logic bugs, edge cases, race conditions, and security issues.' },
  },
  'debugger-agent': {
    mn: { purpose: 'Алдаа хайх', subject: 'Дибаг', starter: 'Алдааны үндсэн шалтгааныг олоход туслаач: stack trace болон давтагдах нөхцөлийг өгье.' },
    en: { purpose: 'Debugging', subject: 'Debugging', starter: 'Help isolate the root cause of this bug given the stack trace and reproduction steps.' },
  },
  'ai-research-agent': {
    mn: { purpose: 'AI судалгаа', subject: 'AI Судалгаа', starter: 'LLM яагаад зохиомол зүйл (hallucination) үүсгэдэг вэ, ямар архитектурын арга үүнийг бодитоор бууруулдаг вэ?' },
    en: { purpose: 'AI Research', subject: 'AI Research', starter: 'Why do LLMs hallucinate, and which architectural & verification techniques meaningfully reduce it?' },
  },

  // 6. Cognitive
  'cognitive-mirror-agent': {
    mn: { purpose: 'Бодлын явцын шинжилгээ', subject: 'Когнитив шинжилгээ', starter: 'Миний бодлын дарааллыг алхам алхмаар задалж, ямар далд таамаглал хийснийг минь харуулаач.' },
    en: { purpose: 'Reasoning Trace Analysis', subject: 'Cognitive Analysis', starter: 'Analyze my chain of reasoning step by step and pinpoint my hidden assumptions.' },
  },
  'reasoning-agent': {
    mn: { purpose: 'Логик', subject: 'Логик ба нотолгоо', starter: 'Логик дүгнэлтийн гинжин хэлхээг далд үсрэлт ба сэдэв солилтоос шалгахад туслаач.' },
    en: { purpose: 'Formal Reasoning', subject: 'Logic & Argumentation', starter: 'Audit a chain of deductive reasoning for hidden leaps and equivocations.' },
  },
  'critical-thinking-agent': {
    mn: { purpose: 'Шүүмжлэлт сэтгэлгээ', subject: 'Шүүмжлэлт сэтгэлгээ', starter: 'Энэ түгээмэл аргументыг задлаач: ямар когнитив гажуудал ба логик урхи нуугдаж байна вэ?' },
    en: { purpose: 'Critical Thinking', subject: 'Critical Thinking', starter: 'Dissect this popular claim: which cognitive biases and logical fallacies are hidden inside it?' },
  },
  'metacognition-agent': {
    mn: { purpose: 'Өөрийн сэтгэлгээг ухаарах', subject: 'Мета-танин мэдэхүй', starter: 'Зүгээр л загвар цээжлээгүй, сэдвийг үнэхээр ойлгосон эсэхээ өөрөө хэрхэн шалгах вэ?' },
    en: { purpose: 'Metacognition', subject: 'Metacognition', starter: 'How can I test whether I truly understand a topic versus merely memorizing solution templates?' },
  },
  'memory-agent': {
    mn: { purpose: 'Сургалтын ой санамж', subject: 'Ой тогтоолт ба давталт', starter: 'Утгагүй цээжлэлгүйгээр нарийн томьёонуудын интервалын давталтыг хэрхэн зохион байгуулах вэ?' },
    en: { purpose: 'Study Memory', subject: 'Memory & Spaced Recall', starter: 'How do I structure spaced repetition and active recall for complex formulas without rote cramming?' },
  },
  'error-dna-agent': {
    mn: { purpose: 'Давтагдах алдааны шинжилгээ', subject: 'Алдааны оношилгоо', starter: 'Би тэмдэг болон тодорхойлогдох мужийн хязгаар дээр байнга алддаг — шалтгааныг нь олж засахад туслаач.' },
    en: { purpose: 'Recurring Error Analysis', subject: 'Error Diagnostics', starter: 'I keep making sign mistakes and missing domain bounds — help diagnose the pattern and fix it.' },
  },
  'transfer-learning-agent': {
    mn: { purpose: 'Мэдлэг шилжүүлэх', subject: 'Зарчим шилжүүлэх', starter: 'Зарчим шилжүүлэх бодлого өгөөч: механикийн хадгалагдах хууль эдийн засаг эсвэл биологид хэрхэн илэрдэг вэ?' },
    en: { purpose: 'Knowledge Transfer', subject: 'Cross-Domain Transfer', starter: 'Give me a transfer problem: how does a conservation law from mechanics mirror dynamics in economics or biology?' },
  },
  'cognitive-assessment-agent': {
    mn: { purpose: 'Ур чадварын үнэлгээ', subject: 'Чадварын үнэлгээ', starter: 'Миний өгсөн шийдэл дээрх үндэслэлийн түвшинг магтаалгүй, тодорхой зөвлөмжтэй үнэлээч.' },
    en: { purpose: 'Cognitive Assessment', subject: 'Skill Evaluation', starter: 'Evaluate the rigor of my reasoning on this solution honestly and with concrete next steps.' },
  },
  'independent-thinking-agent': {
    mn: { purpose: 'Бие даасан байдлыг хөгжүүлэх', subject: 'Human First. AI Second', starter: 'Бэлэн төлөвлөгөө шууд битгий өг — энэ бодлогыг бодох 3 санааг өөрөө гаргахад минь туслаач.' },
    en: { purpose: 'Independent Thinking', subject: 'Human First. AI Second', starter: 'Do not give me a full plan yet — help me generate 3 solution hypotheses myself.' },
  },
  'learning-strategy-agent': {
    mn: { purpose: 'Сурах стратеги', subject: 'Сурах стратеги', starter: 'Олимпиадад бэлдэхэд аль арга нь илүү үр дүнтэй вэ: бэлэн бодолт унших уу эсвэл цагтай бие дааж оролдох уу?' },
    en: { purpose: 'Learning Strategies', subject: 'Study Strategy', starter: 'Which strategy works better for olympiad prep: reading worked solutions or timed solo attempts?' },
  },

  // 7. Verification
  'fact-checker': {
    mn: { purpose: 'Баримт шалгах', subject: 'Баримт нягтлал', starter: 'Энэ түүх эсвэл шинжлэх ухааны өгүүлбэрийг баримтын нарийвчлал ба домгоор шалгаж өгөөч.' },
    en: { purpose: 'Fact Checking', subject: 'Fact-Checking', starter: 'Check this historical or scientific statement for factual accuracy and common myths.' },
  },
  'source-verifier': {
    mn: { purpose: 'Эх сурвалж шалгах', subject: 'Эх сурвалж баталгаажуулалт', starter: 'Энэ тезис ямар анхдагч эх сурвалжид тулгуурласан бэ, юу нь батлагдсан, юу нь тайлбар вэ?' },
    en: { purpose: 'Source Verification', subject: 'Source Audit', starter: 'Which primary sources support this claim, and what is established evidence versus interpretation?' },
  },
  'logic-verifier': {
    mn: { purpose: 'Логик шалгах', subject: 'Логикийн аудит', starter: 'Эдгээр нөхцөлөөс дүгнэлт логикийн хувьд урган гарч байна уу, эсвэл логик үсрэлт байна уу шалгаач.' },
    en: { purpose: 'Logic Verification', subject: 'Logic Audit', starter: 'Verify whether the conclusion logically follows from these premises or hides a logical leap.' },
  },
  'math-verifier': {
    mn: { purpose: 'Тооцоо шалгах', subject: 'Тооцооны хяналт', starter: 'Миний тооцоог алхам алхмаар шалгаач — тэмдэг эсвэл зэрэг дээр алдаа гарсан бололтой.' },
    en: { purpose: 'Calculation Verification', subject: 'Math Audit', starter: 'Check my calculations line by line — there seems to be a sign or exponent slip.' },
  },
  'scientific-verifier': {
    mn: { purpose: 'Шинжлэх ухааны өгүүлбэр шалгах', subject: 'Шинжлэх ухааны баталгаажуулалт', starter: '«Дулаан үргэлж их дулаан багтаамжтай биеэс бага руу нь шилждэг» гэсэн өгүүлбэрийн шинжлэх ухааны үнэнийг шалгаач.' },
    en: { purpose: 'Scientific Claim Audit', subject: 'Scientific Verification', starter: 'Audit the claim: "Heat always flows from the body with higher heat capacity to the one with lower."' },
  },
  'hallucination-detector': {
    mn: { purpose: 'Баталгаагүй мэдэгдэл илрүүлэх', subject: 'Найдвартай байдлын хяналт', starter: 'Энэ текстийг (эсвэл өөр AI-ийн хариуг) шалгаач: аль хэсэг нь баталгаагүй зохиомол зүйл харагдаж байна вэ?' },
    en: { purpose: 'Hallucination Detection', subject: 'Reliability Audit', starter: 'Scan this text or AI output for fabricated terms, unverified citations, or false precision.' },
  },
  'consistency-agent': {
    mn: { purpose: 'Зөрчил шалгах', subject: 'Дотоод нийцтэй байдал', starter: 'Энэ тэмдэглэл эсвэл техникийн шаардлагыг хэсгүүдийн хоорондох дотоод зөрчил байгаа эсэхийг шалгаач.' },
    en: { purpose: 'Consistency Check', subject: 'Consistency', starter: 'Check these study notes or specifications for internal contradictions across sections.' },
  },
  'safety-agent': {
    mn: { purpose: 'Аюулгүй байдлын хяналт', subject: 'Аюулгүй байдал ба ёс зүй', starter: 'Сургуулийн хими эсвэл цахилгааны туршилтын төхөөрөмж бүтээхэд ямар аюулгүй байдлын эрсдэл байгааг үнэлээч.' },
    en: { purpose: 'Safety Control', subject: 'Safety & Ethics', starter: 'Assess safety risks when designing a school chemistry or high-voltage physics apparatus.' },
  },
  'quality-controller': {
    mn: { purpose: 'Хариултын чанарын хяналт', subject: 'Тайлбарын чанар', starter: 'Энэ тайлбарын чанарыг үнэлээч: юу нь илүүц үг вэ, мөн чанараараа юу дутуу байна вэ?' },
    en: { purpose: 'Quality Control', subject: 'Explanation Quality', starter: 'Evaluate the clarity and rigor of this explanation: what is fluff and what core step is missing?' },
  },

  // 8. Engineering
  'robotics-agent': {
    mn: { purpose: 'Робот техник', subject: 'Робот техник', starter: 'Тэнцвэржүүлэгч роботын PID тохируулагчийн коэффициентыг хэрхэн сонгох вэ, яагаад хэт савлагаа үүсдэг вэ?' },
    en: { purpose: 'Robotics', subject: 'Robotics', starter: 'How do you tune PID gains for a self-balancing robot, and why does overshoot happen?' },
  },
  'mechanical-engineering-agent': {
    mn: { purpose: 'Механик ба хийц', subject: 'Материалын эсэргүүцэл ба механик', starter: 'Гулзайлтын моментыг хэрхэн тооцоолж, хамгийн бага жинтэй дам нурууны огтлол сонгох вэ?' },
    en: { purpose: 'Mechanical Engineering', subject: 'Mechanics & Structures', starter: 'How do you compute bending moments and choose a minimum-mass beam cross-section?' },
  },
  'electrical-engineering-agent': {
    mn: { purpose: 'Цахилгаан техник', subject: 'Цахилгаан техник', starter: 'Салаалсан хэлхээг Кирхгофын дүрмээр тооцоолж чадлын тэнцвэрийг шалгацгаая.' },
    en: { purpose: 'Electrical Engineering', subject: 'Electrical Engineering', starter: "Let's solve a multi-loop circuit with Kirchhoff's laws and verify power balance." },
  },
  'electronics-agent': {
    mn: { purpose: 'Электроник', subject: 'Схем техник', starter: 'Инвертер өсгөгчийн схемд үйлдлийн өсгөгч хэрхэн ажилладаг, ханалт хаана үүсдэг вэ?' },
    en: { purpose: 'Electronics', subject: 'Circuit Design', starter: 'How does an op-amp behave in an inverting amplifier circuit and when does saturation occur?' },
  },
  'cad-agent': {
    mn: { purpose: '3D загварчлал', subject: 'CAD ба 3D хэвлэл', starter: 'Хөдөлгөөнтэй холболтыг 3D хэвлэхэд CAD загварт ямар хүлцэл ба завсар оруулах хэрэгтэй вэ?' },
    en: { purpose: '3D CAD Design', subject: 'CAD & 3D Printing', starter: 'What tolerances and clearances should I design into a 3D-printed moving joint?' },
  },
  'simulation-agent': {
    mn: { purpose: 'Компьютер загварчлал', subject: 'Тоон загварчлал', starter: 'Хэлбэлзлийн систем дээр Эйлерийн арга яагаад сарнидаг вэ, 4-р эрэмбийн Рунге–Кутта хэрхэн шийддэг вэ?' },
    en: { purpose: 'Numerical Simulation', subject: 'Numerical Modeling', starter: 'Why does explicit Euler diverge on oscillatory systems, and how does 4th-order Runge–Kutta stabilize it?' },
  },
  'aerospace-agent': {
    mn: { purpose: 'Агаарын ба сансрын инженерчлэл', subject: 'Сансрын инженерчлэл', starter: 'Циолковскийн тэгшитгэлийг задлаач: олон шаттай пуужин яагаад нэг шаттайгаас эрс илүү ашигтай вэ?' },
    en: { purpose: 'Aerospace Engineering', subject: 'Aerospace Engineering', starter: "Break down Tsiolkovsky's rocket equation: why are multi-stage rockets dramatically better than single-stage?" },
  },
  'systems-engineering-agent': {
    mn: { purpose: 'Системийн инженерчлэл', subject: 'Системийн инженерчлэл', starter: 'Автономит дрон хөгжүүлэхэд шаардлагын задаргаа болон нарийн хоолойн шинжилгээг хэрхэн хийх вэ?' },
    en: { purpose: 'Systems Engineering', subject: 'Systems Engineering', starter: 'How do you decompose requirements and run bottleneck / FMEA analysis for an autonomous drone?' },
  },
  'materials-agent': {
    mn: { purpose: 'Материал сонголт', subject: 'Инженерийн материал', starter: 'Хөнгөн даацын рамд хөнгөн цагааны хайлш, титан болон карбон композитоос сонгоход туслаач.' },
    en: { purpose: 'Engineering Materials', subject: 'Material Selection', starter: 'Help compare aluminum alloy, titanium, and carbon-fiber composite for a lightweight structural frame.' },
  },

  // 9. Orchestration
  'orchestrator-agent': {
    mn: { purpose: 'Агентуудыг удирдана', subject: 'ARCHI Оркестр', starter: 'Математик, физик ба инженерийн өнцгийг нэгтгэн цогц асуудлыг задлаач.' },
    en: { purpose: 'Agent Orchestrator', subject: 'ARCHI Orchestration', starter: 'Break down a complex problem by combining mathematical, physical, and engineering lenses.' },
  },
  'planner-agent': {
    mn: { purpose: 'Даалгавар төлөвлөнө', subject: 'Төлөвлөлт', starter: 'Миний сургалтын эсвэл инженерийн төслийг хэрэгжүүлэх алхам алхмын төлөвлөгөө гаргаач.' },
    en: { purpose: 'Task Planner', subject: 'Planning', starter: 'Draft a step-by-step milestone plan with dependencies and risks for my study or engineering project.' },
  },
  'router-agent': {
    mn: { purpose: 'Зөв агентыг сонгоно', subject: 'ARCHI Чиглүүлэлт', starter: 'Биофизикийн таамаглал шалгах ба загвар тооцоолоход Bilimora-ийн аль агентуудыг холбох нь зүйтэй вэ?' },
    en: { purpose: 'Agent Router', subject: 'ARCHI Routing', starter: 'Which Bilimora specialists are best suited to test a biophysics hypothesis and compute its model?' },
  },
  'task-manager-agent': {
    mn: { purpose: 'Даалгавар удирдана', subject: 'Даалгаврын удирдлага', starter: 'Олимпиад/шалгалтад бэлдэх том зорилгыг маань энэ долоо хоногийн тодорхой алхмууд болгож хуваагаач.' },
    en: { purpose: 'Task Manager', subject: 'Task Management', starter: 'Break my large olympiad/exam prep goal into concrete, prioritized tasks for this week.' },
  },
  'memory-coordinator': {
    mn: { purpose: 'Хам сэдэв удирдана', subject: 'Контекст удирдлага', starter: 'Энэ ярилцлагад бидний тогтоосон бүх зүйлийн бүтэцтэй хураангуй дүгнэлтийг гаргаач.' },
    en: { purpose: 'Context Coordinator', subject: 'Context Management', starter: 'Produce a structured summary of every key fact, assumption, and equation established in our session.' },
  },
  'agent-critic': {
    mn: { purpose: 'Агентуудын ажлыг шалгана', subject: 'AI Өөрийн хяналт', starter: 'Өмнөх тайлбарын сул тал эсвэл дутуу орхисон хэсгийг олооч.' },
    en: { purpose: 'Agent Self-Critic', subject: 'AI Self-Audit', starter: 'Find weak spots, hand-waving, or omitted edge cases in the previous explanation.' },
  },
  'agent-evaluator': {
    mn: { purpose: 'Агентуудын чанарыг үнэлнэ', subject: 'Чанарын үнэлгээ (Evals)', starter: 'AI багшийн тайлбарын чанарыг үнэлэх шалгуур үзүүлэлтийн рубрик зохио.' },
    en: { purpose: 'Agent Evaluator', subject: 'Quality Evals', starter: 'Create an evaluation rubric to score an AI mentor on rigor, pedagogy, and zero hallucinations.' },
  },
  'cost-optimizer': {
    mn: { purpose: 'Нөөц ба зардлыг оновчилно', subject: 'Тооцооллын үр ашиг', starter: 'Олон агентын системийн чанарыг бууруулахгүйгээр токен хэмнэж хурдыг хэрхэн нэмэх вэ?' },
    en: { purpose: 'Cost & Latency Optimizer', subject: 'Compute Efficiency', starter: 'How can we reduce token cost and latency in a multi-agent pipeline without losing rigor?' },
  },
  'workflow-manager': {
    mn: { purpose: 'Ажлын урсгалыг удирдана', subject: 'Пайплайн ба процесс', starter: 'Санаанаас тайлан хүртэл шинжлэх ухааны таамаглал шалгах ажлын урсгал (workflow) зохион байгуул.' },
    en: { purpose: 'Workflow Manager', subject: 'Pipelines & Processes', starter: 'Design a verification workflow from initial hypothesis to counterexamples and final report.' },
  },

  // 10. Featured Special Agents
  'scientific-challenger': {
    mn: {
      purpose: 'Суралцагчийн шинжлэх ухааны таамаглалыг сөрөг жишээ болон шалгагдахуйц аргументаар няцаахыг зорьдог.',
      subject: 'Таамаглал шалгах',
      starter: 'Миний таамаглалыг сөрөг жишээ ба баримтаар няцаагаад үзээч: «Үрэлтийн талбай том байх тусам гулсалтын үрэлтийн хүч үргэлж их байна».',
    },
    en: {
      purpose: 'Actively challenges a scientific hypothesis using counterexamples and testable arguments.',
      subject: 'Hypothesis Testing',
      starter: 'Try to refute my hypothesis with counterexamples: "The larger the contact area, the greater the sliding friction force."',
    },
  },
  'idea-generator': {
    mn: {
      purpose: 'Ер бусын, шинэлэг судалгааны чиглэлүүдийг гаргахад тусалдаг.',
      subject: 'Судалгааны санаа гаргах',
      starter: 'Долгионы физик эсвэл биологийн оновчлолын сэдвээр 4 өвөрмөц, бодитоор шалгаж болох судалгааны санаа санал болгооч.',
    },
    en: {
      purpose: 'Generates unconventional yet rigorously testable research directions.',
      subject: 'Research Ideation',
      starter: 'Propose 4 unconventional yet empirically testable research ideas in wave physics or biological optimization.',
    },
  },
  'assumption-detector': {
    mn: {
      purpose: 'Бодомж дахь далд таамаглалуудыг илрүүлдэг.',
      subject: 'Таамаглалын шинжилгээ',
      starter: '«Биет тойргоор тогтмол хурдтай хөдөлбөл хурдатгал нь тэг байна» гэсэн дүгнэлт доторх бүх далд таамаглалыг олооч.',
    },
    en: {
      purpose: 'Surfaces hidden, unstated assumptions inside proofs and reasoning.',
      subject: 'Assumption Analysis',
      starter: 'Identify every hidden assumption in: "If an object moves along a circle at constant speed, its acceleration is zero."',
    },
  },
  'knowledge-bridge': {
    mn: {
      purpose: 'Математик, физик, биологи ба информатикийн хоорондох гэнэтийн холбоосыг олдог.',
      subject: 'Салбар дундын холбоос',
      starter: 'Термодинамикийн энтропи, Шенноны мэдээллийн онол ба нейрон сүлжээний сургалтын хоорондох математик холбоосыг харуулаач.',
    },
    en: {
      purpose: 'Reveals deep structural isomorphisms across math, physics, biology, and CS.',
      subject: 'Interdisciplinary Bridges',
      starter: 'Show the mathematical and structural links between thermodynamic entropy, Shannon information, and neural network training.',
    },
  },
  'unsolved-problems-agent': {
    mn: {
      purpose: 'Түвшинд тохирсон нээлттэй шинжлэх ухааны асуудлыг сонгож, юу мэдэгдээд байгааг тайлбарладаг.',
      subject: 'Шинжлэх ухааны нээлттэй асуудлууд',
      starter: 'Тодорхойлолт нь одоо ойлгогдохоор 2 сонирхолтой нээлттэй асуудал сонгоод мэдэгдсэн зүйлийн хил хязгаарыг тайлбарлаач.',
    },
    en: {
      purpose: 'Curates open scientific problems suited to your level and clarifies what is already proven.',
      subject: 'Open Problems',
      starter: 'Pick 2 fascinating open problems whose statements are already accessible and explain where the boundary of known proof lies.',
    },
  },
  'independent-research-agent': {
    mn: {
      purpose: 'Суралцагчийн оюуны хөдөлмөрийг орлохгүйгээр бие даасан судалгаа зохион байгуулахад тусалдаг.',
      subject: 'Бие даасан судалгаа',
      starter: 'Би хиймэл оюунаар өөрийнхөө өмнөөс бичүүлэлгүй бие даасан судалгаа хиймээр байна. Ажлаа эхлүүлэх эхний асуултуудыг тавиач.',
    },
    en: {
      purpose: 'Helps organize independent research without replacing the student’s own thinking.',
      subject: 'Independent Research',
      starter: 'I want to conduct independent research without having AI write it for me. Ask the first framing questions to kick off.',
    },
  },
  'multi-perspective-agent': {
    mn: {
      purpose: 'Нэг асуудлыг математик, физик, инженерчлэл ба шинжлэх ухааны өнцгөөс зэрэгцүүлэн хардаг.',
      subject: 'Олон хэмжээст шинжилгээ',
      starter: '«Тооцоолох системийн оновчтой хэлбэр ба хөргөлт» асуудлыг математик, физик, инженерчлэл ба биологийн өнцгөөс авч үзээч.',
    },
    en: {
      purpose: 'Examines one problem simultaneously from math, physics, engineering, and scientific angles.',
      subject: 'Multi-Perspective Analysis',
      starter: 'Examine "Optimal geometry and cooling of compute systems" from mathematical, physical, engineering, and biological viewpoints.',
    },
  },
  'theory-tester': {
    mn: {
      purpose: 'Математик загваруудыг хязгаарын тохиолдол болон сөрөг жишээн дээр шалгадаг.',
      subject: 'Загварын стресс-тест',
      starter: 'Математик дүүжингийн $T = 2\\pi\\sqrt{L/g}$ томьёог шалгаач: ямар хязгаарын нөхцөлд ба яагаад нарийвчлал нь алдагддаг вэ?',
    },
    en: {
      purpose: 'Stress-tests mathematical models at limiting cases and counterexamples.',
      subject: 'Model Stress-Testing',
      starter: 'Stress-test the simple pendulum formula $T = 2\\pi\\sqrt{L/g}$: in which limiting regimes and why does it break down?',
    },
  },
};

export function getLocalizedAgent(
  agent: BilimoraAgent,
  lang: Lang
): { name: string; purpose: string; recommendedSubject: string; starterPrompt: string } {
  if (lang === 'ru') {
    return {
      name: agent.name,
      purpose: agent.purpose,
      recommendedSubject: agent.recommendedSubject,
      starterPrompt: agent.starterPrompt,
    };
  }
  const entry = AGENT_TR[agent.id]?.[lang];
  if (!entry) {
    return {
      name: agent.name,
      purpose: agent.purpose,
      recommendedSubject: agent.recommendedSubject,
      starterPrompt: agent.starterPrompt,
    };
  }
  return {
    name: agent.name,
    purpose: entry.purpose,
    recommendedSubject: entry.subject,
    starterPrompt: entry.starter,
  };
}
