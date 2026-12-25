import React, { useMemo, useRef, useState } from 'react';
import {
  MapPin,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  ArrowRight,
  Compass,
  Layers,
  BrainCircuit,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

export type WorldMapLayerId = 'regions' | 'science' | 'tectonics' | 'climate';

export interface WorldMapPlace {
  id: string;
  layer: WorldMapLayerId | 'all';
  lon: number;
  lat: number;
  color: string;
  category: string;
  nameRu: string;
  nameMn: string;
  nameEn: string;
  subRu: string;
  subMn: string;
  subEn: string;
  metricRu: string;
  metricMn: string;
  metricEn: string;
  factRu: string;
  factMn: string;
  factEn: string;
}

// Convert [lon (-180..180), lat (90..-90)] -> SVG viewBox [0..1000, 0..500]
const lonLatToXY = (lon: number, lat: number): [number, number] => [
  Number((((lon + 180) / 360) * 1000).toFixed(1)),
  Number((((90 - lat) / 180) * 500).toFixed(1)),
];

const polyToPath = (pts: Array<[number, number]>): string =>
  pts
    .map(([lon, lat], idx) => {
      const [x, y] = lonLatToXY(lon, lat);
      return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
    })
    .join(' ') + ' Z';

const polylineToPath = (pts: Array<[number, number]>): string =>
  pts
    .map(([lon, lat], idx) => {
      const [x, y] = lonLatToXY(lon, lat);
      return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
    })
    .join(' ');

interface LandmassDef {
  id: string;
  regionId: string;
  fillLight: string;
  fillDark: string;
  pts: Array<[number, number]>;
}

const LANDMASSES: LandmassDef[] = [
  // North America
  {
    id: 'na-main',
    regionId: 'north-america',
    fillLight: '#E2E8F0',
    fillDark: '#263449',
    pts: [
      [-168, 66], [-160, 71], [-141, 70], [-126, 70], [-110, 69], [-96, 71],
      [-82, 70], [-74, 62], [-64, 60], [-55, 52], [-60, 46], [-67, 45],
      [-70, 42], [-75, 36], [-81, 30], [-80, 25], [-83, 29], [-89, 30],
      [-97, 26], [-96, 19], [-90, 21], [-88, 17], [-83, 10], [-78, 8],
      [-80, 8], [-86, 11], [-94, 15], [-105, 19], [-110, 24], [-114, 31],
      [-117, 32], [-122, 38], [-124, 48], [-131, 55], [-140, 60], [-152, 60],
      [-162, 55], [-166, 60],
    ],
  },
  // Baffin & Arctic Canada Islands
  {
    id: 'na-baffin',
    regionId: 'north-america',
    fillLight: '#E2E8F0',
    fillDark: '#263449',
    pts: [
      [-85, 74], [-72, 73], [-62, 66], [-68, 63], [-78, 65], [-84, 70],
    ],
  },
  // Cuba / Caribbean
  {
    id: 'na-cuba',
    regionId: 'north-america',
    fillLight: '#E2E8F0',
    fillDark: '#263449',
    pts: [
      [-85, 22], [-79, 23], [-74, 20], [-79, 20],
    ],
  },
  // Greenland
  {
    id: 'greenland',
    regionId: 'north-america',
    fillLight: '#F1F5F9',
    fillDark: '#334155',
    pts: [
      [-54, 60], [-44, 60], [-32, 68], [-19, 77], [-28, 82], [-50, 83],
      [-68, 77], [-58, 72], [-52, 66],
    ],
  },
  // South America
  {
    id: 'sa-main',
    regionId: 'south-america',
    fillLight: '#DCFCE7',
    fillDark: '#1E3A3A',
    pts: [
      [-78, 9], [-72, 12], [-62, 10], [-51, 2], [-44, -2], [-35, -6],
      [-38, -14], [-41, -22], [-48, -26], [-53, -34], [-58, -38], [-64, -42],
      [-67, -50], [-68, -55], [-73, -54], [-75, -45], [-72, -33], [-71, -18],
      [-78, -11], [-81, -4], [-79, 2],
    ],
  },
  // United Kingdom & Ireland
  {
    id: 'eu-uk',
    regionId: 'europe',
    fillLight: '#E2E8F0',
    fillDark: '#2A3950',
    pts: [
      [-6, 50], [1, 51], [1, 53], [-2, 58], [-6, 58], [-5, 54],
    ],
  },
  // Iceland
  {
    id: 'eu-iceland',
    regionId: 'europe',
    fillLight: '#F1F5F9',
    fillDark: '#334155',
    pts: [
      [-24, 65], [-19, 66], [-14, 65], [-18, 63],
    ],
  },
  // Continental Europe + Eurasia (detailed coastline)
  {
    id: 'eurasia',
    regionId: 'eurasia',
    fillLight: '#EAEFF5',
    fillDark: '#273549',
    pts: [
      [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [10, 57],
      [6, 59], [6, 62], [15, 68], [25, 71], [32, 69], [42, 67], [46, 66],
      [58, 69], [68, 72], [82, 74], [104, 77], [126, 73], [148, 71], [176, 66],
      [170, 61], [162, 59], [157, 51], [162, 56], [144, 59], [137, 54],
      [141, 46], [132, 42], [128, 35], [126, 38], [122, 40], [119, 35],
      [121, 31], [118, 24], [110, 20], [108, 12], [103, 1], [100, 7],
      [97, 16], [91, 22], [85, 19], [80, 9], [77, 8], [72, 20],
      [67, 24], [58, 25], [56, 26], [50, 29], [56, 24], [59, 22],
      [53, 16], [44, 13], [35, 28], [32, 31], [36, 36], [27, 37],
      [26, 40], [23, 37], [19, 40], [14, 45], [18, 40], [15, 38],
      [11, 43], [7, 44], [3, 42], [0, 38], [-5, 36],
    ],
  },
  // Japan Archipelago
  {
    id: 'asia-japan',
    regionId: 'east-asia',
    fillLight: '#E2E8F0',
    fillDark: '#2A3950',
    pts: [
      [130, 31], [135, 34], [140, 36], [142, 41], [145, 44], [141, 45],
      [139, 40], [136, 36], [131, 33],
    ],
  },
  // Sri Lanka
  {
    id: 'asia-srilanka',
    regionId: 'eurasia',
    fillLight: '#E2E8F0',
    fillDark: '#2A3950',
    pts: [[80, 9], [82, 8], [81, 6], [79, 7]],
  },
  // Sumatra & Java
  {
    id: 'sea-sumatra',
    regionId: 'oceania',
    fillLight: '#DCFCE7',
    fillDark: '#1E3A3A',
    pts: [[95, 5], [100, 1], [106, -6], [114, -8], [105, -7], [98, 2]],
  },
  // Borneo
  {
    id: 'sea-borneo',
    regionId: 'oceania',
    fillLight: '#DCFCE7',
    fillDark: '#1E3A3A',
    pts: [[109, 1], [115, 6], [118, 4], [117, -3], [111, -3]],
  },
  // Philippines
  {
    id: 'sea-philippines',
    regionId: 'east-asia',
    fillLight: '#E2E8F0',
    fillDark: '#2A3950',
    pts: [[120, 18], [123, 14], [126, 7], [122, 6], [120, 13]],
  },
  // New Guinea
  {
    id: 'oce-ng',
    regionId: 'oceania',
    fillLight: '#DCFCE7',
    fillDark: '#1E3A3A',
    pts: [[132, -2], [141, -3], [150, -9], [145, -9], [137, -6]],
  },
  // Africa
  {
    id: 'africa-main',
    regionId: 'africa',
    fillLight: '#FEF3C7',
    fillDark: '#3A3222',
    pts: [
      [-6, 36], [10, 37], [12, 33], [22, 32], [32, 31], [35, 25],
      [43, 12], [51, 11], [47, 4], [41, -2], [40, -11], [35, -20],
      [33, -26], [26, -33], [18, -34], [15, -26], [12, -16], [12, -6],
      [9, 4], [2, 6], [-8, 5], [-15, 11], [-17, 16], [-16, 22], [-11, 29],
    ],
  },
  // Madagascar
  {
    id: 'africa-madagascar',
    regionId: 'africa',
    fillLight: '#FEF3C7',
    fillDark: '#3A3222',
    pts: [[49, -12], [50, -18], [47, -25], [44, -24], [44, -17]],
  },
  // Australia
  {
    id: 'oce-australia',
    regionId: 'oceania',
    fillLight: '#FFEDD5',
    fillDark: '#3D2E24',
    pts: [
      [114, -22], [122, -16], [130, -12], [136, -12], [136, -15],
      [141, -16], [142, -11], [146, -18], [153, -26], [151, -34],
      [146, -38], [139, -36], [133, -33], [124, -33], [116, -34], [113, -27],
    ],
  },
  // Tasmania
  {
    id: 'oce-tasmania',
    regionId: 'oceania',
    fillLight: '#FFEDD5',
    fillDark: '#3D2E24',
    pts: [[144, -41], [148, -41], [147, -43], [145, -43]],
  },
  // New Zealand
  {
    id: 'oce-nz',
    regionId: 'oceania',
    fillLight: '#DCFCE7',
    fillDark: '#1E3A3A',
    pts: [[173, -35], [178, -38], [172, -43], [167, -46], [170, -41]],
  },
  // Antarctica Shelf
  {
    id: 'antarctica',
    regionId: 'antarctica',
    fillLight: '#F8FAFC',
    fillDark: '#2D3A4F',
    pts: [
      [-180, -76], [-130, -74], [-90, -72], [-60, -64], [-55, -73],
      [-20, -71], [20, -70], [70, -68], [110, -66], [150, -69],
      [170, -73], [180, -76], [180, -90], [-180, -90],
    ],
  },
];

// Tectonic plate boundaries (simplified real-world seams)
const TECTONIC_LINES: Array<{ id: string; pts: Array<[number, number]> }> = [
  // Mid-Atlantic Ridge
  {
    id: 'mid-atlantic',
    pts: [[-28, 70], [-20, 64], [-31, 50], [-40, 32], [-45, 14], [-22, 0], [-14, -18], [-12, -38], [-5, -55]],
  },
  // Pacific Ring of Fire (West -> North -> East)
  {
    id: 'pacific-west',
    pts: [[172, -45], [178, -22], [152, -6], [128, 4], [122, 18], [136, 32], [144, 42], [161, 53], [-172, 52], [-152, 58]],
  },
  {
    id: 'pacific-east',
    pts: [[-152, 58], [-132, 52], [-125, 42], [-115, 28], [-104, 18], [-86, 10], [-78, 0], [-72, -18], [-74, -42], [-70, -56]],
  },
  // Alpine-Himalayan Collision Belt
  {
    id: 'himalayan-belt',
    pts: [[-10, 36], [14, 38], [28, 37], [46, 36], [62, 34], [75, 34], [88, 28], [98, 22], [96, 6], [106, -7], [122, -8]],
  },
  // East African Rift
  {
    id: 'african-rift',
    pts: [[34, 28], [42, 12], [38, 4], [34, -8], [35, -20]],
  },
];

// Ocean currents & climate circulation vectors
const CLIMATE_CURRENTS: Array<{ id: string; warm: boolean; pts: Array<[number, number]> }> = [
  { id: 'gulf-stream', warm: true, pts: [[-80, 26], [-72, 35], [-50, 42], [-22, 52], [-4, 58]] },
  { id: 'kuroshio', warm: true, pts: [[124, 20], [132, 30], [144, 37], [168, 41]] },
  { id: 'humboldt', warm: false, pts: [[-75, -45], [-74, -26], [-81, -8], [-92, -2]] },
  { id: 'benguela', warm: false, pts: [[16, -34], [12, -20], [8, -6]] },
  { id: 'agulhas', warm: true, pts: [[44, -14], [34, -28], [22, -36]] },
  { id: 'acc', warm: false, pts: [[-160, -58], [-80, -60], [0, -56], [90, -57], [165, -58]] },
];

const WORLD_PLACES: WorldMapPlace[] = [
  {
    id: 'mongolia',
    layer: 'regions',
    lon: 106.9,
    lat: 47.9,
    color: '#2563EB',
    category: 'География',
    nameRu: 'Монголия · Улан-Батор и Гоби',
    nameMn: 'Монгол Улс · Улаанбаатар ба Говь',
    nameEn: 'Mongolia · Ulaanbaatar & Gobi',
    subRu: 'Центральная Азия · Высокогорное плато',
    subMn: 'Төв Ази · Өндөрлөг тэгш өндөрлөг',
    subEn: 'Central Asia · High Continental Plateau',
    metricRu: '1 564 116 км² · ср. высота 1 580 м',
    metricMn: '1 564 116 км² · дундаж өндөр 1 580 м',
    metricEn: '1,564,116 km² · mean elev. 1,580 m',
    factRu: 'Пустыня Гоби — крупнейшее в мире местонахождение окаменелостей динозавров мелового периода; резко континентальный климат.',
    factMn: 'Говийн цөл нь дэлхийн цэрдийн галавын үлэг гүрвэлийн олдворын хамгийн том бүс бөгөөд эрс тэс эх газрын уур амьсгалтай.',
    factEn: 'The Gobi Basin preserves world-famous Cretaceous dinosaur fossils alongside sharp continental climate gradients.',
  },
  {
    id: 'eurasia',
    layer: 'regions',
    lon: 66.0,
    lat: 55.0,
    color: '#0EA5E9',
    category: 'География',
    nameRu: 'Евразия · Континентальный массив',
    nameMn: 'Еврази · Эх газрын томоохон цул',
    nameEn: 'Eurasia · Continental Supercontinent',
    subRu: 'Крупнейший материк Земли · Урал, Сибирь, Гималаи',
    subMn: 'Дэлхийн хамгийн том тив · Урал, Сибирь, Гималай',
    subEn: 'Earth’s Largest Landmass · Urals to Himalayas',
    metricRu: '54,7 млн км² · пик 8 848 м (Эверест)',
    metricMn: '54.7 сая км² · оргил 8 848 м (Эверест)',
    metricEn: '54.7M km² · peak 8,848 m (Everest)',
    factRu: 'Охватывает все климатические пояса Северного полушария и содержит глубочайшее пресноводное озеро планеты — Байкал (1 642 м).',
    factMn: 'Хойд хагасын бүх уур амьсгалын бүсийг хамарч, дэлхийн хамгийн гүн цэнгэг уст Байгал нуурыг (1 642 м) агуулдаг.',
    factEn: 'Spans every Northern Hemisphere climate zone and holds Lake Baikal (1,642 m), the deepest freshwater lake on Earth.',
  },
  {
    id: 'europe',
    layer: 'regions',
    lon: 11.5,
    lat: 48.2,
    color: '#6366F1',
    category: 'История',
    nameRu: 'Европа · Альпы и Атлантика',
    nameMn: 'Европ · Альп ба Атлант',
    nameEn: 'Europe · Alps & Atlantic Shelf',
    subRu: 'Очаг научной революции XVII–XX вв.',
    subMn: 'XVII–XX зууны шинжлэх ухааны хувьсгалын төв',
    subEn: 'Cradle of Modern Scientific Revolution',
    metricRu: '10,18 млн км² · Гольфстрим',
    metricMn: '10.18 сая км² · Гольфстримын дулаан урсгал',
    metricEn: '10.18M km² · Warmed by Gulf Stream',
    factRu: 'Тёплое течение Гольфстрим смягчает климат Западной и Северной Европы на 8–10 °C по сравнению с теми же широтами Америки.',
    factMn: 'Гольфстримын дулаан урсгал нь Баруун ба Хойд Европын уур амьсгалыг ижил өргөргийн Америкаас 8–10 °C дулаан болгодог.',
    factEn: 'The Gulf Stream heat conveyor warms Western Europe by ~8–10 °C relative to comparable North American latitudes.',
  },
  {
    id: 'north-america',
    layer: 'regions',
    lon: -99.0,
    lat: 41.0,
    color: '#0284C7',
    category: 'География',
    nameRu: 'Северная Америка · Кордильеры и Равнины',
    nameMn: 'Хойд Америк · Кордильера ба Их тал',
    nameEn: 'North America · Cordillera & Great Plains',
    subRu: 'Система Великих озёр и разлом Сан-Андреас',
    subMn: 'Их нууруудын систем ба Сан-Андреасын хагарал',
    subEn: 'Great Lakes Basin & San Andreas Fault',
    metricRu: '24,7 млн км² · пик 6 190 м (Денали)',
    metricMn: '24.7 сая км² · оргил 6 190 м (Денали)',
    metricEn: '24.7M km² · peak 6,190 m (Denali)',
    factRu: 'Великие озёра содержат около 21 % всей жидкой поверхностной пресной воды Земли, сформированной ледником 12 тыс. лет назад.',
    factMn: 'Их нуурууд нь 12 мянган жилийн өмнөх мөстлөгөөр үүссэн бөгөөд Дэлхийн гадаргын цэнгэг усны ~21%-ийг эзэлдэг.',
    factEn: 'The Great Lakes hold ~21% of Earth’s liquid surface freshwater, carved by retreating Pleistocene ice sheets.',
  },
  {
    id: 'south-america',
    layer: 'regions',
    lon: -61.0,
    lat: -14.0,
    color: '#10B981',
    category: 'Биология',
    nameRu: 'Южная Америка · Амазония и Анды',
    nameMn: 'Өмнөд Америк · Амазон ба Анд',
    nameEn: 'South America · Amazon Basin & Andes',
    subRu: 'Самая протяжённая горная цепь и река мира',
    subMn: 'Дэлхийн хамгийн урт нуруу ба хамгийн их устай мөрөн',
    subEn: 'Longest Continental Cordillera & River Discharge',
    metricRu: '17,8 млн км² · Анды > 7 000 км',
    metricMn: '17.8 сая км² · Анд > 7 000 км',
    metricEn: '17.8M km² · Andes > 7,000 km',
    factRu: 'Бассейн Амазонки даёт ~20 % всего мирового речного стока в океан, а Анды образованы субдукцией плиты Наска под Южно-Американскую.',
    factMn: 'Амазон мөрөн дэлхийн далай руу цутгах гол мөрний усны ~20%-ийг бүрдүүлдэг бол Анд нуруу нь Наска хавтангийн шургалтаар үүссэн.',
    factEn: 'The Amazon discharges ~20% of global river flow while the Andes rise above the Nazca plate subduction zone.',
  },
  {
    id: 'africa',
    layer: 'regions',
    lon: 21.0,
    lat: 5.0,
    color: '#D97706',
    category: 'Биология',
    nameRu: 'Африка · Сахара и Восточно-Африканский рифт',
    nameMn: 'Африк · Сахар ба Зүүн Африкийн хагарал',
    nameEn: 'Africa · Sahara & East African Rift',
    subRu: 'Колыбель человечества · Экватор и Нил',
    subMn: 'Хүн төрөлхтний өлгий · Экватор ба Нил мөрөн',
    subEn: 'Cradle of Humankind · Equator & Nile',
    metricRu: '30,3 млн км² · Нил 6 650 км',
    metricMn: '30.3 сая км² · Нил 6 650 км',
    metricEn: '30.3M km² · Nile 6,650 km',
    factRu: 'Восточно-Африканский разлом медленно (на 6–7 мм/год) раскалывает континент, формируя цепочку озёр Танганьика и Малави.',
    factMn: 'Зүүн Африкийн тектоник хагарал жилд 6–7 мм хурдтайгаар тивийг аажмаар салгаж, Танганьика, Малави нууруудыг үүсгэсэн.',
    factEn: 'The East African Rift slowly pulls Africa apart at ~6–7 mm/year, forming deep rift lakes like Tanganyika and Malawi.',
  },
  {
    id: 'oceania',
    layer: 'regions',
    lon: 134.0,
    lat: -25.0,
    color: '#F59E0B',
    category: 'География',
    nameRu: 'Австралия и Океания · Большой Барьерный риф',
    nameMn: 'Австрали ба Далайн орнууд · Их шүрэн далан',
    nameEn: 'Australia & Oceania · Great Barrier Reef',
    subRu: 'Древнейший кратон и эндемичная фауна',
    subMn: 'Эртний кратон ба эндемик амьтны аймаг',
    subEn: 'Ancient Craton & Endemic Biosphere',
    metricRu: '7,69 млн км² · Риф 2 300 км',
    metricMn: '7.69 сая км² · Шүрэн далан 2 300 км',
    metricEn: '7.69M km² · Reef 2,300 km',
    factRu: 'Изоляция Австралии от Пангеи на протяжении ~50 млн лет привела к эволюционному расцвету сумчатых и однопроходных млекопитающих.',
    factMn: 'Австрали ~50 сая жилийн турш тусгаарлагдсан нь уутат болон өндөглөгч хөхтөн амьтад өвөрмөц хөгжих нөхцөл болжээ.',
    factEn: 'Over 50 million years of tectonic isolation allowed marsupials and monotremes to diversify uniquely.',
  },
  {
    id: 'cern',
    layer: 'science',
    lon: 6.05,
    lat: 46.23,
    color: '#3B82F6',
    category: 'Физика',
    nameRu: 'CERN · Большой адронный коллайдер',
    nameMn: 'CERN · Том адрон хурдасгуур',
    nameEn: 'CERN · Large Hadron Collider',
    subRu: 'Женева, Швейцария / Франция · Кольцо 27 км',
    subMn: 'Женев, Швейцарь / Франц · 27 км цагираг',
    subEn: 'Geneva, Switzerland/France · 27 km Ring',
    metricRu: '13.6 ТэВ · открытие бозона Хиггса (2012)',
    metricMn: '13.6 ТэВ · Хиггсийн бозоны нээлт (2012)',
    metricEn: '13.6 TeV · Higgs Boson Discovery (2012)',
    factRu: 'На глубине 100 метров сверхпроводящие магниты разгоняют протоны до 99.9999991 % скорости света и в 1989 г. здесь родилась WWW.',
    factMn: '100 м гүнд хэт дамжуулагч соронзууд протоныг гэрлийн хурдны 99.9999991%-д хүргэн мөргөлдүүлдэг ба 1989 онд энд WWW төржээ.',
    factEn: 'Superconducting magnets 100 m underground steer protons at 99.9999991% light speed—and the World Wide Web was invented here in 1989.',
  },
  {
    id: 'baikonur',
    layer: 'science',
    lon: 63.3,
    lat: 45.96,
    color: '#8B5CF6',
    category: 'Астрономия',
    nameRu: 'Байконур · Первый космодром Земли',
    nameMn: 'Байконур · Дэлхийн анхны сансрын буудал',
    nameEn: 'Baikonur · First Orbital Spaceport',
    subRu: '45.9° с. ш. · Спутник-1 (1957) и Восток-1 (1961)',
    subMn: '45.9° х.ө. · Спутник-1 (1957) ба Восток-1 (1961)',
    subEn: '45.9° N · Sputnik 1 (1957) & Vostok 1 (1961)',
    metricRu: 'Первая космическая скорость 7.91 км/с',
    metricMn: 'Анхдугаар сансрын хурд 7.91 км/с',
    metricEn: 'Orbital velocity 7.91 km/s',
    factRu: 'Отсюда стартовал первый искусственный спутник и полёт Юрия Гагарина; восточный пуск использует вращение Земли (~320 м/с).',
    factMn: 'Эндээс анхны хиймэл дагуул ба Юрий Гагарин ниссэн; зүүн тийш хөөргөхөд Дэлхийн эргэлтийн хурдыг (~320 м/с) ашигладаг.',
    factEn: 'Site of humanity’s first satellite and human spaceflight; eastward launches gain ~320 m/s from Earth’s rotation.',
  },
  {
    id: 'mauna-kea',
    layer: 'science',
    lon: -155.47,
    lat: 19.82,
    color: '#06B6D4',
    category: 'Астрономия',
    nameRu: 'Обсерватория Мауна-Кеа · Гавайи',
    nameMn: 'Мауна-Кеа Одон орон судлалын төв · Хавай',
    nameEn: 'Mauna Kea Observatories · Hawaii',
    subRu: 'Высота 4 207 м над океаном · 40 % атмосферы выше',
    subMn: 'Далайн түвшнээс 4 207 м · агаарын 40% нь доор',
    subEn: '4,207 m Summit · Above 40% of Atmosphere',
    metricRu: 'Телескопы Keck I/II (10 м) · Subaru · ALMA',
    metricMn: 'Keck I/II (10 м) · Subaru телескопууд',
    metricEn: 'Twin 10 m Keck Telescopes · Subaru',
    factRu: 'Вершина щитового вулкана поднимается выше инверсионного слоя облаков, давая кристальную видимость в инфракрасном диапазоне.',
    factMn: 'Галт уулын оргил нь үүлний давхаргаас дээш гардаг тул хэт улаан туяаны мужид ажиглалт хийхэд дэлхийн шилдэг цэгүүдийн нэг.',
    factEn: 'Rises above the atmospheric inversion cloud deck, providing exceptional infrared and optical astronomical seeing.',
  },
  {
    id: 'cambridge',
    layer: 'science',
    lon: 0.12,
    lat: 52.2,
    color: '#EC4899',
    category: 'Биология',
    nameRu: 'Кембридж · Кавендиш и ДНК',
    nameMn: 'Кембриж · Кавендишийн лаборатори ба ДНХ',
    nameEn: 'Cambridge · Cavendish & DNA',
    subRu: 'Электрон (1897), нейтрон (1932), структура ДНК (1953)',
    subMn: 'Электрон (1897), нейтрон (1932), ДНХ-ийн бүтэц (1953)',
    subEn: 'Electron (1897), Neutron (1932), DNA (1953)',
    metricRu: '30+ Нобелевских лауреатов в одной лаборатории',
    metricMn: 'Нэг лабораториос 30+ Нобелийн шагналтан',
    metricEn: '30+ Nobel Laureates from Cavendish',
    factRu: 'Здесь Ньютон написал «Начала», Томсон открыл электрон, Резерфорд расщепил ядро, а Уотсон, Крик и Франклин расшифровали спираль ДНК.',
    factMn: 'Энд Ньютон «Эхлэл»-ээ бичиж, Томсон электроныг, Резерфорд цөмийг нээж, Уотсон, Крик, Франклин нар ДНХ-ийн мушгиаг тайлжээ.',
    factEn: 'Where Newton wrote Principia, Thomson discovered the electron, and DNA’s double helix was solved.',
  },
  {
    id: 'ring-of-fire',
    layer: 'tectonics',
    lon: 141.0,
    lat: 36.2,
    color: '#EF4444',
    category: 'География',
    nameRu: 'Тихоокеанское огненное кольцо · Японский жёлоб',
    nameMn: 'Номхон далайн галт цагираг · Японы хонхор',
    nameEn: 'Pacific Ring of Fire · Japan Trench',
    subRu: 'Зона субдукции Тихоокеанской плиты · 75 % вулканов Земли',
    subMn: 'Номхон далайн хавтангийн шургалт · дэлхийн галт уулын 75%',
    subEn: 'Subduction Arc · 75% of Earth’s Volcanoes',
    metricRu: 'Скорость схождения ~8–9 см/год · глубина > 8 000 м',
    metricMn: 'Хавтангийн нийлэх хурд ~8–9 см/жил · > 8 000 м гүн',
    metricEn: 'Convergence ~8–9 cm/yr · Trench > 8,000 m',
    factRu: 'Вдоль подковы длиной ~40 000 км сосредоточено ~90 % всех землетрясений планеты из-за погружения плотной океанической коры в мантию.',
    factMn: '~40 000 км урт тах хэлбэрийн бүсэд нягт далайн царцдас манти руу шургаж ордгоос дэлхийн газар хөдлөлтийн ~90% нь тохиолддог.',
    factEn: 'Subduction of dense oceanic crust along this 40,000 km horseshoe produces ~90% of global earthquakes.',
  },
  {
    id: 'himalayas-tectonics',
    layer: 'tectonics',
    lon: 86.9,
    lat: 28.0,
    color: '#F97316',
    category: 'География',
    nameRu: 'Гималайский ороген · Столкновение Индии и Евразии',
    nameMn: 'Гималайн уул тогтолт · Энэтхэг ба Евразийн мөргөлдөөн',
    nameEn: 'Himalayan Orogeny · Continental Collision',
    subRu: 'Континент–континент · Подъём Эвереста ~4 мм/год',
    subMn: 'Эх газар–эх газрын мөргөлдөөн · Эверест ~4 мм/жил өснө',
    subEn: 'Continent–Continent Collision · +4 mm/yr Uplift',
    metricRu: 'Две континентальные коры · толщина > 70 км',
    metricMn: 'Хоёр эх газрын царцдас · > 70 км зузаан',
    metricEn: 'Double continental crust · > 70 km thick',
    factRu: '50 млн лет назад Индийская плита столкнулась с Евразийской; одинаково лёгкая континентальная кора смялась вверх до 8 848 м.',
    factMn: '50 сая жилийн өмнө Энэтхэгийн хавтан Евразитай мөргөлдөн хунигдаж 8 848 м өндөр Гималайн нуруу боссон.',
    factEn: 'Buoyant continental crust collided ~50 Ma ago, crumpling upward rather than subducting to build the highest peaks on Earth.',
  },
  {
    id: 'gulf-stream-pin',
    layer: 'climate',
    lon: -48.0,
    lat: 41.0,
    color: '#F97316',
    category: 'Физика',
    nameRu: 'Гольфстрим и Северо-Атлантическая циркуляция',
    nameMn: 'Гольфстрим ба Хойд Атлантын эргэлт',
    nameEn: 'Gulf Stream · Atlantic Heat Conveyor',
    subRu: 'Мощность теплопереноса ~1.4 ПВт (10¹⁵ Вт)',
    subMn: 'Дулаан зөөврийн чадал ~1.4 ПВт (10¹⁵ Вт)',
    subEn: 'Heat Transport ~1.4 Petawatts (10¹⁵ W)',
    metricRu: 'Расход воды ~30–150 Св (млн м³/с)',
    metricMn: 'Усны зарцуулалт ~30–150 Св (сая м³/с)',
    metricEn: 'Flow ~30–150 Sverdrups (10⁶ m³/s)',
    factRu: 'Тёплая солёная вода несёт энергию из тропиков в Северную Атлантику, где остывает, опускается на глубину и запускает глобальный океанский конвейер.',
    factMn: 'Дулаан давстай ус тропикоос Хойд Атлант руу энерги зөөж, тэндээ хөрч ёроол руу живснээр дэлхийн далайн эргэлтийг хөдөлгөдөг.',
    factEn: 'Transports warm tropical waters poleward; cooling and sinking in the North Atlantic drives the global thermohaline conveyor.',
  },
  {
    id: 'icecube',
    layer: 'climate',
    lon: 0.0,
    lat: -82.0,
    color: '#38BDF8',
    category: 'Физика',
    nameRu: 'Антарктида · Ледяной щит и нейтринный детектор IceCube',
    nameMn: 'Антарктид · Мөсөн бүрхүүл ба IceCube нейтрино детектор',
    nameEn: 'Antarctica · Ice Sheet & IceCube Observatory',
    subRu: 'Южный полюс · Архив климата за 800 000 лет во льду',
    subMn: 'Өмнөд туйл · 800 000 жилийн уур амьсгалын мөсөн архив',
    subEn: 'South Pole · 800,000-Yr Ice Core Climate Record',
    metricRu: '90 % льдов планеты · альбедо ~0.85',
    metricMn: 'Дэлхийн мөсний 90% · альбедо ~0.85',
    metricEn: '90% of Earth’s ice · albedo ~0.85',
    factRu: 'Станция «Восток» зафиксировала −89.2 °C, а на глубине 2.5 км прозрачного льда работают 5 160 оптических сенсоров астрофизического телескопа IceCube.',
    factMn: '«Восток» станц −89.2 °C хүйтнийг бүртгэсэн бөгөөд 2.5 км гүний цэвэр мөсөнд IceCube нейтрино дурангийн 5 160 мэдрэгч ажилладаг.',
    factEn: 'Ice cores trap ancient atmosphere bubbles over 800 kyr, while 5,160 sensors at 2.5 km depth detect cosmic neutrinos.',
  },
];

interface WorldMapExplorerProps {
  onSelectCategory?: (category: string) => void;
  onExploreKnowledge?: () => void;
  onOpenAiTeacher?: (presetQuery?: string) => void;
  className?: string;
}

export const WorldMapExplorer: React.FC<WorldMapExplorerProps> = ({
  onSelectCategory,
  onExploreKnowledge,
  onOpenAiTeacher,
  className = '',
}) => {
  const { tr } = useLanguage();
  const svgContainerRef = useRef<HTMLDivElement>(null);

  const [activeLayer, setActiveLayer] = useState<WorldMapLayerId>('regions');
  const [selectedPlace, setSelectedPlace] = useState<WorldMapPlace>(WORLD_PLACES[0]);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lon: number } | null>(null);

  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number }>({
    x: 0,
    y: 0,
    panX: 0,
    panY: 0,
  });

  const visiblePlaces = useMemo(() => {
    const filtered = WORLD_PLACES.filter((p) => p.layer === activeLayer);
    return filtered.length > 0 ? filtered : WORLD_PLACES;
  }, [activeLayer]);

  const handleSelectLayer = (layer: WorldMapLayerId) => {
    setActiveLayer(layer);
    const first = WORLD_PLACES.find((p) => p.layer === layer);
    if (first) setSelectedPlace(first);
  };

  const clampPan = (px: number, py: number, z: number) => {
    const maxPx = ((z - 1) * 420) / Math.max(1, z);
    const maxPy = ((z - 1) * 210) / Math.max(1, z);
    return {
      x: Math.max(-maxPx, Math.min(maxPx, px)),
      y: Math.max(-maxPy, Math.min(maxPy, py)),
    };
  };

  const handleZoomDelta = (delta: number) => {
    setZoom((prev) => {
      const next = Number(Math.max(1, Math.min(3.2, prev + delta)).toFixed(2));
      setPan((p) => clampPan(p.x, p.y, next));
      return next;
    });
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const focusPlaceOnMap = (place: WorldMapPlace) => {
    setSelectedPlace(place);
    if (zoom > 1.05) {
      const [svgX, svgY] = lonLatToXY(place.lon, place.lat);
      const targetPanX = 500 - svgX;
      const targetPanY = 250 - svgY;
      setPan(clampPan(targetPanX * 0.5, targetPanY * 0.5, zoom));
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    isDraggingRef.current = true;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const rect = svgContainerRef.current?.getBoundingClientRect();
    if (rect && rect.width > 0 && rect.height > 0) {
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      // Convert viewport normalized position back to SVG world coords taking zoom & pan into account
      const svgX = (nx - 0.5) * (1000 / zoom) + 500 - pan.x;
      const svgY = (ny - 0.5) * (500 / zoom) + 250 - pan.y;
      const lon = Math.max(-180, Math.min(180, (svgX / 1000) * 360 - 180));
      const lat = Math.max(-90, Math.min(90, 90 - (svgY / 500) * 180));
      setCursorCoords({ lat, lon });
    }

    if (!isDraggingRef.current || zoom <= 1) return;
    const dx = ((e.clientX - dragStartRef.current.x) / (rect?.width || 600)) * (1000 / zoom);
    const dy = ((e.clientY - dragStartRef.current.y) / (rect?.height || 300)) * (500 / zoom);
    setPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, zoom));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  const formatCoord = (lat: number, lon: number) => {
    const latStr = `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}`;
    const lonStr = `${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}`;
    return `${latStr} · ${lonStr}`;
  };

  const placeName = tr(selectedPlace.nameRu, selectedPlace.nameMn, selectedPlace.nameEn);
  const placeSub = tr(selectedPlace.subRu, selectedPlace.subMn, selectedPlace.subEn);
  const placeMetric = tr(selectedPlace.metricRu, selectedPlace.metricMn, selectedPlace.metricEn);
  const placeFact = tr(selectedPlace.factRu, selectedPlace.factMn, selectedPlace.factEn);

  const renderMapCanvas = (heightClass: string) => (
    <div
      ref={svgContainerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        isDraggingRef.current = false;
        setCursorCoords(null);
      }}
      className={`relative w-full ${heightClass} rounded-lg overflow-hidden border border-[#E2E8F0] dark:border-[#283852] bg-[#DBEAFE] dark:bg-[#0B1526] select-none ${
        zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
      }`}
    >
      {/* Top Overlay Toolbar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center gap-1 bg-white/95 dark:bg-[#0F172A]/95 border border-[#E2E8F0] dark:border-[#283852] rounded-lg p-0.5 pointer-events-auto shadow-xs">
          {(
            [
              { id: 'regions', label: tr('Материки', 'Тивүүд', 'Regions') },
              { id: 'science', label: tr('Наука', 'Шинжлэх ухаан', 'Science') },
              { id: 'tectonics', label: tr('Плиты', 'Хавтангууд', 'Tectonics') },
              { id: 'climate', label: tr('Климат', 'Уур амьсгал', 'Climate') },
            ] as const
          ).map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => handleSelectLayer(l.id)}
              className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeLayer === l.id
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 pointer-events-auto">
          <button
            type="button"
            onClick={() => handleZoomDelta(0.5)}
            title={tr('Приблизить', 'Томруулах', 'Zoom in')}
            className="p-1.5 rounded-md bg-white/95 dark:bg-[#0F172A]/95 border border-[#E2E8F0] dark:border-[#283852] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer shadow-xs"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomDelta(-0.5)}
            title={tr('Отдалить', 'Жижигрүүлэх', 'Zoom out')}
            className="p-1.5 rounded-md bg-white/95 dark:bg-[#0F172A]/95 border border-[#E2E8F0] dark:border-[#283852] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer shadow-xs"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          {zoom > 1 && (
            <button
              type="button"
              onClick={handleResetView}
              title={tr('Сбросить масштаб', 'Анхны хэмжээнд', 'Reset view')}
              className="p-1.5 rounded-md bg-white/95 dark:bg-[#0F172A]/95 border border-[#E2E8F0] dark:border-[#283852] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            title={
              isFullscreen
                ? tr('Свернуть атлас', 'Атласыг хураах', 'Close full atlas')
                : tr('Развернуть карту мира', 'Дэлхийн газрын зургийг томруулах', 'Open full world atlas')
            }
            className="p-1.5 rounded-md bg-white/95 dark:bg-[#0F172A]/95 border border-[#E2E8F0] dark:border-[#283852] text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer shadow-xs"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Vector Cartographic SVG */}
      <svg
        viewBox="0 0 1000 500"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id="bilimora-ocean-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
            <stop offset="50%" stopColor="currentColor" stopOpacity="0.03" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.16" />
          </linearGradient>
          <style>{`
            .wm-land { fill: var(--wm-light); }
            .dark .wm-land { fill: var(--wm-dark); }
          `}</style>
        </defs>

        <g
          transform={`translate(500 250) scale(${zoom}) translate(${-500 + pan.x} ${-250 + pan.y})`}
        >
          {/* Ocean backdrop gradient */}
          <rect
            x="0"
            y="0"
            width="1000"
            height="500"
            fill="url(#bilimora-ocean-grad)"
            className="text-[#0284C7] dark:text-[#0EA5E9]"
          />

          {/* Climate thermal latitude bands when climate layer is active */}
          {activeLayer === 'climate' && (
            <g opacity="0.22">
              <rect x="0" y="0" width="1000" height="65" fill="#93C5FD" />
              <rect x="0" y="65" width="1000" height="120" fill="#6EE7B7" />
              <rect x="0" y="185" width="1000" height="130" fill="#FDE68A" />
              <rect x="0" y="315" width="1000" height="120" fill="#6EE7B7" />
              <rect x="0" y="435" width="1000" height="65" fill="#93C5FD" />
            </g>
          )}

          {/* Graticule Meridians & Parallels (every 30 deg) */}
          <g className="stroke-[#93C5FD]/45 dark:stroke-[#1E3A5F]/65" strokeWidth={0.7 / zoom}>
            {[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lon) => {
              const [x] = lonLatToXY(lon, 0);
              return (
                <line
                  key={`lon-${lon}`}
                  x1={x}
                  y1={0}
                  x2={x}
                  y2={500}
                  strokeDasharray={lon === 0 ? '4 3' : undefined}
                />
              );
            })}
            {[-60, -30, 0, 30, 60].map((lat) => {
              const [, y] = lonLatToXY(0, lat);
              return (
                <line
                  key={`lat-${lat}`}
                  x1={0}
                  y1={y}
                  x2={1000}
                  y2={y}
                  strokeWidth={(lat === 0 ? 1.15 : 0.7) / zoom}
                  strokeOpacity={lat === 0 ? 0.85 : 0.55}
                />
              );
            })}
            {/* Tropics & Polar Circles */}
            {[23.5, -23.5, 66.5, -66.5].map((lat) => {
              const [, y] = lonLatToXY(0, lat);
              return (
                <line
                  key={`special-${lat}`}
                  x1={0}
                  y1={y}
                  x2={1000}
                  y2={y}
                  strokeDasharray="3 4"
                  strokeOpacity={0.45}
                />
              );
            })}
          </g>

          {/* Subtle Ocean Name Labels */}
          <g className="fill-[#0369A1]/45 dark:fill-[#7DD3FC]/35 font-mono uppercase tracking-[0.22em]" fontSize={9 / Math.sqrt(zoom)}>
            <text x="150" y="255" textAnchor="middle">{tr('ТИХИЙ ОКЕАН', 'НОМХОН ДАЛАЙ', 'PACIFIC OCEAN')}</text>
            <text x="895" y="255" textAnchor="middle">{tr('ТИХИЙ', 'НОМХОН', 'PACIFIC')}</text>
            <text x="415" y="195" textAnchor="middle">{tr('АТЛАНТИЧЕСКИЙ', 'АТЛАНТ', 'ATLANTIC OCEAN')}</text>
            <text x="695" y="305" textAnchor="middle">{tr('ИНДИЙСКИЙ', 'ЭНЭТХЭГИЙН ДАЛАЙ', 'INDIAN OCEAN')}</text>
            <text x="500" y="26" textAnchor="middle">{tr('СЕВЕРНЫЙ ЛЕДОВИТЫЙ ОКЕАН', 'ХОЙД МӨСӨН ДАЛАЙ', 'ARCTIC OCEAN')}</text>
          </g>

          {/* Continental Polygons */}
          {LANDMASSES.map((land) => {
            const isSelectedRegion = selectedPlace.id === land.regionId;
            return (
              <path
                key={land.id}
                d={polyToPath(land.pts)}
                onClick={() => {
                  const target = WORLD_PLACES.find((p) => p.id === land.regionId);
                  if (target) focusPlaceOnMap(target);
                }}
                className="wm-land transition-colors cursor-pointer stroke-[#64748B]/70 dark:stroke-[#475569]"
                strokeWidth={(isSelectedRegion ? 1.5 : 0.85) / zoom}
                style={
                  {
                    '--wm-light': isSelectedRegion ? '#BFDBFE' : land.fillLight,
                    '--wm-dark': isSelectedRegion ? '#1E40AF' : land.fillDark,
                  } as React.CSSProperties
                }
              />
            );
          })}

          {/* Tectonic Plate Boundaries Layer */}
          {activeLayer === 'tectonics' &&
            TECTONIC_LINES.map((line) => (
              <path
                key={line.id}
                d={polylineToPath(line.pts)}
                fill="none"
                stroke="#EF4444"
                strokeWidth={2.1 / zoom}
                strokeDasharray={`${5 / zoom} ${3 / zoom}`}
                strokeLinecap="round"
                opacity={0.9}
              />
            ))}

          {/* Ocean Currents / Climate Vectors Layer */}
          {activeLayer === 'climate' &&
            CLIMATE_CURRENTS.map((c) => (
              <path
                key={c.id}
                d={polylineToPath(c.pts)}
                fill="none"
                stroke={c.warm ? '#F97316' : '#0284C7'}
                strokeWidth={2.3 / zoom}
                strokeDasharray={`${7 / zoom} ${3 / zoom}`}
                strokeLinecap="round"
                opacity={0.92}
              />
            ))}

          {/* Interactive Location Markers */}
          {visiblePlaces.map((place) => {
            const [cx, cy] = lonLatToXY(place.lon, place.lat);
            const isActive = selectedPlace.id === place.id;
            const r = (isActive ? 7.5 : 5.2) / Math.sqrt(zoom);
            const shortLabel = tr(place.nameRu, place.nameMn, place.nameEn).split('·')[0].trim();
            return (
              <g
                key={place.id}
                onClick={(e) => {
                  e.stopPropagation();
                  focusPlaceOnMap(place);
                }}
                className="cursor-pointer"
              >
                {isActive && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r * 1.9}
                    fill={place.color}
                    fillOpacity={0.24}
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={place.color}
                  stroke="#FFFFFF"
                  strokeWidth={1.6 / Math.sqrt(zoom)}
                />
                <text
                  x={cx}
                  y={cy - r - 3 / Math.sqrt(zoom)}
                  textAnchor="middle"
                  fontSize={(isActive ? 10 : 8.5) / Math.sqrt(zoom)}
                  fontWeight={isActive ? '700' : '600'}
                  className="fill-[#0F172A] dark:fill-[#F8FAFC] pointer-events-none"
                  style={{ paintOrder: 'stroke', stroke: 'rgba(15,23,42,0.18)', strokeWidth: 2 / zoom }}
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Bottom Telemetry Status Strip */}
      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] text-[#334155] dark:text-[#CBD5E1] pointer-events-none z-10">
        <span className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/85 dark:bg-[#0F172A]/85 border border-[#E2E8F0]/80 dark:border-[#283852]">
          <Compass className="w-3 h-3 text-[#1D4ED8] dark:text-[#60A5FA]" />
          <span className="font-mono tabular-nums">
            {cursorCoords
              ? formatCoord(cursorCoords.lat, cursorCoords.lon)
              : formatCoord(selectedPlace.lat, selectedPlace.lon)}
          </span>
        </span>
        <span className="px-2 py-0.5 rounded bg-white/85 dark:bg-[#0F172A]/85 border border-[#E2E8F0]/80 dark:border-[#283852] font-mono tabular-nums">
          {zoom.toFixed(1)}× · {tr('Атлас Bilimora', 'Bilimora Атлас', 'Bilimora Atlas')}
        </span>
      </div>
    </div>
  );

  return (
    <div className={`w-full flex flex-col select-none ${className}`}>
      {renderMapCanvas('h-[340px] sm:h-[360px]')}

      {/* Quick Location Selector Row */}
      <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
        {visiblePlaces.slice(0, 6).map((place) => {
          const isSelected = selectedPlace.id === place.id;
          const shortTitle = tr(place.nameRu, place.nameMn, place.nameEn).split('·')[0].trim();
          return (
            <button
              key={place.id}
              type="button"
              onClick={() => focusPlaceOnMap(place)}
              className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-[#2563EB]/10 border-[#2563EB] text-[#0F172A] dark:text-[#F1F5F9]'
                  : 'bg-[#FFFFFF] dark:bg-[#182438] border-[#E2E8F0] dark:border-[#283852] text-[#475569] dark:text-[#94A3B8] hover:border-[#2563EB]/50'
              }`}
            >
              <MapPin className="w-3 h-3 shrink-0" style={{ color: place.color }} />
              <span className="text-[11px] font-semibold truncate">{shortTitle}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Place Scientific Telemetry Card */}
      <div className="mt-2.5 p-3 rounded-lg bg-[#FFFFFF] dark:bg-[#182438] border border-[#E2E8F0] dark:border-[#283852] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0 space-y-0.5">
          <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
            {placeName}
          </div>
          <div className="text-[11px] font-mono text-[#1D4ED8] dark:text-[#60A5FA] truncate">
            {placeMetric}
          </div>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] line-clamp-2 leading-snug">
            {placeFact}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenAiTeacher && (
            <button
              type="button"
              onClick={() =>
                onOpenAiTeacher(
                  tr(
                    `Расскажи с научной точки зрения о регионе «${placeName}» (${placeSub}): климат, геология, главные открытия и роль в мировой науке.`,
                    `«${placeName}» (${placeSub}) бүс нутгийн тухай шинжлэх ухааны үүднээс тайлбарлана уу: уур амьсгал, геологи ба гол нээлтүүд.`,
                    `Explain the science of "${placeName}" (${placeSub}): geology, climate systems, and major scientific importance.`
                  )
                )
              }
              className="px-2.5 py-1.5 rounded-md border border-[#E2E8F0] dark:border-[#283852] bg-[#F8FAFC] dark:bg-[#0F172A] hover:border-[#2563EB] text-[#0F172A] dark:text-[#F1F5F9] text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <BrainCircuit className="w-3 h-3 text-[#2563EB]" />
              <span>{tr('Архи', 'Архи', 'Archi')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (onSelectCategory) onSelectCategory(selectedPlace.category);
              else if (onExploreKnowledge) onExploreKnowledge();
            }}
            className="px-3 py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>{tr('Каталог', 'Каталог', 'Catalog')}</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Expanded Classroom World Atlas Modal */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 p-3 sm:p-6 flex items-center justify-center"
          onClick={() => setIsFullscreen(false)}
        >
          <div
            className="w-full max-w-6xl rounded-2xl bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#283852] p-4 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#2563EB]" />
                <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {tr(
                    'Интерактивная научная карта мира Bilimora',
                    'Bilimora интерактив дэлхийн шинжлэх ухааны газрын зураг',
                    'Bilimora Interactive Scientific World Atlas'
                  )}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#283852] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
              >
                {tr('Закрыть', 'Хаах', 'Close')}
              </button>
            </div>

            {renderMapCanvas('h-[420px] sm:h-[520px]')}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
              <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {WORLD_PLACES.map((place) => {
                  const active = selectedPlace.id === place.id;
                  const shortTitle = tr(place.nameRu, place.nameMn, place.nameEn).split('·')[0].trim();
                  return (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => {
                        if (place.layer !== activeLayer && place.layer !== 'all') {
                          setActiveLayer(place.layer);
                        }
                        focusPlaceOnMap(place);
                      }}
                      className={`px-2.5 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer flex items-center gap-1.5 ${
                        active
                          ? 'bg-[#2563EB]/10 border-[#2563EB] text-[#0F172A] dark:text-[#F8FAFC]'
                          : 'bg-[#F8FAFC] dark:bg-[#182438] border-[#E2E8F0] dark:border-[#283852] text-[#475569] dark:text-[#CBD5E1]'
                      }`}
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: place.color }} />
                      <span className="font-medium truncate">{shortTitle}</span>
                    </button>
                  );
                })}
              </div>

              <div className="md:col-span-5 p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#182438] border border-[#E2E8F0] dark:border-[#283852] space-y-2">
                <div className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{placeName}</div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{placeSub}</div>
                <div className="text-xs font-mono text-[#1D4ED8] dark:text-[#60A5FA]">{placeMetric}</div>
                <p className="text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed">{placeFact}</p>
                <div className="flex items-center gap-2 pt-1">
                  {onOpenAiTeacher && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsFullscreen(false);
                        onOpenAiTeacher(
                          tr(
                            `Расскажи с научной точки зрения о регионе «${placeName}» (${placeSub}): климат, геология и открытия.`,
                            `«${placeName}» (${placeSub}) бүс нутгийн тухай шинжлэх ухааны үүднээс тайлбарлана уу.`,
                            `Explain the science of "${placeName}" (${placeSub}): climate, geology, and discoveries.`
                          )
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <BrainCircuit className="w-3.5 h-3.5" />
                      <span>{tr('Спросить Архи', 'Архигаас асуух', 'Ask Archi')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsFullscreen(false);
                      if (onSelectCategory) onSelectCategory(selectedPlace.category);
                      else if (onExploreKnowledge) onExploreKnowledge();
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#283852] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                  >
                    {tr('Открыть тему', 'Сэдэв нээх', 'Open topic')} →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
