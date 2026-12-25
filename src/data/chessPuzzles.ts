import type { LocalizedText } from './chessOpenings.ts';

export interface ChessPuzzle {
  id: string;
  rating: number;
  theme: LocalizedText;
  title: LocalizedText;
  prompt: LocalizedText;
  hint: LocalizedText;
  fen: string;
  solutionSan: string[]; // Alternating player move, opponent reply, player move...
  expectCheckmate?: boolean;
}

export const CHESS_PUZZLES: ChessPuzzle[] = [
  {
    id: 'puzzle-scholars-finish',
    rating: 650,
    theme: { ru: 'Мат в 1 ход', mn: '1 нүүдэлд мад', en: 'Mate in 1' },
    title: { ru: 'Удар по пункту f7', mn: 'f7 цэгийн цохилт', en: 'Strike on f7' },
    prompt: {
      ru: 'Ход белых. Поставьте мат в 1 ход, используя связку ферзя и слона.',
      mn: 'Цагааны нүүдэл. Бэрс, тэмээний хослолоор 1 нүүдэлд мад тавь.',
      en: 'White to move. Deliver checkmate in 1 using the queen and bishop battery.',
    },
    hint: {
      ru: 'Пункт f7 защищён только чёрным королём.',
      mn: 'f7 нүдийг зөвхөн хар ноён хамгаалж байна.',
      en: 'Only the Black king defends the f7 square.',
    },
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    solutionSan: ['Qxf7#'],
    expectCheckmate: true,
  },
  {
    id: 'puzzle-back-rank-1',
    rating: 780,
    theme: { ru: 'Мат по 8-й горизонтали', mn: 'Арын эгнээний мад', en: 'Back-Rank Mate' },
    title: { ru: 'Ловушка за пешками', mn: 'Хүүнүүдийн ардах урхи', en: 'Trapped Behind Pawns' },
    prompt: {
      ru: 'Ход белых. Чёрный король заперт собственными пешками — найдите мат.',
      mn: 'Цагааны нүүдэл. Хар ноён өөрийн хүүдээ хаагдсан — мад ол.',
      en: 'White to move. Black’s king has no luft — find the forced checkmate.',
    },
    hint: {
      ru: 'Ладья может спуститься на последнюю горизонталь.',
      mn: 'Тэрэг хамгийн сүүлийн эгнээнд орж чадна.',
      en: 'Look at the rook invading the eighth rank.',
    },
    fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
    solutionSan: ['Ra8#'],
    expectCheckmate: true,
  },
  {
    id: 'puzzle-royal-fork',
    rating: 920,
    theme: { ru: 'Коневая вилка', mn: 'Морин сэрээ', en: 'Knight Fork' },
    title: { ru: 'Королевская вилка', mn: 'Ноён ба бэрсийн сэрээ', en: 'Royal Fork' },
    prompt: {
      ru: 'Ход белых. Заберите чёрного ферзя точным ударом коня.',
      mn: 'Цагааны нүүдэл. Морины нэг нүүдлээр хар бэрсийг ав.',
      en: 'White to move. Capture the Black queen cleanly with your knight.',
    },
    hint: {
      ru: 'Проверьте диагональный прыжок коня с c3.',
      mn: 'c3 морины үсрэлтийг шалга.',
      en: 'Check where the knight on c3 can capture.',
    },
    fen: 'r3k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1',
    solutionSan: ['Nxd5'],
  },
  {
    id: 'puzzle-arabian-mate',
    rating: 1120,
    theme: { ru: 'Арабский мат', mn: 'Арабын мад', en: 'Arabian Mate' },
    title: { ru: 'Классика: ладья + конь', mn: 'Сонгодог: тэрэг + морь', en: 'Classic Rook & Knight' },
    prompt: {
      ru: 'Ход белых. Поставьте красивый мат в углу доски в 1 ход.',
      mn: 'Цагааны нүүдэл. Хөлгийн буланд гоё мад 1 нүүдэлд тавь.',
      en: 'White to move. Deliver a textbook checkmate in the corner.',
    },
    hint: {
      ru: 'Конь f6 отнимает все поля отступления и защищает h7.',
      mn: 'f6 морь бүх зугтах нүдийг хааж h7-г хамгаална.',
      en: 'The f6 knight seals the escape squares and defends h7.',
    },
    fen: '7k/8/5N2/8/8/8/7R/6K1 w - - 0 1',
    solutionSan: ['Rh7#'],
    expectCheckmate: true,
  },
  {
    id: 'puzzle-smothered-mate',
    rating: 1280,
    theme: { ru: 'Спёртый мат', mn: 'Багтарсан мад', en: 'Smothered Mate' },
    title: { ru: 'Мат одним конём', mn: 'Ганц морины мад', en: 'Smothered Finish' },
    prompt: {
      ru: 'Ход чёрных. Белый король окружён своими фигурами — поставьте мат в 1 ход.',
      mn: 'Харын нүүдэл. Цагаан ноён өөрийн дүрсдээ хаагдсан — 1 нүүдэлд мад.',
      en: 'Black to move. White’s king is completely boxed in — find the mate.',
    },
    hint: {
      ru: 'Конь может прыгнуть на f2 с неизбежным матом.',
      mn: 'Морь f2 руу үсэрч мад тавьж чадна.',
      en: 'A knight jumps to f2 to trap the king completely.',
    },
    fen: '7k/8/8/8/8/3n4/6PP/6RK b - - 0 1',
    solutionSan: ['Nf2#'],
    expectCheckmate: true,
  },
  {
    id: 'puzzle-skewer-rook',
    rating: 1050,
    theme: { ru: 'Сквозной удар', mn: 'Нэвт цохилт', en: 'Skewer' },
    title: { ru: 'Линейный удар по королю', mn: 'Ноён ба бэрсийг нэвт', en: 'Rook Skewer' },
    prompt: {
      ru: 'Ход белых. Выиграйте ферзя сквозным ударом по 8-й линии.',
      mn: 'Цагааны нүүдэл. 8-р эгнээнд нэвт цохилт хийж бэрсийг ав.',
      en: 'White to move. Force the king aside and win the queen behind it.',
    },
    hint: {
      ru: 'Король и ферзь стоят на одной горизонтали.',
      mn: 'Ноён болон бэрс нэг хэвтээ шугамд байна.',
      en: 'The king and queen share the exact same rank.',
    },
    fen: '4k2q/8/8/8/8/8/8/R5K1 w - - 0 1',
    solutionSan: ['Ra8+'],
  },
  {
    id: 'puzzle-ladder-mate',
    rating: 860,
    theme: { ru: 'Мат ладьёй', mn: 'Тэрэгний мад', en: 'Rook Mate' },
    title: { ru: 'Финал королём и ладьёй', mn: 'Ноён ба тэрэгний мад', en: 'King & Rook Finish' },
    prompt: {
      ru: 'Ход белых. Король g6 отрезает пути — поставьте мат в 1 ход.',
      mn: 'Цагааны нүүдэл. g6 ноён замыг хаасан — 1 нүүдэлд мад.',
      en: 'White to move. With your king sealing the 7th rank, deliver mate in 1.',
    },
    hint: {
      ru: 'Переведите ладью на 8-ю горизонталь.',
      mn: 'Тэргээ 8-р эгнээнд гарга.',
      en: 'Swing the rook onto the 8th rank.',
    },
    fen: '6k1/R7/6K1/8/8/8/8/7R w - - 0 1',
    solutionSan: ['Ra8#'],
    expectCheckmate: true,
  },
  {
    id: 'puzzle-fork-queen-rook',
    rating: 980,
    theme: { ru: 'Двойной удар', mn: 'Давхар цохилт', en: 'Double Attack' },
    title: { ru: 'Семейная вилка', mn: 'Гэр бүлийн сэрээ', en: 'Family Fork' },
    prompt: {
      ru: 'Ход белых. Нападите одновременно на короля и ладью ходом коня.',
      mn: 'Цагааны нүүдэл. Мориор ноён болон тэргийг зэрэг сэрээд.',
      en: 'White to move. Fork the Black king and rook with your knight.',
    },
    hint: {
      ru: 'Поле c7 атакует и e8, и a8.',
      mn: 'c7 нүднээс e8 болон a8-д зэрэг хүрнэ.',
      en: 'Check the geometry of the c7 square.',
    },
    fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1',
    solutionSan: ['Nc7+'],
  },
  {
    id: 'puzzle-deflection-backrank',
    rating: 1320,
    theme: { ru: 'Мат по 8-й линии', mn: 'Арын эгнээ', en: 'Back-Rank Tactics' },
    title: { ru: 'Прорыв по вертикали e', mn: 'e шугамын цөмрөлт', en: 'Breakthrough on the e-file' },
    prompt: {
      ru: 'Ход белых. У чёрной ладьи нет времени — найдите мат на 8-й линии.',
      mn: 'Цагааны нүүдэл. 8-р эгнээнд мад ол.',
      en: 'White to move. Punish the vulnerable back rank with checkmate.',
    },
    hint: {
      ru: 'Ладья e1 заходит на e8 при поддержке ферзя.',
      mn: 'e1 тэрэг e8 руу орно.',
      en: 'Invade e8 with your rook while the queen guards key squares.',
    },
    fen: '4r1k1/5ppp/8/8/8/8/5PPP/3QR1K1 w - - 0 1',
    solutionSan: ['Rxe8#'],
    expectCheckmate: true,
  },
  {
    id: 'puzzle-win-pinned-queen',
    rating: 1180,
    theme: { ru: 'Абсолютная связка', mn: 'Үнэмлэхүй уяа', en: 'Absolute Pin' },
    title: { ru: 'Удар по связанному ферзю', mn: 'Уяатай бэрсэнд цохилт', en: 'Winning the Pinned Queen' },
    prompt: {
      ru: 'Ход белых. Чёрный ферзь привязан к королю e8 — заберите его с шахом.',
      mn: 'Цагааны нүүдэл. Хар бэрс e8 ноёнтой уяатай байна — шахтай ав.',
      en: 'White to move. Capture the pinned Black queen with check.',
    },
    hint: {
      ru: 'Ладья e1 видит ферзя e7 и короля e8.',
      mn: 'e1 тэрэг e7 бэрс болон e8 ноёныг харж байна.',
      en: 'Look down the open e-file with your rook.',
    },
    fen: '4k3/4q3/8/8/8/8/8/4R1K1 w - - 0 1',
    solutionSan: ['Rxe7+'],
  },
  {
    id: 'puzzle-battery-mate',
    rating: 1090,
    theme: { ru: 'Батарея ферзь+слон', mn: 'Бэрс+тэмээний хослол', en: 'Queen & Bishop Battery' },
    title: { ru: 'Атака на h7', mn: 'h7 руу довтолгоо', en: 'Assault on h7' },
    prompt: {
      ru: 'Ход белых. Классический удар по короткой рокировке в 1 ход.',
      mn: 'Цагааны нүүдэл. Богино сэлгээ рүү 1 нүүдэлд мад.',
      en: 'White to move. Shatter the castled king with a classic battery mate.',
    },
    hint: {
      ru: 'Слон c2 поддерживает ферзя на поле h7.',
      mn: 'c2 тэмээ h7 дээрх бэрсийг хамгаална.',
      en: 'The bishop on c2 backs up the queen capturing on h7.',
    },
    fen: 'r4rk1/ppp2ppp/8/8/8/3Q4/PPB2PPP/6K1 w - - 0 1',
    solutionSan: ['Qxh7#'],
    expectCheckmate: true,
  },
  {
    id: 'puzzle-checkmate-f2',
    rating: 1150,
    theme: { ru: 'Мат за чёрных', mn: 'Хар талын мад', en: 'Black Mating Attack' },
    title: { ru: 'Удар по пункту f2', mn: 'f2 нүдний мад', en: 'F2 Weakness' },
    prompt: {
      ru: 'Ход чёрных. Накажите ослабленный королевский фланг белых матом в 1 ход.',
      mn: 'Харын нүүдэл. Суларсан f2 нүдэнд 1 нүүдэлд мад тавь.',
      en: 'Black to move. Punish the weakened kingside with mate in 1.',
    },
    hint: {
      ru: 'Слон c5 прикрывает поле f2.',
      mn: 'c5 тэмээ f2 нүдийг хамгаална.',
      en: 'The c5 bishop supports the queen capture on f2.',
    },
    fen: 'r1b1k2r/pppp1ppp/2n5/2b1p3/4P2q/3P1N2/PPPB1PPP/RN1QK2R b KQkq - 0 1',
    solutionSan: ['Qxf2#'],
    expectCheckmate: true,
  },
];
