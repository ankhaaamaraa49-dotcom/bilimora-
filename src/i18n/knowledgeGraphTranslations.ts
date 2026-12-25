import type { GraphDomain, KnowledgeNode } from '../data/knowledgeGraphData.ts';
import type { Language as Lang } from './translations.ts';

export const GRAPH_DOMAIN_LABELS: Record<'Все' | GraphDomain, { ru: string; mn: string; en: string }> = {
  Все: { ru: 'Все', mn: 'Бүгд', en: 'All' },
  Математика: { ru: 'Математика', mn: 'Математик', en: 'Mathematics' },
  Физика: { ru: 'Физика', mn: 'Физик', en: 'Physics' },
  Биохимия: { ru: 'Биохимия', mn: 'Биохими', en: 'Biochemistry' },
  'ИИ и алгоритмы': { ru: 'ИИ и алгоритмы', mn: 'AI ба алгоритмууд', en: 'AI & Algorithms' },
};

export function getGraphDomainLabel(dom: 'Все' | GraphDomain, lang: Lang): string {
  return GRAPH_DOMAIN_LABELS[dom]?.[lang] || dom;
}

export const KNOWLEDGE_NODE_TR: Record<
  string,
  {
    mn: {
      title: string;
      essence: string;
      boundaryConditions: string;
      misconception: string;
      openQuestion: string;
    };
    en: {
      title: string;
      essence: string;
      boundaryConditions: string;
      misconception: string;
      openQuestion: string;
    };
  }
> = {
  limits: {
    mn: {
      title: 'Хязгаар ба тасралтгүй чанар',
      essence: 'Тэгд шууд хуваахгүйгээр цэг рүү хязгааргүй ойртох үеийн системийн төлөвийг дүрслэх боломжийг олгодог.',
      boundaryConditions: 'Сонгодог хязгаар нь цоолсон орчинд функц тодорхойлогдсон байхыг шаардана; 2-р төрлийн тасралт дээр зүүн ба баруун хязгаар тэнцдэггүй.',
      misconception: '$x \\to a$ үеийн $f(x)$-ийн хязгаар нь $f(a)$ утгатай заавал тэнцүү байх албагүй — функц $a$ цэг дээр огт тодорхойлогдоогүй ч байж болно.',
      openQuestion: 'Стандарт бус анализ (гипер бодит тоонууд) болон конструктив математик анализын өөр сууриудыг өгдөг.',
    },
    en: {
      title: 'Limit and Continuity',
      essence: 'Describes system behavior arbitrarily close to a point without directly dividing by zero.',
      boundaryConditions: 'Classical limits require the function to be defined in a punctured neighborhood; at jump discontinuities, left and right limits differ.',
      misconception: 'The limit of $f(x)$ as $x \\to a$ need not equal $f(a)$ — the function might not even be defined at $a$.',
      openQuestion: 'Non-standard analysis (hyperreals) and constructive mathematics offer alternative foundations for analysis.',
    },
  },
  kinematics: {
    mn: {
      title: 'Кинематик ба төлөвийн вектор',
      essence: 'Хүчний шалтгааныг тодруулахаас өмнө хөдөлгөөний геометр болох байрлал, хурд, хурдатгалыг тодорхойлдог.',
      boundaryConditions: '$v \\sim c$ хурдад сонгодог хурд нэмэлт эвдэрч Лоренцийн хувиргалт шаардлагатай болдог.',
      misconception: 'Дээш шидсэн биеийн хамгийн дээд цэгт хурд тэг байх нь хурдатгал тэг гэсэн үг биш: $\\vec{a} = \\vec{g}$ хэвээр байна.',
      openQuestion: 'Планкийн масштаб ($10^{-35}\\text{ м}$) дээр гөлгөр траектор ба тасралтгүй орон зай-цаг хугацааны ойлголт өөрөө эргэлзээтэй.',
    },
    en: {
      title: 'Kinematics & State Vectors',
      essence: 'Describes the geometry of motion — position, velocity, and acceleration — prior to analyzing its dynamical causes (forces).',
      boundaryConditions: 'At relativistic speeds $v \\sim c$, classical velocity addition fails and Lorentz transformations are required.',
      misconception: 'Zero velocity at the apex of a throw does not mean zero acceleration: $\\vec{a} = \\vec{g}$ remains nonzero.',
      openQuestion: 'At the Planck scale ($10^{-35}\\text{ m}$), smooth trajectories and continuous spacetime themselves come into question.',
    },
  },
  'acid-base': {
    mn: {
      title: 'Протолитик тэнцвэр (pH)',
      essence: 'Уургийн цэнэг болон биохимийн урвалын тогтвортой байдлыг удирддаг протон өгөгч ба авагчдын тэнцвэрийг тодорхойлдог.',
      boundaryConditions: 'Концентрацаар илэрхийлсэн томьёо зөвхөн шингэлсэн усан уусмалд нарийвчлалтай; өндөр ионы хүчинд $a_{\\text{H}^+}$ идэвхжил хэрэгтэй.',
      misconception: 'Хүчтэй хүчил бодит уусмалд үргэлж бага pH-тай байдаггүй — молийн концентрац мөн чухал.',
      openQuestion: 'Ферментийн идэвхтэй төв дэх устөрөгчийн холбооны сүлжээгээр протон туннелчлэх нарийн динамик (Гроттусын механизм).',
    },
    en: {
      title: 'Acid-Base Equilibrium (pH)',
      essence: 'Governs the balance of proton donors and acceptors that controls protein charge and biochemical reaction stability.',
      boundaryConditions: 'The concentration formula is accurate only in dilute aqueous solutions; high ionic strength requires activities $a_{\\text{H}^+}$.',
      misconception: 'A strong acid does not automatically yield a very low pH — molar concentration matters just as much.',
      openQuestion: 'Exact quantum dynamics of proton tunneling along hydrogen-bond wires inside enzyme active sites (Grotthuss mechanism).',
    },
  },
  probability: {
    mn: {
      title: 'Магадлал ба энтропи',
      essence: 'Тархалтын тодорхойгүй байдлын зэрэг болон үзэгдлийг кодлоход шаардагдах хамгийн бага дундаж битийн тоог хэмждэг.',
      boundaryConditions: 'Шенноны дискрет томьёо тасралтгүй хэмжигдэхүүнд шууд шилждэггүй (дифференциал энтропи сөрөг байж болно).',
      misconception: 'Өндөр энтропи нь «зүй тогтолгүй эмх замбараагүй байдал» биш — жигд тархалт хамгийн тэгш хэмтэй бөгөөд статистикаар хатуу тодорхойлогддог.',
      openQuestion: 'Мэдээллийн энтропи, голограф зарчим ба квант таталцлын хоорондын холбоо.',
    },
    en: {
      title: 'Probability and Entropy',
      essence: 'Quantifies the uncertainty of a distribution and the minimum average bits needed to encode an event.',
      boundaryConditions: "Shannon's discrete entropy formula does not transfer directly to continuous variables (differential entropy can be negative).",
      misconception: 'High entropy does not mean lawless chaos — a uniform distribution is maximally symmetric and strictly governed by statistics.',
      openQuestion: 'Connections among information entropy, the holographic principle, and quantum gravity.',
    },
  },
  derivative: {
    mn: {
      title: 'Уламжлал ба градиент',
      essence: 'Функц хамгийн хурдан өсөх чиглэл ба системийн шугаман хариу урвалын агшин зуурын хурдыг заана.',
      boundaryConditions: 'Зөвхөн дифференциалчлагдах функцэд оршин байна; хугарлын цэгт (жишээ нь $\\text{ReLU}$ тэг дээр) субградиент ашигладаг.',
      misconception: '$\\nabla f = 0$ нөхцөл минимум байхыг баталгаажуулахгүй — тэр нь эмээлийн цэг эсвэл максимум байж болно.',
      openQuestion: 'Олон хэмжээст дифференциалчлагдахгүй ба дискрет бүтцийн үр ашигтай оновчлол.',
    },
    en: {
      title: 'Derivative and Gradient',
      essence: 'Points in the direction of steepest ascent and gives the instantaneous linear response rate of a system.',
      boundaryConditions: 'Exists only for differentiable functions; at kinks (like $\\text{ReLU}$ at zero), subgradients are used.',
      misconception: '$\\nabla f = 0$ does not guarantee a minimum — it can be a saddle point or a maximum.',
      openQuestion: 'Efficient optimization over high-dimensional non-differentiable and discrete structures.',
    },
  },
  newton2: {
    mn: {
      title: 'Динамик ба Ньютоны 2-р хууль',
      essence: 'Гадаад харилцан үйлчлэлийг импульсийн өөрчлөлттэй холбож, физикийг хөдөлгөөний дифференциал тэгшитгэл болгодог.',
      boundaryConditions: 'Зөвхөн инерциал тооллын системд биелнэ; инерциал бус системд инерцийн хүч нэмэгдэнэ; $v \\to c$ үед $\\vec{p}=\\gamma m\\vec{v}$ хэрэгтэй.',
      misconception: 'Хувьсах масстай үед (түлш шатааж буй пуужин) $F = ma$ буруу — үндсэн хэлбэр нь $F = dp/dt$ хэвээр байна.',
      openQuestion: 'Галактикийн масштаб дээр өөрчлөгдсөн Ньютоны динамик (MOND) ба харанхуй материйн таамаглалын өрсөлдөөн.',
    },
    en: {
      title: "Dynamics & Newton's 2nd Law",
      essence: 'Links external interactions to rate of momentum change, turning mechanics into differential equations of motion.',
      boundaryConditions: 'Holds in inertial frames (non-inertial frames require fictitious forces); as $v \\to c$, relativistic $\\vec{p}=\\gamma m\\vec{v}$ is required.',
      misconception: '$F = ma$ fails for variable-mass systems like rockets — the fundamental form remains $F = dp/dt$.',
      openQuestion: 'Modified Newtonian Dynamics (MOND) versus dark matter on galactic scales.',
    },
  },
  conservation: {
    mn: {
      title: 'Хадгалагдах хуулиуд ба тэгш хэм',
      essence: 'Нётерийн теорем: орон зай-цаг хугацааны тасралтгүй тэгш хэм бүрд хадгалагдах инвариант хэмжигдэхүүн харгалздаг.',
      boundaryConditions: 'Механик энерги зөвхөн консерватив хүчинд хадгалагдана; үрэлт ба цацралын үед энергийн хэсэг дулаанд шилжинэ.',
      misconception: 'Механик энерги хадгалагдахгүй байсан ч (жишээ нь мөргөлдөөн эсвэл дэлбэрэлтэд) импульс хадгалагдсаар байж болно.',
      openQuestion: 'Харьцангуйн ерөнхий онолд таталцлын орны энергийн локал тодорхойлолт.',
    },
    en: {
      title: 'Conservation Laws & Symmetries',
      essence: "Noether's theorem: every continuous symmetry of spacetime yields a corresponding conserved invariant quantity.",
      boundaryConditions: 'Mechanical energy is conserved only for conservative forces; friction and radiation dissipate energy as heat.',
      misconception: 'Momentum can still be conserved (e.g., in inelastic collisions or explosions) even when mechanical energy is not.',
      openQuestion: 'Local energy density of the gravitational field in General Relativity.',
    },
  },
  'enzyme-kinetics': {
    mn: {
      title: 'Кооператив холболт (Хиллийн тэгшитгэл)',
      essence: 'Эхний лиганд молекул холбогдоход уургийн конформаци болон үлдсэн төвүүдийн төрөлсөл хэрхэн өөрчлөгддөгийг харуулна.',
      boundaryConditions: 'Хиллийн коэффициент $n$ нь яг холбогдох төвийн тоо биш, кооператив чанарын эмпирик хэмжүүр юм.',
      misconception: 'Миоглобины гипербол муруй ($n=1$) ба гемоглобины S-хэлбэрийн муруй ($n \\approx 2.8$) нь $O_2$ ялгаруулалтаараа эрс ялгаатай.',
      openQuestion: 'Бодит цаг хугацаанд уургийн конформаци ба туннелчлэлийн квант-механик зохицуулалт.',
    },
    en: {
      title: 'Cooperative Binding (Hill Equation)',
      essence: 'Shows how binding the first ligand alters protein conformation and the affinity of remaining binding sites.',
      boundaryConditions: 'The Hill coefficient $n$ is an empirical measure of cooperativity, not literally the count of binding sites.',
      misconception: 'Myoglobin’s hyperbolic curve ($n=1$) and hemoglobin’s sigmoidal curve ($n \\approx 2.8$) behave radically differently in tissue $O_2$ release.',
      openQuestion: 'Real-time quantum-mechanical modulation of tunneling and protein conformational dynamics.',
    },
  },
  'harmonic-oscillator': {
    mn: {
      title: 'Шугаман бус дүүжин ба осциллятор',
      essence: 'Дүүжин, молекулын холбооноос эхлээд квант орон хүртэлх байгалийн хэлбэлзлийн түгээмэл загвар.',
      boundaryConditions: '$T = 2\\pi\\sqrt{L/g}$ изохрон үеийн ойролцоолол зөвхөн бага өнцөгт ($\\sin\\theta \\approx \\theta$, $\\sim 10^\\circ$ хүртэл) хүчинтэй.',
      misconception: 'Их амплитудтай үед дүүжингийн үе амплитудаас хамаарна (бүрэн эллиптик интегралаар илэрхийлэгддэг).',
      openQuestion: 'Шугаман бус дүүжингийн үелсэн гадаад өдөөлтийн үед детерминист хаос руу шилжих шилжилт.',
    },
    en: {
      title: 'Nonlinear Pendulum & Oscillator',
      essence: 'A universal oscillation model spanning pendulums, molecular bonds, and quantum fields.',
      boundaryConditions: 'The isochronous approximation $T = 2\\pi\\sqrt{L/g}$ holds only at small angles ($\\sin\\theta \\approx \\theta$, up to $\\sim 10^\\circ$).',
      misconception: 'At large amplitudes, the pendulum period depends on amplitude via a complete elliptic integral.',
      openQuestion: 'Route to deterministic chaos in periodically driven damped nonlinear oscillators.',
    },
  },
  thermodynamics: {
    mn: {
      title: 'Термодинамик ба чөлөөт энерги',
      essence: 'Энтальпийн ашиг ба энтропийн сарнилын өрсөлдөөнөөр үйл явцын аяндаа явагдах чиглэлийг тодорхойлно.',
      boundaryConditions: 'Сонгодог термодинамик $N \\sim 10^{23}$ тэнцвэрийн макро системийг тайлбарлана; нано системд флуктуаци дундажтай жишигддэг.',
      misconception: 'Хоёрдугаар хууль зөвхөн битүү системд энтропи буурахыг хориглодог; нээлттэй амьд эс энергийн урсгалаар дотоод энтропио бууруулдаг.',
      openQuestion: 'Квант сүлэлдээн ба хэт жижиг молекулын машинуудын термодинамик.',
    },
    en: {
      title: 'Thermodynamics & Free Energy',
      essence: 'Determines spontaneous process direction via the competition between enthalpy gain and entropy dispersal.',
      boundaryConditions: 'Classical thermodynamics describes equilibrium macrosystems ($N \\sim 10^{23}$); in nanoscale systems, fluctuations rival averages.',
      misconception: 'The Second Law forbids entropy decrease only in closed systems; an open living cell lowers internal entropy via energy throughput.',
      openQuestion: 'Thermodynamics of quantum entanglement and nanoscale molecular machines.',
    },
  },
  'bohr-effect': {
    mn: {
      title: 'Борын нөлөө ба $O_2$ зөөвөрлөлт',
      essence: 'Ажиллаж буй эдэд pH буурч $pCO_2$ өсөхөд диссоциацийн муруй баруун тийш шилжин ($P_{50}$ өсөж), хүчилтөрөгчийг яг хэрэгтэй газар чөлөөлнө.',
      boundaryConditions: 'Хэт ацидоз эсвэл $CO$-ийн хордлого нь цулцанд $pO_2$ хэвийн байсан ч төрөлслийн зохицуулалтыг эвддэг.',
      misconception: 'Борын нөлөө «цусны хүчилтөрөгчийн нөөцийг нэмдэггүй», харин хялгасан судсанд эдэд өгөх хувийг оновчилдог.',
      openQuestion: 'Гем бүлгийн субмикросекундын динамикийн түвшинд $T \\leftrightarrow R$ аллостерик шилжилтийн нарийн зохицуулалт.',
    },
    en: {
      title: 'Bohr Effect & $O_2$ Delivery',
      essence: 'Lower pH and higher $pCO_2$ in active tissues shift the dissociation curve right (raising $P_{50}$), releasing oxygen right where it is needed.',
      boundaryConditions: 'Severe acidosis or $CO$ poisoning disrupts affinity regulation even when alveolar $pO_2$ is normal.',
      misconception: 'The Bohr effect does not "increase total blood oxygen capacity" — it optimizes the fraction unloaded in capillaries.',
      openQuestion: 'Fine regulation of the $T \\leftrightarrow R$ allosteric transition at sub-microsecond heme dynamics.',
    },
  },
  'loss-functions': {
    mn: {
      title: 'Машин сургалтын алдааны ландшафт',
      essence: 'Загвар сургах бодлогыг олон хэмжээст жингийн орон зайд алдааны функцийн минимум хайх геометр бодлого болгон хувиргадаг.',
      boundaryConditions: 'Регуляризацигүйгээр сургалтын өгөгдөл дээрх глобал минимум хэт таарч (overfitting) шинэ өгөгдөл дээр мууддаг.',
      misconception: 'Сургалт дээр тэг алдаатай байх нь ойлголт биш — хараагүй жишээн дээр ерөнхийлөх чадвар хамгийн чухал.',
      openQuestion: 'Сая сая илүү жинтэй хэт параметржсэн нейрон сүлжээнүүд яагаад сонгодог VC-хэмжээсийн онолоос илүү ерөнхийлдөг вэ?',
    },
    en: {
      title: 'Loss Landscapes in Machine Learning',
      essence: 'Turns model training into a geometric search for minima of an error function in high-dimensional weight space.',
      boundaryConditions: 'Without regularization, reaching the global minimum on training data leads to overfitting on unseen inputs.',
      misconception: 'Zero training error does not mean understanding — generalization on unseen examples is what matters.',
      openQuestion: 'Why overparameterized neural networks generalize far better than classical VC-dimension bounds predict.',
    },
  },
  'phase-space': {
    mn: {
      title: 'Фазын орон зай ба аттракторууд',
      essence: 'Системийн хугацааны хувьслыг геометр траектор болгон хувиргаж, тогтворжилт, унтралт ба сепаратрисыг шууд харуулдаг.',
      boundaryConditions: 'Консерватив системд фазын эзэлхүүн хадгалагдана (Лиувиллийн теорем); үрэлтийн үед траекторууд аттрактор руу шахагдана.',
      misconception: 'Автономит системийн фазын хөрөг дээр траекторууд огтлолцох боломжгүй — эс бөгөөс нэг төлөвөөс олон ирээдүй үүсэх байсан.',
      openQuestion: 'Нарийн төвөгтэй уур амьсгал болон биологийн аттракторуудын эгзэгтэй шилжилтийн цэгийг (tipping points) урьдчилан таамаглах.',
    },
    en: {
      title: 'Phase Space and Attractors',
      essence: 'Turns time evolution into a geometric trajectory, immediately revealing stability, damping, and separatrices.',
      boundaryConditions: "In conservative systems phase volume is preserved (Liouville's theorem); with friction, trajectories contract onto an attractor.",
      misconception: 'Trajectories of an autonomous system cannot cross in phase space — doing so would imply non-unique futures from one state.',
      openQuestion: 'Predicting critical tipping points in complex climate and biological attractors.',
    },
  },
  'gradient-descent': {
    mn: {
      title: 'Градиентын уналт ба импульс (SGD / Momentum)',
      essence: 'Сургалтын хурд $\\eta$ ба инерц $\\beta$-г тэнцвэржүүлэн алдааны функцийн эсрэг градиентын дагуу алхам алхмаар бууна.',
      boundaryConditions: '$\\eta > 2/L_{\\max}$ хэт том алхамд процесс экспоненциал хэлбэлзлээр сарнидаг.',
      misconception: 'Том сургалтын алхам зүгээр л «хурдан сургаад» зогсохгүй — нарийн минимумыг алгасаж нийлэлтийг эвдэж чадна.',
      openQuestion: 'Стохастик градиентын уналтын далд хазайлтын (implicit bias) онолын тайлбар.',
    },
    en: {
      title: 'Gradient Descent & Momentum (SGD)',
      essence: 'Iteratively steps opposite the loss gradient, balancing learning rate $\\eta$ and momentum $\\beta$.',
      boundaryConditions: 'For too large a step size $\\eta > 2/L_{\\max}$, updates diverge with exponentially growing oscillations.',
      misconception: 'A larger learning rate does not merely "train faster" — it can overshoot narrow valleys and destroy convergence.',
      openQuestion: 'Theoretical foundations of the implicit bias of stochastic gradient descent.',
    },
  },
};

export function getLocalizedGraphNode(node: KnowledgeNode, lang: Lang): KnowledgeNode {
  if (lang === 'ru') return node;
  const entry = KNOWLEDGE_NODE_TR[node.id]?.[lang];
  if (!entry) return node;
  return {
    ...node,
    title: entry.title,
    essence: entry.essence,
    boundaryConditions: entry.boundaryConditions,
    misconception: entry.misconception,
    openQuestion: entry.openQuestion,
  };
}
