export interface LocalizedText {
  ru: string;
  mn: string;
  en: string;
}

export interface OpeningMoveStep {
  san: string;
  comment: LocalizedText;
  trap?: LocalizedText;
}

export interface ChessOpening {
  id: string;
  eco: string;
  color: 'w' | 'b';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  name: LocalizedText;
  summary: LocalizedText;
  keyIdea: LocalizedText;
  moves: OpeningMoveStep[];
}

export const CHESS_OPENINGS: ChessOpening[] = [
  {
    id: 'italian-game',
    eco: 'C50',
    color: 'w',
    difficulty: 'beginner',
    name: {
      ru: 'Итальянская партия',
      mn: 'Италийн гараа',
      en: 'Italian Game',
    },
    summary: {
      ru: 'Классический открытый дебют с быстрым развитием фигур и давлением на пункт f7.',
      mn: 'Дүрсээ хурдан хөгжүүлж f7 нүдэнд дарамт үзүүлдэг сонгодог нээлттэй гараа.',
      en: 'A classical open game focused on rapid development and pressure against f7.',
    },
    keyIdea: {
      ru: 'Занять центр пешками e4/d3, рокироваться в короткую сторону и атаковать слабость f7 слоном c4.',
      mn: 'e4/d3 хүүгээр төвийг эзэлж, богино сэлгээ хийгээд c4 тэмээгээр f7-г онилно.',
      en: 'Control the center with e4/d3, castle kingside quickly, and target f7 with the c4 bishop.',
    },
    moves: [
      {
        san: 'e4',
        comment: {
          ru: 'Занимаем центр и открываем линии для ферзя и белопольного слона.',
          mn: 'Төвийг эзэлж, бэрс болон цагаан нүдний тэмээнд зам нээнэ.',
          en: 'Claims central space and opens lines for the queen and light-squared bishop.',
        },
      },
      {
        san: 'e5',
        comment: {
          ru: 'Чёрные симметрично борются за центр.',
          mn: 'Хар тал тэгш хэмтэйгээр төвийн төлөө тэмцэнэ.',
          en: 'Black contests the center symmetrically.',
        },
      },
      {
        san: 'Nf3',
        comment: {
          ru: 'Развиваем коня с нападением на пешку e5.',
          mn: 'Морь хөгжүүлж e5 хүүнд довтолно.',
          en: 'Develops a knight with tempo, attacking the e5 pawn.',
        },
      },
      {
        san: 'Nc6',
        comment: {
          ru: 'Чёрные защищают пешку e5 и развивают коня.',
          mn: 'Хар тал морио хөгжүүлэн e5 хүүг хамгаална.',
          en: 'Defends e5 while developing a piece.',
        },
      },
      {
        san: 'Bc4',
        comment: {
          ru: 'Слон прицеливается в самый уязвимый пункт чёрных — f7.',
          mn: 'Тэмээ хар талын хамгийн эмзэг цэг болох f7-г онилно.',
          en: 'Targets Black’s most vulnerable starting square, f7.',
        },
      },
      {
        san: 'Bc5',
        comment: {
          ru: 'Тишайшая итальянка (Giuoco Piano) — крепкое развитие чёрных.',
          mn: 'Чимээгүй Италийн хувилбар — хар талын бат бөх хөгжүүлэлт.',
          en: 'The Giuoco Piano — solid classical development by Black.',
        },
      },
      {
        san: 'c3',
        comment: {
          ru: 'Готовим удар по центру d2–d4 с темпом против слона c5.',
          mn: 'c5 тэмээний эсрэг хурдтай d2–d4 цохилт бэлдэнэ.',
          en: 'Prepares the central strike d4 with tempo against the c5 bishop.',
        },
      },
      {
        san: 'Nf6',
        comment: {
          ru: 'Чёрные контратакуют пешку e4.',
          mn: 'Хар тал e4 хүүнд сөрөг довтолгоо хийнэ.',
          en: 'Counterattacks the e4 pawn immediately.',
        },
      },
      {
        san: 'd3',
        comment: {
          ru: 'Надёжное укрепление центра; далее рокировка и план с Re1–Nbd2.',
          mn: 'Төвөө найдвартай бэхжүүлж, дараа нь сэлгээ болон Re1–Nbd2 төлөвлөгөө хийнэ.',
          en: 'A rock-solid central structure preparing castling and Nbd2.',
        },
      },
    ],
  },
  {
    id: 'ruy-lopez',
    eco: 'C65',
    color: 'w',
    difficulty: 'intermediate',
    name: {
      ru: 'Испанская партия (Руй Лопес)',
      mn: 'Испанийн гараа (Руй Лопес)',
      en: 'Ruy Lopez (Spanish Opening)',
    },
    summary: {
      ru: 'Один из самых глубоких дебютов в истории шахмат, любимый чемпионами мира.',
      mn: 'Дэлхийн аваргуудын дуртай, шатрын түүхэн дэх хамгийн гүн гүнзгий гарааны нэг.',
      en: 'One of the deepest strategic openings, favored by generations of world champions.',
    },
    keyIdea: {
      ru: 'Косвенное давление на пешку e5 через связку/давление на коня c6 и борьба за центр.',
      mn: 'c6 моринд дарамт үзүүлэх замаар e5 хүү болон төвийг удаан хугацаанд хянана.',
      en: 'Create long-term central tension by pressuring the defender of e5, the c6 knight.',
    },
    moves: [
      { san: 'e4', comment: { ru: 'Классический ход к центру.', mn: 'Төв рүү хийх сонгодог нүүдэл.', en: 'Classic central opening move.' } },
      { san: 'e5', comment: { ru: 'Симметричный ответ чёрных.', mn: 'Хар талын тэгш хэмтэй хариу.', en: 'Symmetrical response.' } },
      { san: 'Nf3', comment: { ru: 'Нападение на e5.', mn: 'e5 хүүнд довтолно.', en: 'Attacks e5.' } },
      { san: 'Nc6', comment: { ru: 'Защита e5.', mn: 'e5 хүүг хамгаална.', en: 'Defends e5.' } },
      {
        san: 'Bb5',
        comment: {
          ru: 'Фирменный ход Руй Лопеса: угрожает косвенное давление на пешку e5.',
          mn: 'Руй Лопесын онцлох нүүдэл: e5 хүүнд шууд бус дарамт үүсгэнэ.',
          en: 'The signature Ruy Lopez move applying indirect pressure on e5.',
        },
      },
      {
        san: 'a6',
        comment: {
          ru: 'Защита Морфи — спрашиваем слона о его намерениях.',
          mn: 'Морфийн хамгаалалт — тэмээний зорилгыг асууна.',
          en: 'Morphy Defense — puts the question to the white bishop immediately.',
        },
      },
      {
        san: 'Ba4',
        comment: {
          ru: 'Сохраняем слона и напряжение в центре.',
          mn: 'Тэмээгээ хадгалж, төвийн хурцадмал байдлыг үргэлжлүүлнэ.',
          en: 'Preserves the bishop and maintains central tension.',
        },
      },
      { san: 'Nf6', comment: { ru: 'Контратака на пешку e4.', mn: 'e4 хүүнд сөрөг довтолгоо.', en: 'Attacks e4.' } },
      {
        san: 'O-O',
        comment: {
          ru: 'Обеспечиваем безопасность короля; пешка e4 защищена тактически (Re1).',
          mn: 'Ноёноо аюулгүй болгоно; e4 хүү Re1 тактикаар хамгаалагдсан.',
          en: 'Safeguards the king; taking on e4 meets Re1 tactics.',
        },
        trap: {
          ru: 'Если чёрные возьмут Nxe4, после d4 и Re1 белые вернут пешку с мощной атакой.',
          mn: 'Хэрэв хар тал Nxe4 авбал d4 болон Re1-ийн дараа цагаан тал хүчтэй довтолно.',
          en: 'If Black grabs Nxe4, d4 and Re1 win back the pawn with a strong attack.',
        },
      },
    ],
  },
  {
    id: 'sicilian-defense',
    eco: 'B20',
    color: 'b',
    difficulty: 'intermediate',
    name: {
      ru: 'Сицилианская защита',
      mn: 'Сицилийн хамгаалалт',
      en: 'Sicilian Defense',
    },
    summary: {
      ru: 'Самый популярный и боевой ответ чёрных на 1.e4 для игры на победу.',
      mn: '1.e4-ийн эсрэг ялалтын төлөө тоглох хамгийн алдартай, дайчин хариу.',
      en: 'The sharpest and highest-scoring fighting defense against 1.e4.',
    },
    keyIdea: {
      ru: 'Асимметричная борьба: разменять фланговую пешку c на центральную пешку d белых.',
      mn: 'Тэгш бус тэмцэл: c жигүүрийн хүүгээ цагааны d төвийн хүүтэй солино.',
      en: 'Create imbalance by trading the flank c-pawn for White’s central d-pawn.',
    },
    moves: [
      { san: 'e4', comment: { ru: 'Белые открывают центр.', mn: 'Цагаан тал төвийг нээнэ.', en: 'White opens the center.' } },
      {
        san: 'c5',
        comment: {
          ru: 'Сразу боремся за поле d4 и избегаем скучной симметрии.',
          mn: 'd4 нүдний төлөө шууд тэмцэж, тэгш хэмээс зайлсхийнэ.',
          en: 'Immediately fights for d4 and introduces rich asymmetry.',
        },
      },
      { san: 'Nf3', comment: { ru: 'Белые готовят d4.', mn: 'Цагаан тал d4 бэлдэнэ.', en: 'Prepares d4.' } },
      { san: 'd6', comment: { ru: 'Гибкая подготовка к варианту Найдорфа или Дракона.', mn: 'Найдорф эсвэл Луугийн хувилбарт уян хатан бэлтгэл.', en: 'Flexible setup toward the Najdorf or Dragon.' } },
      { san: 'd4', comment: { ru: 'Открытая сицилианка.', mn: 'Нээлттэй Сицилийн гараа.', en: 'The Open Sicilian.' } },
      { san: 'cxd4', comment: { ru: 'Выгодный размен: у чёрных остаётся две центральные пешки против одной.', mn: 'Ашигтай солилцоо: хар тал төвийн 2 хүүтэй үлдэнэ.', en: 'Black secures a 2-to-1 central pawn majority.' } },
      { san: 'Nxd4', comment: { ru: 'Конь занимает центральный пост.', mn: 'Морь төвийн байрлал эзэлнэ.', en: 'Centralizes the knight.' } },
      { san: 'Nf6', comment: { ru: 'Развитие с атакой на пешку e4.', mn: 'e4 хүүнд довтлон хөгжүүлнэ.', en: 'Develops with tempo on e4.' } },
      { san: 'Nc3', comment: { ru: 'Защита e4.', mn: 'e4 хүүг хамгаална.', en: 'Defends e4.' } },
      {
        san: 'a6',
        comment: {
          ru: 'Легендарный вариант Найдорфа — профилактика от Bb5 и подготовка b5.',
          mn: 'Алдарт Найдорфын хувилбар — Bb5-аас сэргийлж b5 бэлдэнэ.',
          en: 'The legendary Najdorf move preventing Bb5 and preparing queenside expansion.',
        },
      },
    ],
  },
  {
    id: 'queens-gambit',
    eco: 'D06',
    color: 'w',
    difficulty: 'beginner',
    name: {
      ru: 'Ферзевый гамбит',
      mn: 'Бэрсийн гамбит',
      en: "Queen's Gambit",
    },
    summary: {
      ru: 'Фундаментальный закрытый дебют: временная жертва пешки c4 за господство в центре.',
      mn: 'Суурь хаалттай гараа: төвийг эзлэхийн тулд c4 хүүг түр өргөнө.',
      en: 'A cornerstone classical opening offering the c4 pawn for central domination.',
    },
    keyIdea: {
      ru: 'Отвлечь чёрную пешку d5 от центра и получить сильный пешечный дуэт.',
      mn: 'Хар d5 хүүг төвөөс холдуулж хүчирхэг төвийн хүү бүтээнэ.',
      en: 'Deflect Black’s d5 pawn to dominate the center with classical piece play.',
    },
    moves: [
      { san: 'd4', comment: { ru: 'Открываем диагональ чернопольному слону и берём под контроль e5.', mn: 'Хар нүдний тэмээнд зам нээж e5-г хянана.', en: 'Stakes a central claim and frees the dark-squared bishop.' } },
      { san: 'd5', comment: { ru: 'Чёрные фиксируют центр.', mn: 'Хар тал төвийг бэхэлнэ.', en: 'Black anchors the d5 square.' } },
      {
        san: 'c4',
        comment: {
          ru: 'Ферзевый гамбит: предлагаем пешку c4, чтобы разрушить центр чёрных.',
          mn: 'Бэрсийн гамбит: хар талын төвийг задлахаар c4 хүүг санал болгоно.',
          en: 'Challenges d5 immediately — not a real sacrifice since White regains it easily.',
        },
      },
      { san: 'e6', comment: { ru: 'Отказанный ферзевый гамбит — самый надёжный ответ.', mn: 'Татгалзсан бэрсийн гамбит — хамгийн найдвартай хариу.', en: 'The rock-solid Queen’s Gambit Declined.' } },
      { san: 'Nc3', comment: { ru: 'Усиливаем давление на d5.', mn: 'd5 дээрх дарамтыг нэмнэ.', en: 'Adds pressure on d5.' } },
      { san: 'Nf6', comment: { ru: 'Укрепление центра и развитие.', mn: 'Төвөө бэхжүүлэн хөгжүүлнэ.', en: 'Develops and defends d5.' } },
      { san: 'Bg5', comment: { ru: 'Неприятная связка на коня f6.', mn: 'f6 моринд таагүй уяа үүсгэнэ.', en: 'Pins the f6 knight to pressure d5 indirectly.' } },
      { san: 'Be7', comment: { ru: 'Чёрные снимают связку и готовят рокировку.', mn: 'Хар тал уяаг тайлж сэлгээ бэлдэнэ.', en: 'Breaks the pin and prepares castling.' } },
      { san: 'e3', comment: { ru: 'Укрепляем d4 и открываем путь слону f1.', mn: 'd4-г бэхжүүлж f1 тэмээнд зам нээнэ.', en: 'Reinforces d4 and opens the f1 bishop.' } },
    ],
  },
  {
    id: 'london-system',
    eco: 'D02',
    color: 'w',
    difficulty: 'beginner',
    name: {
      ru: 'Лондонская система',
      mn: 'Лондоны систем',
      en: 'London System',
    },
    summary: {
      ru: 'Надёжная и простая схема за белых — работает почти против любого ответа чёрных.',
      mn: 'Бараг бүх хариуны эсрэг ажилладаг цагааны найдвартай, ойлгомжтой схем.',
      en: 'A dependable, easy-to-learn setup effective against nearly any defense.',
    },
    keyIdea: {
      ru: 'Построить пешечную пирамиду c3–d4–e3 и вывести слона на f4 до закрытия цепи.',
      mn: 'c3–d4–e3 гурвалжин байгуулаад гинж хаахаас өмнө тэмээгээ f4 дээр гаргана.',
      en: 'Build the solid c3–d4–e3 pyramid with the dark-squared bishop safely outside on f4.',
    },
    moves: [
      { san: 'd4', comment: { ru: 'Берём под контроль центр.', mn: 'Төвийг хяналтандаа авна.', en: 'Controls central light and dark squares.' } },
      { san: 'd5', comment: { ru: 'Классический ответ.', mn: 'Сонгодог хариу.', en: 'Classical reply.' } },
      {
        san: 'Bf4',
        comment: {
          ru: 'Ключевой ход Лондона: выводим слона до хода e3!',
          mn: 'Лондонгийн гол нүүдэл: e3-аас өмнө тэмээгээ гаргана!',
          en: 'The trademark move — develop the bishop before locking it in with e3.',
        },
      },
      { san: 'Nf6', comment: { ru: 'Развитие коня.', mn: 'Морь хөгжүүлэлт.', en: 'Develops the knight.' } },
      { san: 'e3', comment: { ru: 'Укрепляем d4 и открываем диагональ слону f1.', mn: 'd4-г бэхжүүлж f1 тэмээг нээнэ.', en: 'Fortifies d4 and releases the light-squared bishop.' } },
      { san: 'c5', comment: { ru: 'Чёрные пытаются подорвать центр.', mn: 'Хар тал төвд цохилт өгөхийг оролдоно.', en: 'Black challenges the d4 anchor.' } },
      { san: 'c3', comment: { ru: 'Завершаем классическую пирамиду Лондона.', mn: 'Лондонгийн сонгодог гурвалжинг гүйцээнэ.', en: 'Completes the London pyramid with ironclad solidity.' } },
      { san: 'Nc6', comment: { ru: 'Развитие ферзевого фланга.', mn: 'Бэрсний жигүүр хөгжүүлэлт.', en: 'Queenside development.' } },
      { san: 'Nd2', comment: { ru: 'Гибкий вывод коня с поддержкой поля e4.', mn: 'e4 нүдийг дэмжсэн уян хатан морь.', en: 'Flexible development supporting the e4 break.' } },
    ],
  },
  {
    id: 'french-defense',
    eco: 'C00',
    color: 'b',
    difficulty: 'beginner',
    name: {
      ru: 'Французская защита',
      mn: 'Францын хамгаалалт',
      en: 'French Defense',
    },
    summary: {
      ru: 'Крепкая контратакующая защита: сначала строим щит e6–d5, затем бьём по центру c5.',
      mn: 'Бат бөх сөрөг довтолгоотой хамгаалалт: e6–d5 бамбай бариад c5-аар төвд цохино.',
      en: 'A resilient counterattacking defense built on a solid pawn chain and the c5 break.',
    },
    keyIdea: {
      ru: 'Укрепить центр d5 и давить на головную пешку белых d4 ходами c5, Nc6, Qb6.',
      mn: 'd5 төвөө бэхлээд c5, Nc6, Qb6 нүүдлээр цагааны d4 хүүд дарамтална.',
      en: 'Challenge White’s d4 base using c5, Nc6, and Qb6 pressure.',
    },
    moves: [
      { san: 'e4', comment: { ru: 'Белые захватывают центр.', mn: 'Цагаан тал төвийг эзэлнэ.', en: 'White takes central space.' } },
      { san: 'e6', comment: { ru: 'Готовим надёжный контрудар d7–d5.', mn: 'd7–d5 найдвартай сөрөг цохилт бэлдэнэ.', en: 'Prepares d5 with solid support.' } },
      { san: 'd4', comment: { ru: 'Белые занимают весь центр.', mn: 'Цагаан тал төвийг бүхэлд нь эзэлнэ.', en: 'Claims the full center.' } },
      { san: 'd5', comment: { ru: 'Сразу атакуем пешку e4.', mn: 'e4 хүүнд шууд довтолно.', en: 'Immediately contests e4.' } },
      { san: 'e5', comment: { ru: 'Закрытый вариант — борьба за пешечные цепи.', mn: 'Хаалттай хувилбар — хүүгийн гинжний тэмцэл.', en: 'Advance Variation leading to strategic pawn-chain battles.' } },
      {
        san: 'c5',
        comment: {
          ru: 'Главный подрыв базы белых — пешки d4!',
          mn: 'Цагааны суурь d4 хүүд хийх гол цохилт!',
          en: 'The critical thematic break against the base of White’s chain.',
        },
      },
      { san: 'c3', comment: { ru: 'Белые удерживают d4.', mn: 'Цагаан тал d4-г хамгаална.', en: 'Defends d4.' } },
      { san: 'Nc6', comment: { ru: 'Наращиваем давление на d4.', mn: 'd4 дээрх дарамтыг нэмнэ.', en: 'Piles more pressure onto d4.' } },
      { san: 'Nf3', comment: { ru: 'Дополнительная защита центра.', mn: 'Төвийн нэмэлт хамгаалалт.', en: 'Additional central reinforcement.' } },
      { san: 'Qb6', comment: { ru: 'Давление на d4 и b2 одновременно.', mn: 'd4 болон b2-т зэрэг дарамт үзүүлнэ.', en: 'Targets d4 and b2 simultaneously.' } },
    ],
  },
  {
    id: 'caro-kann',
    eco: 'B10',
    color: 'b',
    difficulty: 'beginner',
    name: {
      ru: 'Защита Каро-Канн',
      mn: 'Каро-Канн хамгаалалт',
      en: 'Caro-Kann Defense',
    },
    summary: {
      ru: 'Сверхнадёжная защита, где белопольный слон чёрных остаётся свободным.',
      mn: 'Хар талын цагаан нүдний тэмээ чөлөөтэй үлддэг хэт найдвартай хамгаалалт.',
      en: 'A rock-solid defense that keeps Black’s light-squared bishop active.',
    },
    keyIdea: {
      ru: 'Подготовить d5 пешкой c6, чтобы слон c8 вышел на f5 или g4 до хода e6.',
      mn: 'c6 хүүгээр d5 бэлдээд e6-аас өмнө c8 тэмээгээ f5 эсвэл g4 дээр гаргана.',
      en: 'Support d5 with c6 so the c8 bishop develops outside the pawn chain.',
    },
    moves: [
      { san: 'e4', comment: { ru: 'Открытие центра.', mn: 'Төвийг нээнэ.', en: 'Central push.' } },
      { san: 'c6', comment: { ru: 'Подготовка d5 без запирания слона c8.', mn: 'c8 тэмээг хаалгүйгээр d5 бэлдэнэ.', en: 'Prepares d5 without blocking the c8 bishop.' } },
      { san: 'd4', comment: { ru: 'Захват центра.', mn: 'Төвийг эзэлнэ.', en: 'Takes the center.' } },
      { san: 'd5', comment: { ru: 'Оспариваем центр.', mn: 'Төвийн төлөө тэмцэнэ.', en: 'Challenges e4.' } },
      { san: 'Nc3', comment: { ru: 'Главный теоретический ответ.', mn: 'Онолын гол хариу.', en: 'Main line response.' } },
      { san: 'dxe4', comment: { ru: 'Упрощение с активной игрой.', mn: 'Идэвхтэй хялбаршуулалт.', en: 'Clarifies the center.' } },
      { san: 'Nxe4', comment: { ru: 'Конь в центре.', mn: 'Морь төвд.', en: 'Recaptures centrally.' } },
      {
        san: 'Bf5',
        comment: {
          ru: 'Классический вариант: активный слон с темпом!',
          mn: 'Сонгодог хувилбар: тэмээ хурдтай гарна!',
          en: 'Classical Variation — activates the bishop with tempo.',
        },
      },
      { san: 'Ng3', comment: { ru: 'Нападение на слона.', mn: 'Тэмээнд довтолно.', en: 'Gains time against the bishop.' } },
      { san: 'Bg6', comment: { ru: 'Слон в безопасности на отличной диагонали.', mn: 'Тэмээ сайн диагональ дээр аюулгүй.', en: 'Tucks the bishop onto a strong, safe diagonal.' } },
    ],
  },
  {
    id: 'kings-indian',
    eco: 'E60',
    color: 'b',
    difficulty: 'advanced',
    name: {
      ru: 'Староиндийская защита',
      mn: 'Хуучин Энэтхэгийн хамгаалалт',
      en: "King's Indian Defense",
    },
    summary: {
      ru: 'Динамичный гипермодерн-дебют: уступаем центр, чтобы потом взорвать его атакой на короля.',
      mn: 'Эрч хүчтэй гараа: төвийг түр өгөөд дараа нь ноён руу ширүүн довтолно.',
      en: 'A hypermodern powerhouse: invite White’s center forward, then launch a fierce strike.',
    },
    keyIdea: {
      ru: 'Фианкеттировать слона на g7, рокироваться и подорвать центр ходами e5 или c5.',
      mn: 'Тэмээгээ g7 дээр байрлуулж, сэлгээ хийгээд e5 эсвэл c5-аар төвд цохилт өгнө.',
      en: 'Fianchetto the bishop on g7, castle fast, and counterattack via e5 or c5.',
    },
    moves: [
      { san: 'd4', comment: { ru: 'Ферзевая пешка.', mn: 'Бэрсний хүү.', en: 'Queen’s pawn.' } },
      { san: 'Nf6', comment: { ru: 'Препятствует мгновенному e4.', mn: 'e4 нүүдлийг түр зогсооно.', en: 'Prevents immediate e4.' } },
      { san: 'c4', comment: { ru: 'Захват пространства.', mn: 'Орон зай эзэлнэ.', en: 'Gains space.' } },
      { san: 'g6', comment: { ru: 'Готовим фианкетто слона на g7.', mn: 'g7 фианкетто бэлдэнэ.', en: 'Prepares the dark-squared bishop fianchetto.' } },
      { san: 'Nc3', comment: { ru: 'Готовим e4.', mn: 'e4 бэлдэнэ.', en: 'Supports e4.' } },
      { san: 'Bg7', comment: { ru: 'Легендарный староиндийский слон.', mn: 'Алдарт староиндийский тэмээ.', en: 'The razor-sharp Indian bishop controls the long diagonal.' } },
      { san: 'e4', comment: { ru: 'Широкий центр белых.', mn: 'Цагааны өргөн төв.', en: 'Broad pawn center.' } },
      { san: 'd6', comment: { ru: 'Не пускаем пешку на e5.', mn: 'e5 түлхэлтийг зогсооно.', en: 'Controls e5.' } },
      { san: 'Nf3', comment: { ru: 'Развитие.', mn: 'Хөгжүүлэлт.', en: 'Natural development.' } },
      { san: 'O-O', comment: { ru: 'Король в безопасности; впереди удар e5!', mn: 'Ноён аюулгүй; дараагийн зорилго e5!', en: 'King safe — ready for the thematic e5 counterstrike.' } },
    ],
  },
  {
    id: 'scotch-game',
    eco: 'C45',
    color: 'w',
    difficulty: 'intermediate',
    name: {
      ru: 'Шотландская партия',
      mn: 'Шотландын гараа',
      en: 'Scotch Game',
    },
    summary: {
      ru: 'Энергичный открытый дебют с немедленным ударом d4 — любимое оружие Каспарова.',
      mn: 'd4 цохилтоор шууд эхэлдэг эрч хүчтэй гараа — Каспаровын дуртай зэвсэг.',
      en: 'An energetic open game shattering the center immediately with d4.',
    },
    keyIdea: {
      ru: 'Рано открыть центр, получить активные фигуры и пространство после Nxd4.',
      mn: 'Төвийг эрт нээж Nxd4-ийн дараа идэвхтэй дүрс ба орон зай олж авна.',
      en: 'Open the center early and enjoy free, active piece play.',
    },
    moves: [
      { san: 'e4', comment: { ru: 'Борьба за центр.', mn: 'Төвийн төлөө.', en: 'Central play.' } },
      { san: 'e5', comment: { ru: 'Ответ чёрных.', mn: 'Хар талын хариу.', en: 'Black matches e4.' } },
      { san: 'Nf3', comment: { ru: 'Атака на e5.', mn: 'e5 хүүд довтолно.', en: 'Attacks e5.' } },
      { san: 'Nc6', comment: { ru: 'Защита e5.', mn: 'e5 хамгаалалт.', en: 'Defends e5.' } },
      {
        san: 'd4',
        comment: {
          ru: 'Шотландский удар: сразу вскрываем центр!',
          mn: 'Шотландын цохилт: төвийг шууд нээнэ!',
          en: 'Immediate central challenge — forces tension on move three.',
        },
      },
      { san: 'exd4', comment: { ru: 'Главное продолжение.', mn: 'Үндсэн хувилбар.', en: 'Best reply.' } },
      { san: 'Nxd4', comment: { ru: 'Активный централизованный конь.', mn: 'Төвд идэвхтэй морь.', en: 'Strong centralized knight.' } },
      { san: 'Bc5', comment: { ru: 'Давление на коня d4.', mn: 'd4 моринд дарамт үзүүлнэ.', en: 'Pressures the d4 knight.' } },
      { san: 'Be3', comment: { ru: 'Укрепление центра и скрытая угроза против слона c5.', mn: 'Төвийг бэхжүүлж c5 тэмээнд нууц занал үүсгэнэ.', en: 'Solidifies d4 and sets up tactical discoveries.' } },
    ],
  },
  {
    id: 'scandinavian-defense',
    eco: 'B01',
    color: 'b',
    difficulty: 'beginner',
    name: {
      ru: 'Скандинавская защита',
      mn: 'Скандинавын хамгаалалт',
      en: 'Scandinavian Defense',
    },
    summary: {
      ru: 'Простой и прямой дебют: сразу уничтожаем пешку e4.',
      mn: 'Энгийн, шууд гараа: e4 хүүг тэр даруй сорино.',
      en: 'A straightforward opening contesting e4 on move one.',
    },
    keyIdea: {
      ru: 'После Qxd5 увести ферзя на безопасное поле a5 и спокойно развить фигуры.',
      mn: 'Qxd5-ийн дараа бэрсээ аюулгүй a5 руу татаж дүрсээ тайван хөгжүүлнэ.',
      en: 'After Qxd5, tuck the queen safely on a5 and follow with solid development.',
    },
    moves: [
      { san: 'e4', comment: { ru: 'Пешка на e4.', mn: 'e4 хүү.', en: 'King’s pawn opening.' } },
      { san: 'd5', comment: { ru: 'Мгновенное столкновение в центре.', mn: 'Төв дэх шууд мөргөлдөөн.', en: 'Instant central clash.' } },
      { san: 'exd5', comment: { ru: 'Наиболее принципиальный ответ.', mn: 'Хамгийн зарчимч хариу.', en: 'Most principled reply.' } },
      { san: 'Qxd5', comment: { ru: 'Классическая скандинавка.', mn: 'Сонгодог Скандинав.', en: 'Classical recapture.' } },
      { san: 'Nc3', comment: { ru: 'Белые развиваются с темпом на ферзя.', mn: 'Цагаан тал бэрсэнд довтлон хөгжинө.', en: 'Develops with tempo on the queen.' } },
      { san: 'Qa5', comment: { ru: 'Безопасный отход с сохранением связки по диагонали.', mn: 'Аюулгүй ухралт.', en: 'Safe retreat keeping pressure along the a5–e1 diagonal.' } },
      { san: 'd4', comment: { ru: 'Центральный простор белых.', mn: 'Цагааны төвийн орон зай.', en: 'White takes central space.' } },
      { san: 'Nf6', comment: { ru: 'Быстрое развитие.', mn: 'Хурдан хөгжүүлэлт.', en: 'Active piece development.' } },
    ],
  },
  {
    id: 'petrov-defense',
    eco: 'C42',
    color: 'b',
    difficulty: 'intermediate',
    name: {
      ru: 'Русская партия (Защита Петрова)',
      mn: 'Оросын гараа (Петровын хамгаалалт)',
      en: "Petrov's Defense",
    },
    summary: {
      ru: 'Сверхнадёжная симметрия: отвечаем контратакой на e4 вместо пассивной защиты.',
      mn: 'Хэт найдвартай тэгш хэм: хамгаалахын оронд e4-д сөрөг довтолгоо хийнэ.',
      en: 'An ultra-solid counterattacking symmetry favored at grandmaster level.',
    },
    keyIdea: {
      ru: 'Быстро уравнять позицию, не забывая про известную ловушку после Nxe5!',
      mn: 'Байрлалаа хурдан тэнцүүлэхдээ Nxe5-ийн дараах урхинаас болгоомжилно!',
      en: 'Equalize rapidly while steering clear of the infamous Nxe5 queen trap.',
    },
    moves: [
      { san: 'e4', comment: { ru: 'Открытие.', mn: 'Нээлт.', en: 'Open game.' } },
      { san: 'e5', comment: { ru: 'Симметрия.', mn: 'Тэгш хэм.', en: 'Symmetry.' } },
      { san: 'Nf3', comment: { ru: 'Атака на e5.', mn: 'e5-д довтолно.', en: 'Attacks e5.' } },
      { san: 'Nf6', comment: { ru: 'Русская партия — контратака!', mn: 'Оросын гараа — сөрөг довтолгоо!', en: 'Counterattacks e4 instead of defending passively.' } },
      { san: 'Nxe5', comment: { ru: 'Принципиальное взятие.', mn: 'Зарчимч идэлт.', en: 'Captures the pawn.' } },
      {
        san: 'd6',
        comment: {
          ru: 'Критически важно! Сначала прогоняем коня, а НЕ берём Nxe4.',
          mn: 'Маш чухал! Nxe4 биш, эхлээд морийг хөөнө.',
          en: 'Crucial! Kick the knight FIRST instead of taking Nxe4.',
        },
        trap: {
          ru: 'Ошибка 3...Nxe4? ведёт к потере ферзя после 4.Qe2! и Nc6+.',
          mn: '3...Nxe4? алдаа нь 4.Qe2! ба Nc6+-ийн дараа бэрсээ алдахад хүргэнэ.',
          en: '3...Nxe4? loses the queen to 4.Qe2! followed by a discovered Nc6+ check.',
        },
      },
      { san: 'Nf3', comment: { ru: 'Отход коня.', mn: 'Морь ухарна.', en: 'Retreats safely.' } },
      { san: 'Nxe4', comment: { ru: 'Теперь взятие безопасно и даёт равенство.', mn: 'Одоо аюулгүйгээр идэж тэнцүү байрлал авна.', en: 'Now completely safe with full equality.' } },
    ],
  },
  {
    id: 'scholars-mate-defense',
    eco: 'C20',
    color: 'b',
    difficulty: 'beginner',
    name: {
      ru: 'Защита от детского мата',
      mn: 'Хүүхдийн мадаас хамгаалах',
      en: "Scholar's Mate Defense",
    },
    summary: {
      ru: 'Как легко наказать раннюю атаку 2.Qh5 и получить большой перевес в развитии.',
      mn: '2.Qh5 эрт довтолгоог хэрхэн шийтгэж хөгжүүлэлтийн давуу тал авах вэ.',
      en: 'How to refute the early 2.Qh5 attack and seize a winning lead in development.',
    },
    keyIdea: {
      ru: 'Защитить e5 (Nc6), затем прогнать ферзя ходом g6 и выбить его с f3.',
      mn: 'e5-г Nc6-аар хамгаалж, g6-аар бэрсийг хөөгөөд f3-аас буцаан шахна.',
      en: 'Defend e5 with Nc6 first, then kick the queen repeatedly with g6 and Nf6.',
    },
    moves: [
      { san: 'e4', comment: { ru: 'Белые открывают центр.', mn: 'Цагаан тал төвийг нээнэ.', en: 'White opens the center.' } },
      { san: 'e5', comment: { ru: 'Классический ответ.', mn: 'Сонгодог хариу.', en: 'Classical reply.' } },
      { san: 'Qh5', comment: { ru: 'Ранняя атака ферзём на e5 и f7.', mn: 'Бэрсээр e5 болон f7 руу эрт довтолно.', en: 'Early queen sortie targeting e5 and f7.' } },
      {
        san: 'Nc6',
        comment: {
          ru: 'Спокойно защищаем пешку e5! Не играйте g6?? — потеряете ладью.',
          mn: 'e5 хүүгээ тайван хамгаална! g6?? бүү хий — тэрэг алдана.',
          en: 'Calmly defend e5! Do NOT play g6?? yet or Qxe5+ forks the rook.',
        },
        trap: {
          ru: 'Ловушка: 2...g6?? 3.Qxe5+ forks короля и ладью h8.',
          mn: 'Урхи: 2...g6?? 3.Qxe5+ ноён ба h8 тэргийг сэрээдэнэ.',
          en: 'Trap: 2...g6?? drops the h8 rook to 3.Qxe5+.',
        },
      },
      { san: 'Bc4', comment: { ru: 'Угроза детского мата Qxf7#!', mn: 'Qxf7# хүүхдийн мадын занал!', en: 'Threatens checkmate on f7!' } },
      {
        san: 'g6',
        comment: {
          ru: 'Теперь g6 работает идеально: перекрываем мат и нападаем на ферзя.',
          mn: 'Одоо g6 төгс ажиллана: мадыг хааж бэрсэнд довтолно.',
          en: 'Now g6 refutes it — blocks mate and attacks the queen.',
        },
      },
      { san: 'Qf3', comment: { ru: 'Вторая попытка мата на f7.', mn: 'f7 мадын хоёр дахь оролдлого.', en: 'Second mate attempt on f7.' } },
      {
        san: 'Nf6',
        comment: {
          ru: 'Блестяще! Перекрываем линию и развиваем коня с перевесом у чёрных.',
          mn: 'Гайхалтай! Замыг хааж, хар тал давуу талтай хөгжинө.',
          en: 'Cleanly blocks the f-file while developing with a clear advantage.',
        },
      },
    ],
  },
];

export interface DetectedOpening {
  opening: ChessOpening;
  matchedMoves: number;
  exact: boolean;
}

export function detectOpeningByMoves(sanHistory: string[]): DetectedOpening | null {
  if (sanHistory.length === 0) return null;
  let best: DetectedOpening | null = null;
  for (const opening of CHESS_OPENINGS) {
    let matched = 0;
    const len = Math.min(sanHistory.length, opening.moves.length);
    for (let i = 0; i < len; i++) {
      if (sanHistory[i] === opening.moves[i].san) {
        matched += 1;
      } else {
        break;
      }
    }
    if (matched >= 2) {
      if (!best || matched > best.matchedMoves) {
        best = {
          opening,
          matchedMoves: matched,
          exact: matched === opening.moves.length,
        };
      }
    }
  }
  return best;
}

export function getBookCandidateSan(sanHistory: string[]): string[] {
  const candidates = new Set<string>();
  for (const opening of CHESS_OPENINGS) {
    if (sanHistory.length >= opening.moves.length) continue;
    let prefixOk = true;
    for (let i = 0; i < sanHistory.length; i++) {
      if (sanHistory[i] !== opening.moves[i].san) {
        prefixOk = false;
        break;
      }
    }
    if (prefixOk) {
      candidates.add(opening.moves[sanHistory.length].san);
    }
  }
  return Array.from(candidates);
}
