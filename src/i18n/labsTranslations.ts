import type { Language } from './translations.ts';
import type { ElementCategory, PeriodicElement, ReactionMediumId } from '../data/periodicTableData.ts';
import type { GravityPlanetId, OpticsGlassId } from '../utils/lab3dPhysicsChem.ts';

export const OPTICS_GLASS_I18N: Record<OpticsGlassId, Record<Language, string>> = {
  water: { ru: 'Вода (n=1.33)', mn: 'Ус (n=1.33)', en: 'Water (n=1.33)' },
  crown: { ru: 'Кронглас (n=1.52)', mn: 'Крон шил (n=1.52)', en: 'Crown Glass (n=1.52)' },
  flint: { ru: 'Флинтглас (n=1.68)', mn: 'Флинт шил (n=1.68)', en: 'Flint Glass (n=1.68)' },
  diamond: { ru: 'Алмаз (n=2.42)', mn: 'Алмаз (n=2.42)', en: 'Diamond (n=2.42)' },
};

export type SimulationLabId =
  | 'pendulum'
  | 'surface3d'
  | 'bohr'
  | 'gradient'
  | 'titration'
  | 'lorentz'
  | 'fourier';

export interface LocalizedTextSet {
  mn: string;
  en: string;
}

export const GRAVITY_PRESET_I18N: Record<
  GravityPlanetId,
  Record<Language, { label: string; desc: string }>
> = {
  earth: {
    ru: { label: 'Земля', desc: 'Стандартная гравитация 9.81 м/с²' },
    mn: { label: 'Дэлхий', desc: 'Стандарт таталцал 9.81 м/с²' },
    en: { label: 'Earth', desc: 'Standard gravity 9.81 m/s²' },
  },
  moon: {
    ru: { label: 'Луна', desc: 'Слабая гравитация 1.62 м/с² (~1/6 g)' },
    mn: { label: 'Сар', desc: 'Сул таталцал 1.62 м/с² (~1/6 g)' },
    en: { label: 'Moon', desc: 'Weak gravity 1.62 m/s² (~1/6 g)' },
  },
  mars: {
    ru: { label: 'Марс', desc: 'Умеренная гравитация 3.72 м/с²' },
    mn: { label: 'Ангараг', desc: 'Дунд зэргийн таталцал 3.72 м/с²' },
    en: { label: 'Mars', desc: 'Moderate gravity 3.72 m/s²' },
  },
  jupiter: {
    ru: { label: 'Юпитер', desc: 'Высокая гравитация 24.79 м/с²' },
    mn: { label: 'Бархасбадь', desc: 'Хүчтэй таталцал 24.79 м/с²' },
    en: { label: 'Jupiter', desc: 'High gravity 24.79 m/s²' },
  },
};

export const CATEGORY_META_I18N: Record<ElementCategory, Record<Language, string>> = {
  alkali: { ru: 'Щелочные металлы', mn: 'Шүлтийн металл', en: 'Alkali metals' },
  alkaline_earth: { ru: 'Щелочноземельные', mn: 'Шүлтийн шороон металл', en: 'Alkaline earth' },
  transition: { ru: 'Переходные металлы', mn: 'Шилжилтийн металл', en: 'Transition metals' },
  post_transition: { ru: 'Постпереходные', mn: 'Шилжилтийн дараах', en: 'Post-transition' },
  metalloid: { ru: 'Полуметаллы', mn: 'Хагас металл', en: 'Metalloids' },
  nonmetal: { ru: 'Неметаллы', mn: 'Металл бус', en: 'Nonmetals' },
  halogen: { ru: 'Галогены', mn: 'Галогенууд', en: 'Halogens' },
  noble_gas: { ru: 'Инертные газы', mn: 'Инерт хий', en: 'Noble gases' },
  lanthanide: { ru: 'Лантаноиды', mn: 'Лантаноидууд', en: 'Lanthanides' },
  actinide: { ru: 'Актиноиды', mn: 'Актиноидууд', en: 'Actinides' },
};

export const REACTION_MEDIA_I18N: Record<
  ReactionMediumId,
  Record<Language, { label: string; desc: string }>
> = {
  water: {
    ru: { label: 'Дистилл. вода', desc: 'Нейтральная среда с универсальным индикатором' },
    mn: { label: 'Нэрмэл ус', desc: 'Универсал индикатортой саармаг орчин' },
    en: { label: 'Distilled water', desc: 'Neutral medium with universal indicator' },
  },
  hcl: {
    ru: { label: 'Соляная кислота', desc: 'Сильная кислота — проверка активности металлов (выделение H₂↑)' },
    mn: { label: 'Давсны хүчил', desc: 'Хүчтэй хүчил — металлын идэвх шалгах (H₂↑ ялгарна)' },
    en: { label: 'Hydrochloric acid', desc: 'Strong acid — tests metal activity (H₂↑ gas release)' },
  },
  cuso4: {
    ru: { label: 'Сульфат меди', desc: 'Голубой раствор ионов Cu²⁺ — реакции замещения' },
    mn: { label: 'Зэсийн сульфат', desc: 'Cu²⁺ ионы цэнхэр уусмал — халах урвал' },
    en: { label: 'Copper sulfate', desc: 'Sky-blue Cu²⁺ solution — displacement reactions' },
  },
  air_flame: {
    ru: { label: 'Горелка Бунзена (O₂)', desc: 'Окрашивание пламени и горение на воздухе' },
    mn: { label: 'Бунзений шатаагч (O₂)', desc: 'Дөлийн өнгө ба агаарт шаталт' },
    en: { label: 'Bunsen burner (O₂)', desc: 'Flame emission colors & combustion in air' },
  },
  naoh: {
    ru: { label: 'Щёлочь (NaOH)', desc: 'Щелочная среда — амфотерные металлы и неметаллы' },
    mn: { label: 'Шүлт (NaOH)', desc: 'Шүлтлэг орчин — амфотер металл ба металл бус' },
    en: { label: 'Alkali (NaOH)', desc: 'Alkaline medium — amphoteric metals & nonmetals' },
  },
};

export const PERIODIC_ELEMENT_I18N: Record<
  string,
  { mnName: string; enName: string; mnNote: string; enNote: string }
> = {
  H: { mnName: 'Устөрөгч', enName: 'Hydrogen', mnNote: 'Хамгийн хөнгөн хий; хүчилтөрөгчтэй шатаж ус үүсгэнэ.', enNote: 'Lightest gas; burns with oxygen to form water.' },
  He: { mnName: 'Гели', enName: 'Helium', mnNote: 'Ердийн нөхцөлд бүрэн инерт хий; 1s² дублеттай.', enNote: 'Completely inert under standard conditions; 1s² doublet.' },
  Li: { mnName: 'Лити', enName: 'Lithium', mnNote: 'Усан дээр хөвж H₂ ялгаруулан шуугина; дөлийг кармин улаан болгоно.', enNote: 'Floats on water fizzing H₂; colors flames carmine-red.' },
  Be: { mnName: 'Берилли', enName: 'Beryllium', mnNote: 'Бат бөх BeO исэл хальсаар бүрхэгдсэн; амфотер.', enNote: 'Protected by tough BeO oxide film; amphoteric.' },
  B: { mnName: 'Бор', enName: 'Boron', mnNote: 'Дөлөнд тод ногоон өнгө өгдөг.', enNote: 'Produces a bright green flame emission.' },
  C: { mnName: 'Нүүрстөрөгч', enName: 'Carbon', mnNote: 'Органик химийн үндэс; ус болон хүчилд уусахгүй.', enNote: 'Backbone of organic chemistry; insoluble in water and acids.' },
  N: { mnName: 'Азот', enName: 'Nitrogen', mnNote: 'N≡N гурвалсан холбоо нь молекулыг маш бат бөх болгодог.', enNote: 'Triple N≡N bond makes the molecule extraordinarily stable.' },
  O: { mnName: 'Хүчилтөрөгч', enName: 'Oxygen', mnNote: 'Хүчтэй исэлдүүлэгч; шаталт ба амьсгалыг дэмжинэ.', enNote: 'Strong oxidizer; supports combustion and respiration.' },
  F: { mnName: 'Фтор', enName: 'Fluorine', mnNote: 'Хамгийн цахилгаан сөрөг элемент (зөвхөн виртуал загварт аюулгүй).', enNote: 'Most electronegative element (safe only in virtual simulation).' },
  Ne: { mnName: 'Неон', enName: 'Neon', mnNote: 'Дүүрсэн бүрхүүлтэй инерт хий; цэнэг алдалтад улаан улбар шар гэрэлтэнэ.', enNote: 'Noble gas with full shell; glows red-orange in discharge.' },
  Na: { mnName: 'Натри', enName: 'Sodium', mnNote: 'Устай эрчимтэй урвалд орж гадаргуугаар гүйнэ (H₂↑), шар дөл.', enNote: 'Reacts vigorously with water (skitters with H₂↑), yellow flame.' },
  Mg: { mnName: 'Магни', enName: 'Magnesium', mnNote: 'Хүчилд эрчимтэй уусаж H₂↑ ялгаруулна; хурц цагаан дөлөөр шатна.', enNote: 'Dissolves briskly in acids with H₂↑; burns with blinding white flame.' },
  Al: { mnName: 'Хөнгөн цагаан', enName: 'Aluminum', mnNote: 'Амфотер металл: HCl болон NaOH-той хоёулантай нь урвалд орж H₂ ялгаруулна.', enNote: 'Amphoteric metal: reacts with both HCl and NaOH, releasing H₂.' },
  Si: { mnName: 'Цахиур', enName: 'Silicon', mnNote: 'Микроэлектроникийн үндэс; халуун шүлтэд уусна.', enNote: 'Core of microelectronics; dissolves in hot alkali.' },
  P: { mnName: 'Фосфор', enName: 'Phosphorus', mnNote: 'Агаарт P₄O₁₀ цагаан утаа гарган шатна (виртуал загвар).', enNote: 'Burns in air with white P₄O₁₀ smoke (virtual model only).' },
  S: { mnName: 'Хүхэр', enName: 'Sulfur', mnNote: 'Усанд уусахгүй; гоёмсог цэнхэр дөлөөр шатна.', enNote: 'Insoluble in water; burns with a vivid blue flame.' },
  Cl: { mnName: 'Хлор', enName: 'Chlorine', mnNote: 'Шар-ногоон исэлдүүлэгч хий (3D виртуал загвар).', enNote: 'Yellow-green oxidizing gas (safe 3D simulation).' },
  Ar: { mnName: 'Аргон', enName: 'Argon', mnNote: 'Инерт хий; Дэлхийн агаар мандлын ~0.93%.', enNote: 'Inert gas; makes up ~0.93% of Earth atmosphere.' },
  K: { mnName: 'Кали', enName: 'Potassium', mnNote: 'Устай оч гарган урвалд орно (ягаан дөл).', enNote: 'Ignites on contact with water (lilac-violet flame).' },
  Ca: { mnName: 'Кальци', enName: 'Calcium', mnNote: 'Усанд H₂ бөмбөлөг, булингартай Ca(OH)₂ үүсгэнэ; тоосгон улаан дөл.', enNote: 'Sinks in water releasing H₂ and cloudy Ca(OH)₂; brick-red flame.' },
  Sc: { mnName: 'Сканди', enName: 'Scandium', mnNote: 'Хөнгөн шилжилтийн металл; хүчилтэй урвалд орно.', enNote: 'Light transition metal; reacts with acids.' },
  Ti: { mnName: 'Титан', enName: 'Titanium', mnNote: 'TiO₂ хальсны ачаар зэврэлтэд онцгой тэсвэртэй.', enNote: 'Exceptionally corrosion-resistant thanks to TiO₂ film.' },
  V: { mnName: 'Ванади', enName: 'Vanadium', mnNote: 'Олон өнгийн исэлдэлтийн зэргээрээ (+2..+5) алдартай.', enNote: 'Famous for vivid multi-colored oxidation states (+2..+5).' },
  Cr: { mnName: 'Хром', enName: 'Chromium', mnNote: 'Давсны хүчилд Cr²⁺/Cr³⁺ цэнхэр-ногоон уусмал үүсгэнэ.', enNote: 'Forms blue-green Cr²⁺/Cr³⁺ solutions in hydrochloric acid.' },
  Mn: { mnName: 'Марганец', enName: 'Manganese', mnNote: 'Хүчилд амархан исэлдэж бараг өнгөгүй Mn²⁺ болно.', enNote: 'Easily oxidized in acid to nearly colorless Mn²⁺.' },
  Fe: { mnName: 'Төмөр', enName: 'Iron', mnNote: 'CuSO₄-аас зэсийг хална: уусмал ногоорч (FeSO₄), улаан Cu тунана!', enNote: 'Displaces copper from CuSO₄: solution turns green (FeSO₄), red Cu deposits!' },
  Co: { mnName: 'Кобальт', enName: 'Cobalt', mnNote: 'Хүчилтэй урвалдаж ягаан-малин Co²⁺ ион үүсгэнэ.', enNote: 'Forms rose-pink Co²⁺ ions with acid.' },
  Ni: { mnName: 'Никель', enName: 'Nickel', mnNote: 'HCl-д удаан уусаж ногоон NiCl₂ үүсгэнэ.', enNote: 'Slowly dissolves in HCl forming green NiCl₂.' },
  Cu: { mnName: 'Зэс', enName: 'Copper', mnNote: 'Идэвхийн эгнээнд H-ийн баруун талд — шингэлсэн HCl-тэй урвалдахгүй; маргад дөл!', enNote: 'Below hydrogen in reactivity series — unreactive in dilute HCl; emerald flame!' },
  Zn: { mnName: 'Цайр', enName: 'Zinc', mnNote: 'Сонгодог урвал: HCl-д жигд H₂↑ бөмбөлөг гаргана; амфотер.', enNote: 'Classic reaction: steady H₂↑ stream in HCl; amphoteric.' },
  Ga: { mnName: 'Галли', enName: 'Gallium', mnNote: 'Дулаан гарт хайлдаг (Tхайлах = 29.8 °C).', enNote: 'Melts right in a warm palm (mp = 29.8 °C).' },
  Ge: { mnName: 'Германи', enName: 'Germanium', mnNote: 'Хагас дамжуулагч; ус ба шингэлсэн хүчилд тэсвэртэй.', enNote: 'Semiconductor; resistant to water and dilute acids.' },
  As: { mnName: 'Хүнцэл', enName: 'Arsenic', mnNote: 'Хортой хагас металл (зөвхөн аюулгүй симуляци).', enNote: 'Toxic metalloid (safe simulation only).' },
  Se: { mnName: 'Селен', enName: 'Selenium', mnNote: 'Фотоэлементэд ашигладаг гэрэл мэдрэмтгий металл бус.', enNote: 'Photosensitive nonmetal used in photovoltaic cells.' },
  Br: { mnName: 'Бром', enName: 'Bromine', mnNote: 'Тасалгааны температурт шингэн цорын ганц металл бус; хүрэн өнгөтэй.', enNote: 'Only liquid nonmetal at room temperature; reddish-brown.' },
  Kr: { mnName: 'Криптон', enName: 'Krypton', mnNote: 'Гаднах октет бүрэн дүүрсэн инерт хий.', enNote: 'Inert gas with a complete outer octet.' },
  Rb: { mnName: 'Рубиди', enName: 'Rubidium', mnNote: 'Устай маш эрчимтэй урвалд орно; малин-улаан дөл.', enNote: 'Reacts violently with water; crimson-red flame.' },
  Sr: { mnName: 'Стронци', enName: 'Strontium', mnNote: 'Дөлийг салют мэт гүн тод улаан өнгөөр будна.', enNote: 'Colors flames brilliant crimson used in fireworks.' },
  Y: { mnName: 'Иттри', enName: 'Yttrium', mnNote: 'Хэт дамжуулагч ба улаан люминофорт ашигладаг.', enNote: 'Used in superconductors and red phosphors.' },
  Zr: { mnName: 'Циркони', enName: 'Zirconium', mnNote: 'Хүчил ба усанд маш тэсвэртэй.', enNote: 'Highly resistant to acids and water.' },
  Nb: { mnName: 'Ниоби', enName: 'Niobium', mnNote: 'Хэт дамжуулагч, галд тэсвэртэй металл.', enNote: 'Superconducting refractory metal.' },
  Mo: { mnName: 'Молибден', enName: 'Molybdenum', mnNote: 'Халуунд тэсвэртэй ган ба ферментэд чухал.', enNote: 'Essential for heat-resistant steels and enzymes.' },
  Tc: { mnName: 'Технеци', enName: 'Technetium', mnNote: 'Хамгийн анх зохиомлоор гарган авсан цацраг идэвхт элемент.', enNote: 'First artificially produced radioactive element.' },
  Ru: { mnName: 'Рутени', enName: 'Ruthenium', mnNote: 'Цагаан алтны бүлгийн үнэт металл; катализатор.', enNote: 'Noble platinum-group metal; catalyst.' },
  Rh: { mnName: 'Роди', enName: 'Rhodium', mnNote: 'Хамгийн өндөр ойлтын чадвартай; өнгөө алдахгүй.', enNote: 'Record reflectivity; resists tarnishing.' },
  Pd: { mnName: 'Паллади', enName: 'Palladium', mnNote: 'Өөрийн эзэлхүүнээс 900 дахин их устөрөгч шингээх чадвартай.', enNote: 'Can absorb up to 900 times its volume of hydrogen.' },
  Ag: { mnName: 'Мөнгө', enName: 'Silver', mnNote: 'Цахилгаан хамгийн сайн дамжуулагч; HCl-тэй урвалдахгүй.', enNote: 'Best electrical conductor; does not react with HCl.' },
  Cd: { mnName: 'Кадми', enName: 'Cadmium', mnNote: 'Зөөлөн металл (хортой; зөвхөн виртуал загвар).', enNote: 'Soft metal (toxic; virtual model only).' },
  In: { mnName: 'Инди', enName: 'Indium', mnNote: 'ITO тунгалаг дамжуулагч дэлгэцийн үндэс.', enNote: 'Basis of transparent ITO conductive screens.' },
  Sn: { mnName: 'Цагаан тугалга', enName: 'Tin', mnNote: 'HCl-д удаан H₂ устөрөгч ялгаруулна.', enNote: 'Slowly releases H₂ gas in HCl.' },
  Sb: { mnName: 'Сурьма', enName: 'Antimony', mnNote: 'Хэврэг мөнгөлөг хагас металл.', enNote: 'Brittle silvery metalloid.' },
  Te: { mnName: 'Теллур', enName: 'Tellurium', mnNote: 'Термоцахилгаан ба нарны хавтанд ашигладаг.', enNote: 'Used in thermoelectrics and solar panels.' },
  I: { mnName: 'Иод', enName: 'Iodine', mnNote: 'Халаахад гайхамшигтай нил ягаан уур болон сублимацлагддаг!', enNote: 'Sublimes upon heating into striking violet vapor!' },
  Xe: { mnName: 'Ксенон', enName: 'Xenon', mnNote: 'Сансрын хөлгийн ионы хөдөлгүүрт ксенон ашигладаг.', enNote: 'Spacecraft ion thrusters use xenon propellant.' },
  Cs: { mnName: 'Цези', enName: 'Cesium', mnNote: 'Секундын эталон (атомын цаг); устай агшин зуур урвалд орно.', enNote: 'Standard for the second (atomic clocks); explodes in water.' },
  Ba: { mnName: 'Бари', enName: 'Barium', mnNote: 'Бунзений дөлөнд тод ногоон өнгө өгнө.', enNote: 'Gives a bright apple-green color in Bunsen flame.' },
  La: { mnName: 'Лантан', enName: 'Lanthanum', mnNote: 'Лантаноидын эгнээний анхдагч элемент.', enNote: 'First element of the lanthanide series.' },
  Hf: { mnName: 'Гафни', enName: 'Hafnium', mnNote: 'Тэсвэртэй галд тэсвэртэй металл.', enNote: 'Corrosion-resistant refractory metal.' },
  Ta: { mnName: 'Тантал', enName: 'Tantalum', mnNote: 'Био-нийцтэй бөгөөд хүчилд бараг уусахгүй.', enNote: 'Biocompatible and virtually insoluble in acids.' },
  W: { mnName: 'Вольфрам', enName: 'Tungsten', mnNote: 'Металлууд дундаас хамгийн өндөр хайлах температуртай (3422 °C).', enNote: 'Highest melting point of all metals (3422 °C).' },
  Re: { mnName: 'Рени', enName: 'Rhenium', mnNote: 'Дэлхийн царцдас дахь хамгийн ховор элементүүдийн нэг.', enNote: 'One of the rarest elements in Earth crust.' },
  Os: { mnName: 'Осми', enName: 'Osmium', mnNote: 'Хамгийн нягт тогтвортой элемент (22.59 г/см³).', enNote: 'Densest stable element (22.59 g/cm³).' },
  Ir: { mnName: 'Ириди', enName: 'Iridium', mnNote: 'Чикшулуб солир унасан давхаргын индикатор (K-Pg хил).', enNote: 'Marker of the Chicxulub asteroid impact (K-Pg boundary).' },
  Pt: { mnName: 'Цагаан алт', enName: 'Platinum', mnNote: 'Үнэт металл; ус болон HCl-тэй аль алинтай нь урвалдахгүй.', enNote: 'Noble metal; unreactive with both water and HCl.' },
  Au: { mnName: 'Алт', enName: 'Gold', mnNote: 'Ус, хүчилтөрөгч болон ердийн хүчилд тэсвэртэй (6s релятивист эффект!).', enNote: 'Resists water, oxygen, and common acids (6s relativistic effects!).' },
  Hg: { mnName: 'Мөнгөн ус', enName: 'Mercury', mnNote: '25 °C-т шингэн цорын ганц металл (хортой — виртуал загвар).', enNote: 'Only liquid metal at 25 °C (toxic — virtual model only).' },
  Tl: { mnName: 'Талли', enName: 'Thallium', mnNote: 'Дөлийг маргад ногоон болгодог (зөвхөн загвар).', enNote: 'Colors flame emerald green (simulation only).' },
  Pb: { mnName: 'Хар тугалга', enName: 'Lead', mnNote: 'γ-цацрагийн хамгаалалтын дэлгэц; HCl-д идэвхгүйжинэ.', enNote: 'Gamma-ray shielding; passivates in HCl.' },
  Bi: { mnName: 'Висмут', enName: 'Bismuth', mnNote: 'Солонгорсон шаталсан талстаараа алдартай.', enNote: 'Famous for iridescent hopper crystals.' },
  Po: { mnName: 'Полони', enName: 'Polonium', mnNote: 'Ховор цацраг идэвхт элемент (зөвхөн онолын лавлагаа).', enNote: 'Rare radioactive element (theoretical reference only).' },
  At: { mnName: 'Астат', enName: 'Astatine', mnNote: 'Байгаль дахь хамгийн ховор галоген.', enNote: 'Rarest naturally occurring halogen.' },
  Rn: { mnName: 'Радон', enName: 'Radon', mnNote: 'Цацраг идэвхт инерт хий.', enNote: 'Radioactive noble gas.' },
  Fr: { mnName: 'Франци', enName: 'Francium', mnNote: 'Маш тогтворгүй шүлтийн металл (онолын тооцоолол).', enNote: 'Extremely unstable alkali metal (theoretical model).' },
  Ra: { mnName: 'Ради', enName: 'Radium', mnNote: 'Мари ба Пьер Кюри нээсэн (онолын лавлагаа).', enNote: 'Discovered by Marie and Pierre Curie (theoretical note).' },
  U: { mnName: 'Уран', enName: 'Uranium', mnNote: 'Актиноид; ²³⁵U изотопыг цөмийн эрчим хүчинд ашигладаг.', enNote: 'Actinide; ²³⁵U isotope powers nuclear reactors (theory only).' },
};

export function getLocalizedElementName(el: PeriodicElement, lang: Language): string {
  if (lang === 'ru') return el.nameRu;
  const entry = PERIODIC_ELEMENT_I18N[el.symbol];
  if (!entry) return el.nameRu;
  return lang === 'mn' ? entry.mnName : entry.enName;
}

export function getLocalizedElementNote(el: PeriodicElement, lang: Language): string {
  if (lang === 'ru') return el.reactivityNote;
  const entry = PERIODIC_ELEMENT_I18N[el.symbol];
  if (!entry) return el.reactivityNote;
  return lang === 'mn' ? entry.mnNote : entry.enNote;
}

export const LAB3D_MISSIONS_I18N: Record<
  string,
  Record<
    Language,
    {
      title: string;
      question: string;
      promptHint: string;
      options: Array<{ label: string; diagnosis: string }>;
      numericLabel?: string;
      numericUnit?: string;
      firstPrinciplesDerivation: string;
    }
  >
> = {
  'mission-moon-scale': {
    ru: {
      title: 'Миссия 1 · Динамометр на Луне (Физика)',
      question:
        'На Земле к пружине жёсткостью k = 50 Н/м подвесили гирю массой 0.50 кг. Мы переносим всю 3D-установку на Луну (g = 1.62 м/с²). Что произойдёт с удлинением пружины и показанием динамометра?',
      promptHint: 'Сравни массу m (инвариант) и силу тяжести F = m·g до запуска 3D-опыта.',
      options: [
        {
          label: 'Показание динамометра и удлинение уменьшатся ~в 6 раз (до ~0.81 Н и ~16.2 мм), а жёсткость k не изменится',
          diagnosis:
            'Точно! Масса гири 0.5 кг не зависит от планеты, но вес mg уменьшается пропорционально g, поэтому по закону Гука x = mg/k тоже падает в 6 раз.',
        },
        {
          label: 'На Луне уменьшится сама жёсткость пружины k, а удлинение останется 98 мм',
          diagnosis:
            'Ловушка: жёсткость k зависит от материала и геометрии витков пружины, а не от гравитации. На Луне уменьшается именно действующая сила тяжести mg.',
        },
        {
          label: 'Динамометр покажет 0 Н, потому что на Луне нет атмосферы',
          diagnosis:
            'Отсутствие воздуха убирает лишь слабую выталкивающую силу Архимеда, но лунная гравитация g = 1.62 м/с² никуда не исчезает!',
        },
      ],
      numericLabel: 'Рассчитай ожидаемое показание динамометра на Луне (при m = 0.50 кг)',
      numericUnit: 'Н',
      firstPrinciplesDerivation:
        'Вес тела $F = m \\cdot g = 0.50 \\cdot 1.62 = 0.81\\text{ Н}$. По закону Гука удлинение $x = \\frac{F}{k} = \\frac{0.81}{50} = 0.0162\\text{ м} = 16.2\\text{ мм}$.',
    },
    mn: {
      title: 'Даалгавар 1 · Саран дээрх динамометр (Физик)',
      question:
        'Дэлхий дээр k = 50 Н/м хөшүүнтэй пүршинд 0.50 кг туухай зүүлээ. Бид бүх 3D төхөөрөмжийг Сар руу шилжүүлнэ (g = 1.62 м/с²). Пүршний суналт ба динамометрийн заалт яаж өөрчлөгдөх вэ?',
      promptHint: '3D туршилт эхлүүлэхийн өмнө масс m (инвариант) ба хүндийн хүч F = m·g-г харьцуул.',
      options: [
        {
          label: 'Динамометрийн заалт ба суналт ~6 дахин багасаж (~0.81 Н ба ~16.2 мм), харин k хөшүүн өөрчлөгдөхгүй',
          diagnosis:
            'Зөв! 0.5 кг масс нь гарагаас хамаарахгүй, харин жин mg нь g-тэй пропорциональ багасах тул Гукийн хуулиар x = mg/k мөн 6 дахин буурна.',
        },
        {
          label: 'Саран дээр пүршний k хөшүүн өөрөө багасаж, суналт 98 мм хэвээр үлдэнэ',
          diagnosis:
            'Анхаар: k хөшүүн нь пүршний материал ба ороодосны хэлбэрээс хамаарна уу гэхээс таталцлаас хамаарахгүй. Саран дээр үйлчлэх жин mg багасдаг.',
        },
        {
          label: 'Саран дээр агаар мандалгүй тул динамометр 0 Н заана',
          diagnosis:
            'Агааргүй байх нь зөвхөн сул Архимедын өргөх хүчийг арилгана, харин Сарны g = 1.62 м/с² таталцал хэвээр байна!',
        },
      ],
      numericLabel: 'Саран дээрх динамометрийн заалтыг тооцоол (m = 0.50 кг үед)',
      numericUnit: 'Н',
      firstPrinciplesDerivation:
        'Биеийн жин $F = m \\cdot g = 0.50 \\cdot 1.62 = 0.81\\text{ Н}$. Гукийн хуулиар суналт $x = \\frac{F}{k} = \\frac{0.81}{50} = 0.0162\\text{ м} = 16.2\\text{ мм}$.',
    },
    en: {
      title: 'Mission 1 · Dynamometer on the Moon (Physics)',
      question:
        'On Earth, a 0.50 kg weight hangs on a spring with stiffness k = 50 N/m. We move the entire 3D rig to the Moon (g = 1.62 m/s²). What happens to the spring extension and scale reading?',
      promptHint: 'Compare invariant mass m against gravitational force F = m·g before running the 3D test.',
      options: [
        {
          label: 'Both scale reading and extension drop ~6x (to ~0.81 N and ~16.2 mm), while stiffness k stays unchanged',
          diagnosis:
            'Spot on! The 0.5 kg mass does not depend on the planet, but weight mg scales with g, so by Hooke’s law x = mg/k drops 6-fold.',
        },
        {
          label: 'Moon gravity reduces the spring stiffness k itself while extension stays 98 mm',
          diagnosis:
            'Trap: spring stiffness k depends on material and coil geometry, not gravity. On the Moon, the applied weight force mg decreases.',
        },
        {
          label: 'The dynamometer reads 0 N because the Moon has no atmosphere',
          diagnosis:
            'Lack of air only removes tiny buoyancy, while lunar gravity g = 1.62 m/s² is still very much present!',
        },
      ],
      numericLabel: 'Calculate the expected scale reading on the Moon (m = 0.50 kg)',
      numericUnit: 'N',
      firstPrinciplesDerivation:
        'Weight force $F = m \\cdot g = 0.50 \\cdot 1.62 = 0.81\\text{ N}$. Hooke’s law gives extension $x = \\frac{F}{k} = \\frac{0.81}{50} = 0.0162\\text{ m} = 16.2\\text{ mm}$.',
    },
  },
  'mission-series-vs-parallel': {
    ru: {
      title: 'Миссия 2 · Две пружины последовательно (Физика)',
      question:
        'К первой пружине (k₁ = 60 Н/м) снизу последовательно присоединили вторую такую же пружину (k₂ = 60 Н/м) и подвесили груз 0.30 кг на Земле. Станет ли связка вдвое жёстче или вдвое мягче?',
      promptHint: 'При последовательном соединении обе пружины испытывают одну и ту же силу F, а их удлинения складываются.',
      options: [
        {
          label: 'Система станет вдвое мягче: k_общ = 30 Н/м, а удлинение удвоится',
          diagnosis:
            'Верно! При последовательном соединении x = x₁ + x₂ = F/k₁ + F/k₂, откуда 1/k_общ = 1/k₁ + 1/k₂ = 2/60 → k_общ = 30 Н/м.',
        },
        {
          label: 'Жёсткости сложатся: k_общ = k₁ + k₂ = 120 Н/м',
          diagnosis:
            'Сложение жёсткостей (k₁ + k₂) работает при параллельном соединении, когда пружины делят нагрузку пополам. При последовательном они тянутся обе полной силой F!',
        },
        {
          label: 'Удлинение не изменится, так как нагрузка всё равно одна и та же',
          diagnosis:
            'Сила натяжения в обеих пружинах равна mg, поэтому каждая пружина растянется на F/k — суммарное растяжение станет в 2 раза больше.',
        },
      ],
      numericLabel: 'Вычисли эквивалентную жёсткость k_общ',
      numericUnit: 'Н/м',
      firstPrinciplesDerivation:
        'Последовательное соединение: $x_{\\Sigma} = \\frac{F}{k_1} + \\frac{F}{k_2} \\Rightarrow k_{\\text{eff}} = \\frac{k_1 k_2}{k_1 + k_2} = \\frac{3600}{120} = 30\\text{ Н/м}$.',
    },
    mn: {
      title: 'Даалгавар 2 · Цуваа хоёр пүрш (Физик)',
      question:
        'Эхний пүршинд (k₁ = 60 Н/м) доороос нь ижил хоёр дахь пүрш (k₂ = 60 Н/м) цуваа холбож, Дэлхий дээр 0.30 кг ачаа зүүлээ. Холбоос хоёр дахин хатуу болох уу эсвэл хоёр дахин зөөлөн болох уу?',
      promptHint: 'Цуваа холболтын үед хоёр пүрш хоёулаа ижил F хүчийг мэдэрч, суналтууд нь нэмэгддэг.',
      options: [
        {
          label: 'Систем хоёр дахин зөөлөрнө: k_нийт = 30 Н/м болж, суналт хоёр дахин ихсэнэ',
          diagnosis:
            'Зөв! Цуваа холболтод x = x₁ + x₂ = F/k₁ + F/k₂ тул 1/k_нийт = 1/k₁ + 1/k₂ = 2/60 → k_нийт = 30 Н/м.',
        },
        {
          label: 'Хөшүүнүүд нэмэгдэнэ: k_нийт = k₁ + k₂ = 120 Н/м',
          diagnosis:
            'Хөшүүний нийлбэр (k₁ + k₂) нь пүршнүүд ачааг хувааж даах зэрэгцээ холболтод үйлчилдэг. Цуваа үед тус бүр нь бүтэн F хүчээр татагдана!',
        },
        {
          label: 'Ачаалал хэвээр учраас суналт өөрчлөгдөхгүй',
          diagnosis:
            'Хоёр пүрш хоёулаа mg хүчээр татагдах тул тус бүр F/k сунаж, нийт суналт 2 дахин нэмэгдэнэ.',
        },
      ],
      numericLabel: 'Эквивалент хөшүүн k_нийт-ийг тооцоол',
      numericUnit: 'Н/м',
      firstPrinciplesDerivation:
        'Цуваа холболт: $x_{\\Sigma} = \\frac{F}{k_1} + \\frac{F}{k_2} \\Rightarrow k_{\\text{eff}} = \\frac{k_1 k_2}{k_1 + k_2} = \\frac{3600}{120} = 30\\text{ Н/м}$.',
    },
    en: {
      title: 'Mission 2 · Two Springs in Series (Physics)',
      question:
        'A second identical spring (k₂ = 60 N/m) is connected in series below the first spring (k₁ = 60 N/m) holding a 0.30 kg mass on Earth. Does the pair become twice as stiff or twice as soft?',
      promptHint: 'In series coupling, both springs carry the full tension F and their extensions add up.',
      options: [
        {
          label: 'Twice as soft: k_eff = 30 N/m and total extension doubles',
          diagnosis:
            'Correct! In series, x = x₁ + x₂ = F/k₁ + F/k₂, yielding 1/k_eff = 1/k₁ + 1/k₂ = 2/60 → k_eff = 30 N/m.',
        },
        {
          label: 'Stiffnesses add up: k_eff = k₁ + k₂ = 120 N/m',
          diagnosis:
            'Adding k₁ + k₂ applies to parallel springs sharing the load. In series, each spring pulls the full force F!',
        },
        {
          label: 'Extension stays the same because the hanging weight is unchanged',
          diagnosis:
            'Each spring experiences tension mg and stretches by F/k, doubling total displacement.',
        },
      ],
      numericLabel: 'Compute equivalent stiffness k_eff',
      numericUnit: 'N/m',
      firstPrinciplesDerivation:
        'Series combination: $x_{\\Sigma} = \\frac{F}{k_1} + \\frac{F}{k_2} \\Rightarrow k_{\\text{eff}} = \\frac{k_1 k_2}{k_1 + k_2} = \\frac{3600}{120} = 30\\text{ N/m}$.',
    },
  },
  'mission-titration-acetate': {
    ru: {
      title: 'Миссия 3 · Гидролиз в точке эквивалентности (Химия)',
      question:
        'В конической колбе на магнитной мешалке находится 25 мл 0.10 М уксусной кислоты CH₃COOH с фенолфталеином. Из бюретки прикапали ровно 25 мл 0.10 М NaOH. Каким будет pH и цвет раствора в колбе?',
      promptHint: 'Вся кислота превратилась в соль CH₃COONa. Взаимодействует ли ацетат-ион CH₃COO⁻ с водой?',
      options: [
        {
          label: 'pH ≈ 8.7 (щелочная среда), раствор станет бледно-розовым из-за гидролиза CH₃COO⁻',
          diagnosis:
            'Отлично! Анион слабой кислоты CH₃COO⁻ отнимает протон у воды (CH₃COO⁻ + H₂O ⇌ CH₃COOH + OH⁻), делая раствор слабощелочным — именно поэтому фенолфталеин окрашивается.',
        },
        {
          label: 'pH строго 7.00 (нейтральная среда), раствор останется бесцветным',
          diagnosis:
            'pH = 7.00 бывает только при титровании сильной кислоты сильной щёлочью (например HCl + NaOH). У слабой уксусной кислоты соль подвергается гидролизу по аниону!',
        },
        {
          label: 'pH < 4.5 (кислая среда), потому что уксусная кислота слабая и не реагирует с NaOH',
          diagnosis:
            'Щёлочь NaOH полностью связывает слабую кислоту CH₃COOH в соль CH₃COONa, поэтому кислотность полностью исчезает.',
        },
      ],
      numericLabel: 'Оцени pH в точке эквивалентности (0.10 М CH₃COOH + 0.10 М NaOH)',
      numericUnit: 'pH',
      firstPrinciplesDerivation:
        'В точке эквивалентности $[\\text{CH}_3\\text{COO}^-] = 0.05\\text{ моль/л}$. Константа гидролиза $K_h = K_w / K_a \\approx 5.71 \\cdot 10^{-10}$, откуда $[\\text{OH}^-] \\approx \\sqrt{K_h \\cdot 0.05} \\Rightarrow \\text{pH} \\approx 8.72$.',
    },
    mn: {
      title: 'Даалгавар 3 · Эквивалент цэг дэх гидролиз (Хими)',
      question:
        'Соронзон хутгууртай колбонд фенолфталеинтэй 25 мл 0.10 М цууны хүчил CH₃COOH байна. Бюреткээс яг 25 мл 0.10 М NaOH дусаав. Колбонд pH болон уусмалын өнгө ямар болох вэ?',
      promptHint: 'Бүх хүчил CH₃COONa давс болон хувирсан. Ацетат-ион CH₃COO⁻ устай урвалдах уу?',
      options: [
        {
          label: 'pH ≈ 8.7 (шүлтлэг орчин), CH₃COO⁻ гидролизийн улмаас уусмал цайвар ягаан болно',
          diagnosis:
            'Маш сайн! Сул хүчлийн анион CH₃COO⁻ уснаас протон авч (CH₃COO⁻ + H₂O ⇌ CH₃COOH + OH⁻) сул шүлтлэг орчин үүсгэдэг тул фенолфталеин ягаан өнгөтэй болно.',
        },
        {
          label: 'pH яг 7.00 (саармаг орчин), уусмал өнгөгүй хэвээр үлдэнэ',
          diagnosis:
            'pH = 7.00 зөвхөн хүчтэй хүчлийг хүчтэй шүлтээр (жишээ нь HCl + NaOH) титрлэхэд тохиолдоно. Сул цууны хүчлийн давс анионоороо гидролизд ордог!',
        },
        {
          label: 'Цууны хүчил сул бөгөөд NaOH-той урвалдахгүй тул pH < 4.5 хэвээр үлдэнэ',
          diagnosis:
            'NaOH шүлт нь сул CH₃COOH хүчлийг бүрэн холбож CH₃COONa давс болгодог.',
        },
      ],
      numericLabel: 'Эквивалент цэг дэх pH-ийг үнэл (0.10 М CH₃COOH + 0.10 М NaOH)',
      numericUnit: 'pH',
      firstPrinciplesDerivation:
        'Эквивалент цэгт $[\\text{CH}_3\\text{COO}^-] = 0.05\\text{ моль/л}$. Гидролизийн тогтмол $K_h = K_w / K_a \\approx 5.71 \\cdot 10^{-10}$, эндээс $[\\text{OH}^-] \\approx \\sqrt{K_h \\cdot 0.05} \\Rightarrow \\text{pH} \\approx 8.72$.',
    },
    en: {
      title: 'Mission 3 · Equivalence Point Hydrolysis (Chemistry)',
      question:
        'A conical flask on a magnetic stirrer holds 25 mL of 0.10 M acetic acid CH₃COOH with phenolphthalein. Exactly 25 mL of 0.10 M NaOH is added. What are the pH and color at equivalence?',
      promptHint: 'All acid has turned into CH₃COONa salt. Does acetate ion CH₃COO⁻ react with water?',
      options: [
        {
          label: 'pH ≈ 8.7 (basic), turning pale pink due to CH₃COO⁻ anion hydrolysis',
          diagnosis:
            'Excellent! Acetate acts as a weak base (CH₃COO⁻ + H₂O ⇌ CH₃COOH + OH⁻), making the equivalence point mildly alkaline so phenolphthalein turns pink.',
        },
        {
          label: 'pH strictly 7.00 (neutral), solution stays colorless',
          diagnosis:
            'pH = 7.00 only holds for strong acid + strong base (e.g., HCl + NaOH). Weak acid salts hydrolyze!',
        },
        {
          label: 'pH < 4.5 (acidic) because weak acetic acid does not react with NaOH',
          diagnosis:
            'Strong base NaOH completely neutralizes weak acetic acid into CH₃COONa.',
        },
      ],
      numericLabel: 'Estimate pH at equivalence (0.10 M CH₃COOH + 0.10 M NaOH)',
      numericUnit: 'pH',
      firstPrinciplesDerivation:
        'At equivalence $[\\text{CH}_3\\text{COO}^-] = 0.05\\text{ mol/L}$. With $K_h = K_w / K_a \\approx 5.71 \\cdot 10^{-10}$, $[\\text{OH}^-] \\approx \\sqrt{K_h \\cdot 0.05} \\Rightarrow \\text{pH} \\approx 8.72$.',
    },
  },
  'mission-copper-ligand': {
    ru: {
      title: 'Миссия 4 · Смена цвета и лиганды в колбе (Химия)',
      question:
        'При медленном добавлении раствора аммиака NH₃ к голубому раствору CuSO₄ сначала выпадает бледно-бирюзовый осадок, а затем раствор становится ярко-индиго. Почему осадок исчезает?',
      promptHint: 'Сравни силу координационных связей ионов Cu²⁺ с водой и аммиаком.',
      options: [
        {
          label: 'Избыток NH₃ замещает лиганды H₂O и растворяет Cu(OH)₂ с образованием прочного комплекса [Cu(NH₃)₄]²⁺',
          diagnosis:
            'Точно! Более сильные доноры электронной пары NH₃ связывают ион Cu²⁺ в устойчивый тетраамминмедный(II) комплекс глубокого сине-фиолетового цвета.',
        },
        {
          label: 'Медь восстанавливается аммиаком до металлической пыли',
          diagnosis:
            'При комнатной температуре в водном растворе степень окисления меди остаётся +2 — меняется только координационная сфера вокруг иона Cu²⁺.',
        },
        {
          label: 'Это просто оптический обман из-за нагревания колбы на плитке',
          diagnosis:
            'Глубокий цвет вызван расщеплением d-орбиталей меди сильным полем лигандов NH₃ (сдвигом полосы поглощения в спектре).',
        },
      ],
      firstPrinciplesDerivation:
        'Этап 1: $\\text{Cu}^{2+} + 2\\text{NH}_3\\cdot\\text{H}_2\\text{O} \\to \\text{Cu(OH)}_2\\downarrow + 2\\text{NH}_4^+$. Этап 2: $\\text{Cu(OH)}_2 + 4\\text{NH}_3 \\to [\\text{Cu(NH}_3)_4]^{2+} + 2\\text{OH}^-$.',
    },
    mn: {
      title: 'Даалгавар 4 · Өнгө солигдох ба лиганд комплексууд (Хими)',
      question:
        'Цэнхэр CuSO₄ уусмалд аммиакийн уусмал NH₃ аажмаар нэмэхэд эхлээд цайвар оюу тунадас бууж, дараа нь гүн хөх ягаан өнгөтэй болдог. Тунадас яагаад уусдаг вэ?',
      promptHint: 'Cu²⁺ ионы ус ба аммиактай үүсгэх координацын холбооны хүчийг харьцуул.',
      options: [
        {
          label: 'Илүүдэл NH₃ нь H₂O лигандыг орлож, Cu(OH)₂-ийг уусган бат бөх [Cu(NH₃)₄]²⁺ комплекс үүсгэнэ',
          diagnosis:
            'Зөв! Илүү хүчтэй электрон хос донор болох NH₃ нь Cu²⁺ ионтой гүн хөх ягаан өнгийн тогтвортой тетраамминзэс(II) комплекс үүсгэнэ.',
        },
        {
          label: 'Аммиак зэсийг металл тоос болтол ангижруулдаг',
          diagnosis:
            'Тасалгааны температурт зэсийн исэлдэлтийн зэрэг +2 хэвээр үлдэж, зөвхөн Cu²⁺ орчмын координацын хүрээ өөрчлөгддөг.',
        },
        {
          label: 'Энэ нь хавтан халалтаас үүдсэн оптик төөрөгдөл',
          diagnosis:
            'Гүн өнгө нь NH₃ лигандын хүчтэй орон дахь зэсийн d-орбиталуудын салаалалттай холбоотой.',
        },
      ],
      firstPrinciplesDerivation:
        'Үе шат 1: $\\text{Cu}^{2+} + 2\\text{NH}_3\\cdot\\text{H}_2\\text{O} \\to \\text{Cu(OH)}_2\\downarrow + 2\\text{NH}_4^+$. Үе шат 2: $\\text{Cu(OH)}_2 + 4\\text{NH}_3 \\to [\\text{Cu(NH}_3)_4]^{2+} + 2\\text{OH}^-$.',
    },
    en: {
      title: 'Mission 4 · Color Shift & Ligand Exchange (Chemistry)',
      question:
        'Slowly adding ammonia NH₃ to light-blue CuSO₄ first yields a pale turquoise precipitate, then dissolves into deep royal indigo. Why does the precipitate disappear?',
      promptHint: 'Compare the coordination bond strength of Cu²⁺ with H₂O vs NH₃.',
      options: [
        {
          label: 'Excess NH₃ displaces H₂O ligands and dissolves Cu(OH)₂ into stable [Cu(NH₃)₄]²⁺ complex',
          diagnosis:
            'Exact! Stronger electron-pair donor NH₃ coordinates Cu²⁺ into the intensely deep blue-violet tetraamminecopper(II) complex.',
        },
        {
          label: 'Ammonia reduces copper into metallic copper dust',
          diagnosis:
            'At room temperature copper stays in the +2 oxidation state; only its coordination sphere changes.',
        },
        {
          label: 'It is merely an optical illusion from the hotplate heating',
          diagnosis:
            'The intense indigo arises from d-orbital crystal-field splitting by strong NH₃ ligands.',
        },
      ],
      firstPrinciplesDerivation:
        'Step 1: $\\text{Cu}^{2+} + 2\\text{NH}_3\\cdot\\text{H}_2\\text{O} \\to \\text{Cu(OH)}_2\\downarrow + 2\\text{NH}_4^+$. Step 2: $\\text{Cu(OH)}_2 + 4\\text{NH}_3 \\to [\\text{Cu(NH}_3)_4]^{2+} + 2\\text{OH}^-$.',
    },
  },
  'mission-prism-dispersion': {
    ru: {
      title: 'Миссия 5 · Дисперсия света в стеклянной призме (Оптика)',
      question:
        'На равностороннюю призму из тяжёлого флинтгласа (n = 1.68) направили узкий белый луч. Какие лучи отклонятся от первоначального направления СИЛЬНЕЕ: фиолетовые (λ = 410 нм) или красные (λ = 660 нм), и почему?',
      promptHint: 'Показатель преломления стекла n(λ) возрастает при уменьшении длины волны λ (нормальная дисперсия).',
      options: [
        {
          label: 'Фиолетовые лучи преломятся и отклонятся сильнее, потому что n_фиол > n_красн и скорость света в стекле меньше',
          diagnosis:
            'Верно! Для нормальной дисперсии фиолетовый свет (меньшая λ) сильнее взаимодействует с электронами среды, поэтому v = c/n ниже, а угол отклонения δ больше.',
        },
        {
          label: 'Красные лучи отклонятся сильнее, потому что у них больше длина волны',
          diagnosis:
            'Наоборот: более длинноволновые красные лучи испытывают меньшее замедление в стекле (меньший n), поэтому слабее меняют направление.',
        },
        {
          label: 'Все цвета спектра отклонятся на один и тот же угол 60°',
          diagnosis:
            'Одинаковое отклонение было бы лишь при независимости n от частоты — тогда не существовало бы радуги и призменных спектрометров.',
        },
      ],
      firstPrinciplesDerivation:
        'По закону Снеллиуса $n_1 \\sin i = n(\\lambda) \\sin r$. Согласно формуле Коши $n(\\lambda) \\approx A + B/\\lambda^2$, поэтому $n_{\\text{фиол}} > n_{\\text{красн}}$ и $\\delta_{\\text{фиол}} > \\delta_{\\text{красн}}$.',
    },
    mn: {
      title: 'Даалгавар 5 · Шилэн призм дэх гэрлийн дисперс (Оптик)',
      question:
        'Хүнд флинт шилэн (n = 1.68) адил талт призм руу нарийн цагаан цацраг чиглүүлэв. Анхны чиглэлээсээ АЛЬ цацраг ИЛҮҮ ХҮЧТЭЙ хазайх вэ: ягаан (λ = 410 нм) уу эсвэл улаан (λ = 660 нм) уу, яагаад?',
      promptHint: 'Долгионы урт λ багасах тусам шилний хугарлын илтгэгч n(λ) өсдөг (энгийн дисперс).',
      options: [
        {
          label: 'Ягаан цацраг илүү хүчтэй хугарч хазайна, учир нь n_ягаан > n_улаан бөгөөд шилэн доторх гэрлийн хурд бага',
          diagnosis:
            'Зөв! Энгийн дисперсийн үед ягаан гэрэл (богино λ) орчны электронуудтай илүү хүчтэй харилцан үйлчлэх тул v = c/n бага, хазайлтын өнцөг δ их байна.',
        },
        {
          label: 'Улаан цацраг илүү их долгионы урттай тул хүчтэй хазайна',
          diagnosis:
            'Эсрэгээрээ: урт долгионтой улаан гэрэл шилэнд бага саатдаг (n бага) тул чиглэлээ бага өөрчилнө.',
        },
        {
          label: 'Спектрийн бүх өнгө адилхан 60° өнцгөөр хазайна',
          diagnosis:
            'Хэрэв бүх өнгө адил хазайдаг байсан бол солонго болон призмийн спектрометр оршин тогтнохгүй байсан.',
        },
      ],
      firstPrinciplesDerivation:
        'Снеллиусын хуулиар $n_1 \\sin i = n(\\lambda) \\sin r$. Кошийн томьёогоор $n(\\lambda) \\approx A + B/\\lambda^2$ тул $n_{\\text{ягаан}} > n_{\\text{улаан}}$ ба $\\delta_{\\text{ягаан}} > \\delta_{\\text{улаан}}$.',
    },
    en: {
      title: 'Mission 5 · Light Dispersion in a Glass Prism (Optics)',
      question:
        'A narrow beam of white light hits an equilateral flint glass prism (n = 1.68). Which rays bend MORE away from the incident path: violet (λ = 410 nm) or red (λ = 660 nm), and why?',
      promptHint: 'Refractive index n(λ) increases as wavelength λ decreases (normal dispersion).',
      options: [
        {
          label: 'Violet rays refract and bend more because n_violet > n_red and light speed inside glass is lower',
          diagnosis:
            'Right! In normal dispersion, shorter-wavelength violet light interacts more strongly with electrons in glass, lowering v = c/n and increasing deviation δ.',
        },
        {
          label: 'Red rays bend more because they have a longer wavelength',
          diagnosis:
            'Opposite: longer-wavelength red light slows down less in glass (lower n) and deflects less.',
        },
        {
          label: 'All colors bend by the exact same 60° angle',
          diagnosis:
            'Equal bending would occur only if n were independent of wavelength—there would be no rainbows or prism spectrometers!',
        },
      ],
      firstPrinciplesDerivation:
        'Snell’s law $n_1 \\sin i = n(\\lambda) \\sin r$ and Cauchy’s relation $n(\\lambda) \\approx A + B/\\lambda^2$ ensure $n_{\\text{violet}} > n_{\\text{red}}$, so $\\delta_{\\text{violet}} > \\delta_{\\text{red}}$.',
    },
  },
  'mission-ohms-electrolysis': {
    ru: {
      title: 'Миссия 6 · Закон Ома, мощность лампы и электролиз (Электричество)',
      question:
        'В 3D-цепи с нагрузкой R = 6 Ом мы повышаем напряжение источника постоянного тока в 2 раза (с 4 В до 8 В). Во сколько раз вырастет тепловая мощность P, выделяемая на спирали лампы, и какое соотношение объёмов газов H₂ : O₂ выделится в электролизёре?',
      promptHint: 'Мощность равна P = U·I = U²/R, а формула воды — H₂O.',
      options: [
        {
          label: 'Мощность P вырастет в 4 раза (с 2.67 до 10.67 Вт), а газов выделится H₂ : O₂ = 2 : 1',
          diagnosis:
            'Идеально! Ток I = U/R удваивается, и U тоже удваивается → мощность U²/R растёт квадратично (в 4 раза!). А при разложении 2H₂O → 2H₂↑ + O₂↑ объём водорода вдвое больше кислорода.',
        },
        {
          label: 'Мощность P вырастет ровно в 2 раза, а H₂ : O₂ = 1 : 1',
          diagnosis:
            'Не забывай квадратичную зависимость мощности P = U²/R и стехиометрию молекулы воды H₂O (два атома H на один атом O).',
        },
        {
          label: 'Мощность не изменится, потому что сопротивление R = 6 Ом осталось прежним',
          diagnosis:
            'Постоянное R как раз и даёт квадратичный рост мощности при увеличении напряжения: P = U² / R.',
        },
      ],
      numericLabel: 'Вычисли мощность P на нагрузке R = 6 Ом при U = 6 В',
      numericUnit: 'Вт',
      firstPrinciplesDerivation:
        'Ток $I = \\frac{U}{R}$. Мощность $P = U \\cdot I = \\frac{U^2}{R} = \\frac{6^2}{6} = 6.0\\text{ Вт}$. Реакция электролиза: $2\\text{H}_2\\text{O} \\xrightarrow{\\text{ток}} 2\\text{H}_2\\uparrow + \\text{O}_2\\uparrow$.',
    },
    mn: {
      title: 'Даалгавар 6 · Омын хууль, чийдэнгийн чадал ба электролиз (Цахилгаан)',
      question:
        'R = 6 Ом ачаалалтай 3D хэлхээнд тогтмол гүйдлийн эх үүсвэрийн хүчдэлийг 2 дахин (4 В-оос 8 В хүртэл) ихэсгэв. Чийдэнгийн утаснаас ялгарах дулааны чадал P хэд дахин өсөж, электролизёрт H₂ : O₂ хийн эзлэхүүний харьцаа ямар байх вэ?',
      promptHint: 'Чадал нь P = U·I = U²/R, харин усны томьёо H₂O.',
      options: [
        {
          label: 'Чадал P 4 дахин өсөж (2.67-оос 10.67 Вт), хий H₂ : O₂ = 2 : 1 харьцаатай ялгарна',
          diagnosis:
            'Төгс! Гүйдэл I = U/R хоёр дахин, мөн U хоёр дахин өсөх тул P = U²/R квадратаар (4 дахин!) нэмэгдэнэ. 2H₂O → 2H₂↑ + O₂↑ урвалаар устөрөгч хоёр дахин их эзэлхүүнтэй.',
        },
        {
          label: 'Чадал P яг 2 дахин өсөж, H₂ : O₂ = 1 : 1 байна',
          diagnosis:
            'Чадлын квадрат хамаарал P = U²/R болон усны молекул H₂O дахь стехиометрийг (2 H атом ба 1 O атом) бүү мартаарай.',
        },
        {
          label: 'R = 6 Ом эсэргүүцэл хэвээр учраас чадал өөрчлөгдөхгүй',
          diagnosis:
            'Тогтмол R нь хүчдэл өсөхөд чадлыг P = U² / R квадратаар өсгөдөг.',
        },
      ],
      numericLabel: 'R = 6 Ом ачаалал дээрх U = 6 В үеийн чадал P-г тооцоол',
      numericUnit: 'Вт',
      firstPrinciplesDerivation:
        'Гүйдэл $I = \\frac{U}{R}$. Чадал $P = U \\cdot I = \\frac{U^2}{R} = \\frac{6^2}{6} = 6.0\\text{ Вт}$. Электролиз: $2\\text{H}_2\\text{O} \\xrightarrow{\\text{гүйдэл}} 2\\text{H}_2\\uparrow + \\text{O}_2\\uparrow$.',
    },
    en: {
      title: 'Mission 6 · Ohm’s Law, Bulb Power & Electrolysis (Electricity)',
      question:
        'In a 3D circuit with load R = 6 Ω, we double the DC voltage from 4 V to 8 V. By what factor does thermal bulb power P increase, and what gas volume ratio H₂ : O₂ evolves in the electrolysis cell?',
      promptHint: 'Power obeys P = U·I = U²/R, and water’s formula is H₂O.',
      options: [
        {
          label: 'Power P quadruples (from 2.67 to 10.67 W), and gas evolves at H₂ : O₂ = 2 : 1',
          diagnosis:
            'Ideal! Doubling U also doubles I = U/R, so P = U²/R rises 4-fold! And splitting 2H₂O → 2H₂↑ + O₂↑ releases twice as much hydrogen by volume.',
        },
        {
          label: 'Power P exactly doubles, and H₂ : O₂ = 1 : 1',
          diagnosis:
            'Watch out for the quadratic dependence P = U²/R and water stoichiometry H₂O (two H atoms per O atom).',
        },
        {
          label: 'Power stays unchanged because load resistance R = 6 Ω is constant',
          diagnosis:
            'With constant R, raising voltage increases power quadratically as P = U² / R.',
        },
      ],
      numericLabel: 'Compute power P across R = 6 Ω at U = 6 V',
      numericUnit: 'W',
      firstPrinciplesDerivation:
        'Current $I = \\frac{U}{R}$. Power $P = U \\cdot I = \\frac{U^2}{R} = \\frac{6^2}{6} = 6.0\\text{ W}$. Electrolysis: $2\\text{H}_2\\text{O} \\xrightarrow{\\text{current}} 2\\text{H}_2\\uparrow + \\text{O}_2\\uparrow$.',
    },
  },
};

export const SIM_LAB_TITLES_I18N: Record<SimulationLabId, Record<Language, string>> = {
  pendulum: {
    ru: '01. Физика · Фазовый портрет',
    mn: '01. Физик · Фазын хөрөг',
    en: '01. Physics · Phase Portrait',
  },
  surface3d: {
    ru: '02. Математика · 3D Градиент',
    mn: '02. Математик · 3D Градиент',
    en: '02. Math · 3D Gradient',
  },
  bohr: {
    ru: '03. Биохимия · Эффект Бора',
    mn: '03. Биохими · Борын эффект',
    en: '03. Biochemistry · Bohr Effect',
  },
  gradient: {
    ru: '04. ИИ · Градиентный спуск',
    mn: '04. ХО · Градиент бууралт',
    en: '04. AI · Gradient Descent',
  },
  titration: {
    ru: '05. Химия · Титрование и pH',
    mn: '05. Хими · Титр ба pH',
    en: '05. Chemistry · Titration & pH',
  },
  lorentz: {
    ru: '06. Физика · Сила Лоренца',
    mn: '06. Физик · Лоренцын хүч',
    en: '06. Physics · Lorentz Force',
  },
  fourier: {
    ru: '07. Математика · Ряды Фурье',
    mn: '07. Математик · Фурье цуваа',
    en: '07. Math · Fourier Series',
  },
};

export interface LocalizedLabChallenge {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const SIM_LAB_CHALLENGES_I18N: Record<
  SimulationLabId,
  Record<Language, LocalizedLabChallenge>
> = {
  pendulum: {
    ru: {
      question:
        'Гипотеза: что произойдёт с замкнутым овалом на фазовом портрете (θ, ω), если увеличить коэффициент трения γ от 0 до 0.25?',
      options: [
        'Траектория скрутится по спирали к центру (0, 0) — аттрактору покоя',
        'Площадь петли на фазовом портрете увеличится вдвое',
        'Траектория останется замкнутой, но сместится вправо',
      ],
      correctIndex: 0,
      explanation:
        'Диссипация отбирает механическую энергию: дивергенция фазового потока равна -2γ < 0, поэтому фазовая траектория сжимается в спираль к устойчивому фокусу (0, 0).',
    },
    mn: {
      question:
        'Таамаглал: үрэлтийн коэффициент γ-г 0-ээс 0.25 хүртэл ихэсгэвэл фазын хөрөг (θ, ω) дээрх битүү зууван яах вэ?',
      options: [
        'Траектор (0, 0) төв буюу амрах аттрактор руу мушгиран хумигдана',
        'Фазын хөрөг дээрх гогцооны талбай хоёр дахин томорно',
        'Траектор битүү хэвээр үлдэж баруун тийш шилжинэ',
      ],
      correctIndex: 0,
      explanation:
        'Энергийн алдагдал механик энергийг сорно: фазын урсгалын дивергенц -2γ < 0 тул траектор (0, 0) тогтвортой фокус руу мушгиран агшина.',
    },
    en: {
      question:
        'Hypothesis: what happens to the closed oval on the phase portrait (θ, ω) when damping γ increases from 0 to 0.25?',
      options: [
        'The trajectory spirals inward to the resting attractor at (0, 0)',
        'The loop area on the phase portrait doubles',
        'The trajectory stays closed but shifts to the right',
      ],
      correctIndex: 0,
      explanation:
        'Dissipation drains mechanical energy: phase-flow divergence is -2γ < 0, shrinking trajectories into a spiral toward the stable focus at (0, 0).',
    },
  },
  surface3d: {
    ru: {
      question:
        'Гипотеза: в седловой точке поверхности z = x² − y² при (x₀, y₀) = (0, 0) градиент ∇f равен нулю. Почему это не минимум?',
      options: [
        'Вдоль оси x функция растёт (fₓₓ > 0), а вдоль оси y убывает (fᵧᵧ < 0)',
        'Производная в точке (0, 0) не существует',
        'Градиент всегда направлен перпендикулярно оси z',
      ],
      correctIndex: 0,
      explanation:
        'Условие ∇f = 0 является лишь необходимым для экстремума: матрица Гессе имеет собственные значения разных знаков (+2 и -2), образуя седло.',
    },
    mn: {
      question:
        'Таамаглал: z = x² − y² гадаргын эмээл цэг (x₀, y₀) = (0, 0) дээр ∇f градиент тэг байна. Яагаад энэ нь минимум биш вэ?',
      options: [
        'x тэнхлэгийн дагуу функц өсөж (fₓₓ > 0), харин y тэнхлэгийн дагуу буурч байна (fᵧᵧ < 0)',
        '(0, 0) цэг дээр уламжлал оршин байхгүй',
        'Градиент үргэлж z тэнхлэгт перпендикуляр чиглэдэг',
      ],
      correctIndex: 0,
      explanation:
        '∇f = 0 нөхцөл нь зөвхөн шаардлагатай нөхцөл: Гессе матриц нь эсрэг тэмдэгтэй хувийн утгууд (+2 ба -2)-тай тул эмээл цэг үүсгэнэ.',
    },
    en: {
      question:
        'Hypothesis: at the saddle point of z = x² − y² at (0, 0), gradient ∇f is zero. Why is it not a minimum?',
      options: [
        'Along the x-axis the function curves upward (fₓₓ > 0), while along y it curves downward (fᵧᵧ < 0)',
        'The derivative does not exist at (0, 0)',
        'The gradient is always perpendicular to the z-axis',
      ],
      correctIndex: 0,
      explanation:
        '∇f = 0 is only a necessary condition: the Hessian has opposite-sign eigenvalues (+2 and -2), creating a saddle point.',
    },
  },
  bohr: {
    ru: {
      question:
        'Гипотеза: при интенсивном спринте в мышцах pH крови падает до 7.10, а температура и pCO₂ растут. Как это влияет на доставку O₂?',
      options: [
        'P₅₀ увеличивается, кривая сдвигается вправо — гемоглобин легче отдаёт кислород тканям',
        'P₅₀ уменьшается, гемоглобин прочнее удерживает весь кислород в капиллярах',
        'Форма кривой не зависит от pH и температуры',
      ],
      correctIndex: 0,
      explanation:
        'Эффект Бора: ионы H⁺ стабилизируют дезокси-форму гемоглобина (T-состояние), повышая P₅₀ и резко увеличивая полезную отдачу ΔY% в работающих мышцах.',
    },
    mn: {
      question:
        'Таамаглал: эрчимтэй спринт гүйлтийн үед булчин дахь цусны pH 7.10 болж буурч, температур ба pCO₂ өснө. Энэ нь O₂ хүргэлтэд хэрхэн нөлөөлөх вэ?',
      options: [
        'P₅₀ өсөж муруй баруун тийш шилжинэ — гемоглобин эдэд хүчилтөрөгчөө амархан өгнө',
        'P₅₀ буурч гемоглобин бүх хүчилтөрөгчөө хялгасан судсанд барьж үлдэнэ',
        'Муруйн хэлбэр pH ба температураас хамаарахгүй',
      ],
      correctIndex: 0,
      explanation:
        'Борын эффект: H⁺ ионууд гемоглобины дезокси хэлбэрийг (T-төлөв) тогтворжуулж P₅₀-г өсгөн ажиллаж буй булчинд ΔY% өгөлтийг эрс нэмэгдүүлнэ.',
    },
    en: {
      question:
        'Hypothesis: during an intense sprint, blood pH drops to 7.10 while temperature and pCO₂ rise. How does this affect O₂ delivery?',
      options: [
        'P₅₀ rises and the curve shifts right — hemoglobin releases oxygen more readily to tissues',
        'P₅₀ drops and hemoglobin holds onto all oxygen inside capillaries',
        'The dissociation curve is independent of pH and temperature',
      ],
      correctIndex: 0,
      explanation:
        'Bohr effect: H⁺ ions stabilize the deoxy T-state of hemoglobin, raising P₅₀ and sharply boosting unloading ΔY% in active muscle.',
    },
  },
  gradient: {
    ru: {
      question:
        'Гипотеза: что происходит в узкой крутой долине, когда шаг обучения η превышает критический порог устойчивости (η > 2/L)?',
      options: [
        'SGD начинает перепрыгивать стенки оврага с нарастающей осцилляцией и может разойтись',
        'SGD мгновенно переходит к точному глобальному минимуму за 1 шаг',
        'Импульс β всегда уменьшает размер шага до нуля',
      ],
      correctIndex: 0,
      explanation:
        'Поперёк крутых стенок кривизна велика: при η > 2/λ_max градиентный шаг меняет знак с коэффициентом > 1, вызывая геометрическую расходимость.',
    },
    mn: {
      question:
        'Таамаглал: сургалтын алхам η нь тогтвортой байдлын босгоос (η > 2/L) хэтэрвэл нарийн эгц хөндийд юу болох вэ?',
      options: [
        'SGD жалгын хана хооронд үсчин хэлбэлзэл нь өсөж, сарниж эхэлнэ',
        'SGD 1 алхмаар яг глобал минимум руу очно',
        'Импульс β алхмын хэмжээг үргэлж тэг болгодог',
      ],
      correctIndex: 0,
      explanation:
        'Эгц ханаар муруйлт их байна: η > 2/λ_max үед градиент алхам > 1 үржүүлэгчтэй эсрэг зүгт үсэрч геометрийн сарнилт үүсгэнэ.',
    },
    en: {
      question:
        'Hypothesis: in a narrow steep ravine, what happens when learning rate η exceeds the stability threshold (η > 2/L)?',
      options: [
        'SGD bounces back and forth across ravine walls with growing oscillation and can diverge',
        'SGD jumps directly to the exact global minimum in 1 step',
        'Momentum β always shrinks the step size to zero',
      ],
      correctIndex: 0,
      explanation:
        'Curvature across steep walls is high: when η > 2/λ_max, the update factor magnitude exceeds 1, causing geometric divergence.',
    },
  },
  titration: {
    ru: {
      question:
        'Гипотеза: при титровании слабой уксусной кислоты CH₃COOH (pKₐ = 4.76) сильным основанием NaOH какой будет pH в точке эквивалентности?',
      options: [
        'Выше 7.0 (щелочная среда) из-за гидролиза ацетат-иона CH₃COO⁻',
        'Строго равна 7.00, как для соляной кислоты HCl',
        'Ниже 4.0 из-за избытка недиссоциированной кислоты',
      ],
      correctIndex: 0,
      explanation:
        'В точке эквивалентности вся кислота превращена в соль CH₃COONa; анион CH₃COO⁻ связывает H⁺ из воды (гидролиз), поэтому среда щелочная (pH ≈ 8.7) — идеально подходит фенолфталеин.',
    },
    mn: {
      question:
        'Таамаглал: сул цууны хүчил CH₃COOH (pKₐ = 4.76)-ийг хүчтэй шүлт NaOH-аар титрлэхэд эквивалент цэгт pH хэд байх вэ?',
      options: [
        'CH₃COO⁻ ацетат ионы гидролизийн улмаас 7.0-аас дээш (шүлтлэг орчин)',
        'Давсны хүчил HCl-тэй адил яг 7.00',
        'Диссоциацлагдаагүй хүчлийн илүүдлээс болж 4.0-аас доош',
      ],
      correctIndex: 0,
      explanation:
        'Эквивалент цэгт бүх хүчил CH₃COONa давс болно; CH₃COO⁻ анион уснаас H⁺ холбосноор орчин шүлтлэг (pH ≈ 8.7) болдог тул фенолфталеин яг тохирно.',
    },
    en: {
      question:
        'Hypothesis: when titrating weak acetic acid CH₃COOH (pKₐ = 4.76) with strong base NaOH, what is the pH at the equivalence point?',
      options: [
        'Above 7.0 (alkaline) due to hydrolysis of acetate ion CH₃COO⁻',
        'Strictly 7.00, just like strong HCl',
        'Below 4.0 from leftover undissociated acid',
      ],
      correctIndex: 0,
      explanation:
        'At equivalence all acid becomes CH₃COONa; CH₃COO⁻ hydrolyzes water producing OH⁻ (pH ≈ 8.7), making phenolphthalein ideal.',
    },
  },
  lorentz: {
    ru: {
      question:
        'Гипотеза: при чисто магнитном поле (E = 0) протон (1 а.е.м.) и дейтрон (2 а.е.м.) с одинаковыми v₀ и B влетают в камеру. Как соотносятся их радиусы циклотронных орбит?',
      options: [
        'Радиус дейтрона ровно в 2 раза больше, так как r_L = mv / (|q|B)',
        'Радиусы одинаковы, потому что заряды частиц равны',
        'Дейтрон сразу останавливается из-за большей массы',
      ],
      correctIndex: 0,
      explanation:
        'Магнитная сила Лоренца перпендикулярна скорости и не совершает работы (v = const). Из равенства mv²/r = |q|vB следует r_L = mv/(|q|B), что лежит в основе масс-спектрометрии.',
    },
    mn: {
      question:
        'Таамаглал: цэвэр соронзон оронд (E = 0) ижил v₀ ба B-тэй протон (1 а.м.н.) ба дейтрон (2 а.м.н.) орж ирвэл тэдгээрийн циклотрон радиус ямар харьцаатай байх вэ?',
      options: [
        'r_L = mv / (|q|B) тул дейтроны радиус яг 2 дахин том байна',
        'Бөөмсийн цэнэг ижил учраас радиусууд адил',
        'Дейтрон их масстай тул шууд зогсоно',
      ],
      correctIndex: 0,
      explanation:
        'Соронзон Лоренцын хүч хурдад перпендикуляр тул ажил хийхгүй (v = const). mv²/r = |q|vB тэнцэтгэлээс r_L = mv/(|q|B) гарах бөгөөд энэ нь масс-спектрометрийн үндэс юм.',
    },
    en: {
      question:
        'Hypothesis: in a pure magnetic field (E = 0), a proton (1 u) and a deuteron (2 u) enter with identical v₀ and B. How do their cyclotron radii compare?',
      options: [
        'The deuteron radius is exactly 2x larger because r_L = mv / (|q|B)',
        'Their radii are equal since both carry +1e charge',
        'The deuteron stops immediately due to higher mass',
      ],
      correctIndex: 0,
      explanation:
        'Magnetic Lorentz force is perpendicular to velocity and does zero work (v = const). Equating mv²/r = |q|vB gives r_L = mv/(|q|B), the principle of mass spectrometry.',
    },
  },
  fourier: {
    ru: {
      question:
        'Гипотеза: при добавлении всё большего числа гармоник N к прямоугольному меандру у разрыва возникает выброс ~9% (явление Гиббса). Исчезнет ли он при N = 1000?',
      options: [
        'Нет: ширина выброса сожмётся к нулю, а пик амплитуды останется около 8.95% от скачка',
        'Да, выброс полностью пропадёт уже после 20-й гармоники',
        'Пик выброса вырастет до бесконечности пропорционально N',
      ],
      correctIndex: 0,
      explanation:
        'Интеграл Синуса ∫₀^π (sin t)/t dt / π определяет универсальную константу Гиббса-Вилбрахама: равномерной сходимости у разрыва нет, остаётся локальный звон ~8.95%.',
    },
    mn: {
      question:
        'Таамаглал: тэгш өнцөгт меандрт гармоник тоо N-ийг нэмэгдүүлэхэд тасралтын орчим ~9% халилт (Гиббсийн үзэгдэл) гардаг. N = 1000 үед энэ алга болох уу?',
      options: [
        'Үгүй: халилтын өргөн тэг рүү нарийсах ч оргил далайц нь үсрэлтийн ~8.95% хэвээр үлдэнэ',
        'Тийм, 20-р гармоникоос хойш халилт бүрэн алга болно',
        'Халилтын оргил N-тэй пропорционалиар хязгааргүй өснө',
      ],
      correctIndex: 0,
      explanation:
        'Синусын интеграл ∫₀^π (sin t)/t dt / π нь Гиббс–Вилбрахамын универсал тогтмолыг тодорхойлно: тасралтын цэг дээр жигд нийлэлт байхгүй тул ~8.95% хэлбэлзэл үлдэнэ.',
    },
    en: {
      question:
        'Hypothesis: adding more harmonics N to a square wave causes a ~9% overshoot near discontinuities (Gibbs phenomenon). Does it vanish at N = 1000?',
      options: [
        'No: the overshoot width shrinks toward zero, but its peak height remains ~8.95% of the jump',
        'Yes, it disappears completely after 20 harmonics',
        'The overshoot peak grows to infinity proportional to N',
      ],
      correctIndex: 0,
      explanation:
        'The sine integral ∫₀^π (sin t)/t dt / π sets the Gibbs–Wilbraham constant: convergence is non-uniform near jumps, leaving a ~8.95% ringing peak.',
    },
  },
};

export const LAB3D_PART_CATEGORIES_I18N: Record<
  'glassware' | 'reagent' | 'physics' | 'optics' | 'electro' | 'analytical' | 'tool',
  Record<Language, string>
> = {
  glassware: { ru: 'Посуда', mn: 'Шилэн сав', en: 'Glassware' },
  reagent: { ru: 'Реактив', mn: 'Урвалж', en: 'Reagent' },
  physics: { ru: 'Механика', mn: 'Механик', en: 'Mechanics' },
  optics: { ru: 'Оптика', mn: 'Оптик', en: 'Optics' },
  electro: { ru: 'Электричество', mn: 'Цахилгаан', en: 'Electricity' },
  analytical: { ru: 'Аналитика', mn: 'Аналитик', en: 'Analytical' },
  tool: { ru: 'Инструмент', mn: 'Багаж хэрэгсэл', en: 'Tool' },
};

