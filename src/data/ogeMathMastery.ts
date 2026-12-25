export interface OgeLocalizedText {
  ru: string;
  mn: string;
  en: string;
}

export type OgeMathBlock = 'practical' | 'algebra' | 'geometry';
export type OgeAnswerType = 'numeric' | 'choice' | 'sequence' | 'rubric';

export type OgeDiagramSpec =
  | {
      kind: 'apartment_plan';
      cellMeters: number;
      highlightRoom: string;
    }
  | {
      kind: 'number_line';
      minVal: number;
      maxVal: number;
      pointVal: number;
      pointLabel: string;
    }
  | {
      kind: 'graph_choice';
      aSign: number; // +1 or -1 for parabola
      cSign: number; // +1 or -1 y-intercept
      variant: 'parabola' | 'line' | 'hyperbola';
    }
  | {
      kind: 'right_triangle';
      legA: number;
      legB: number;
      hypLabel: string;
      angleDeg?: number;
    }
  | {
      kind: 'circle_angle';
      centralDeg: number;
      findInscribed: boolean;
    }
  | {
      kind: 'trapezoid';
      topBase: number;
      bottomBase: number;
      height: number;
    }
  | {
      kind: 'grid_triangle';
      baseCells: number;
      heightCells: number;
    };

export interface OgeMathChoice {
  id: string;
  label: OgeLocalizedText;
}

export interface OgeMathTask {
  id: string;
  kimNumber: number; // 1..25
  part: 1 | 2;
  block: OgeMathBlock;
  points: 1 | 2;
  fipiCode: string;
  title: OgeLocalizedText;
  topic: OgeLocalizedText;
  statement: OgeLocalizedText;
  hint: OgeLocalizedText;
  trapWarning: OgeLocalizedText;
  answerType: OgeAnswerType;
  choices?: OgeMathChoice[];
  expectedAnswer: string;
  unit?: OgeLocalizedText;
  numericTolerance?: number;
  solutionSteps: OgeLocalizedText[];
  rubricCriteria?: OgeLocalizedText[]; // Part 2 (2 pts) FIPI grading rules
  diagram?: OgeDiagramSpec;
  hasGenerator?: boolean;
}

export interface OgeGradeSummary {
  totalPoints: number;
  maxPoints: 31;
  algebraPoints: number;
  geometryPoints: number;
  part2Points: number;
  grade: 2 | 3 | 4 | 5;
  geometryPassed: boolean;
  pointsToFive: number;
  geometryToPass: number;
}

export function computeOgeGrade(
  algebraPoints: number,
  geometryPoints: number,
  part2Points: number
): OgeGradeSummary {
  const alg = Math.max(0, Math.min(20, Math.round(algebraPoints)));
  const geo = Math.max(0, Math.min(11, Math.round(geometryPoints)));
  const totalPoints = Math.min(31, alg + geo);
  const geometryPassed = geo >= 2;
  let grade: 2 | 3 | 4 | 5 = 2;
  if (geometryPassed) {
    if (totalPoints >= 22) grade = 5;
    else if (totalPoints >= 15) grade = 4;
    else if (totalPoints >= 8) grade = 3;
    else grade = 2;
  }
  return {
    totalPoints,
    maxPoints: 31,
    algebraPoints: alg,
    geometryPoints: geo,
    part2Points: Math.max(0, Math.min(12, Math.round(part2Points))),
    grade,
    geometryPassed,
    pointsToFive: Math.max(0, 22 - totalPoints),
    geometryToPass: Math.max(0, 2 - geo),
  };
}

export function evaluateOgeAnswer(
  task: OgeMathTask,
  rawInput: string
): { isCorrect: boolean; normalizedExpected: string } {
  const normalizedExpected = task.expectedAnswer.trim().replace(/,/g, '.');
  const cleaned = rawInput.trim().replace(/\s+/g, '').replace(/,/g, '.');
  if (!cleaned) return { isCorrect: false, normalizedExpected: task.expectedAnswer };

  if (task.answerType === 'choice' || task.answerType === 'sequence') {
    const expClean = task.expectedAnswer.trim().replace(/\s+/g, '').replace(/,/g, '');
    const inpClean = cleaned.replace(/,/g, '').replace(/\./g, '');
    return {
      isCorrect: inpClean.toLowerCase() === expClean.toLowerCase(),
      normalizedExpected: task.expectedAnswer,
    };
  }

  if (task.answerType === 'numeric') {
    const expNum = Number(normalizedExpected);
    const inpNum = Number(cleaned);
    if (!Number.isFinite(expNum) || !Number.isFinite(inpNum)) {
      return {
        isCorrect: cleaned.toLowerCase() === normalizedExpected.toLowerCase(),
        normalizedExpected: task.expectedAnswer,
      };
    }
    const tol = task.numericTolerance ?? 1e-6;
    return {
      isCorrect: Math.abs(inpNum - expNum) <= tol,
      normalizedExpected: task.expectedAnswer,
    };
  }

  return {
    isCorrect: cleaned.toLowerCase() === normalizedExpected.toLowerCase(),
    normalizedExpected: task.expectedAnswer,
  };
}

export const OGE_MATH_TASKS: OgeMathTask[] = [
  // ==================== ПРАКТИЧЕСКИЕ ЗАДАЧИ №1–5 ====================
  {
    id: 'oge-m-1',
    kimNumber: 1,
    part: 1,
    block: 'practical',
    points: 1,
    fipiCode: 'ОГЭ №1 · План квартиры',
    title: { ru: 'Определение объектов на плане', mn: 'Төлөвлөгөөнөөс объект олох', en: 'Reading a Floor Plan' },
    topic: { ru: 'Практико-ориентированные задачи (план)', mn: 'Практик бодлого (төлөвлөгөө)', en: 'Practical plan reading' },
    statement: {
      ru: 'На плане квартиры (сторона одной клетки равна $0{,}4$ м) цифрами обозначены: `1` — коридор, `2` — гостиная, `3` — кухня, `4` — санузел. Запишите в ответ последовательность цифр для объектов в порядке: **кухня, санузел, гостиная, коридор** (без пробелов и запятых).',
      mn: 'Орон сууцны төлөвлөгөөнд (1 нүд нь $0{,}4$ м): `1` — коридор, `2` — зочны өрөө, `3` — гал тогоо, `4` — ариун цэврийн өрөө. **Гал тогоо, ариун цэврийн өрөө, зочны өрөө, коридор** дарааллаар цифрүүдийг зайгүй бич.',
      en: 'On the apartment plan (1 cell = $0.4$ m): `1` = hallway, `2` = living room, `3` = kitchen, `4` = bathroom. Enter the digits in order: **kitchen, bathroom, living room, hallway** (no spaces).',
    },
    hint: {
      ru: 'Внимательно сверяй порядок слов в вопросе с цифрами на схеме.',
      mn: 'Асуултын дарааллыг схем дээрх тоонуудтай тулгаж шалга.',
      en: 'Match each label carefully in the exact requested order.',
    },
    trapWarning: {
      ru: 'Ловушка ОГЭ: в бланк пишем **без пробелов и запятых** (`3421`), а не `3, 4, 2, 1`.',
      mn: 'ОГЭ урхи: хариуг зай, таслалгүй бичнэ (`3421`).',
      en: 'Exam trap: write digits with NO spaces or commas (`3421`).',
    },
    answerType: 'sequence',
    expectedAnswer: '3421',
    diagram: { kind: 'apartment_plan', cellMeters: 0.4, highlightRoom: '3' },
    solutionSteps: [
      { ru: 'Кухня обозначена цифрой `3`.', mn: 'Гал тогоо нь `3`.', en: 'Kitchen is `3`.' },
      { ru: 'Санузел — цифрой `4`.', mn: 'Ариун цэврийн өрөө нь `4`.', en: 'Bathroom is `4`.' },
      { ru: 'Гостиная — `2`, коридор — `1`. Ответ: **3421**.', mn: 'Зочны өрөө `2`, коридор `1`. Хариу: **3421**.', en: 'Living room `2`, hallway `1`. Answer: **3421**.' },
    ],
  },
  {
    id: 'oge-m-2',
    kimNumber: 2,
    part: 1,
    block: 'practical',
    points: 1,
    fipiCode: 'ОГЭ №2 · Упаковки плитки',
    title: { ru: 'Расчёт количества упаковок плитки', mn: 'Плитаны багцын тоо олох', en: 'Tile Pack Calculation' },
    topic: { ru: 'Площадь и округление с избытком', mn: 'Талбай ба илүүтэй тоймлох', en: 'Area and rounding up' },
    statement: {
      ru: 'Сторона одной клетки на плане равна $0{,}4$ м. Пол в санузле (комната `4`, размер $4 \\times 5$ клеток) выкладывают плиткой размером $40 \\times 40$ см. Плитка продаётся в упаковках по $6$ штук. Сколько упаковок плитки понадобится?',
      mn: 'Төлөвлөгөөний 1 нүд нь $0{,}4$ м. Ариун цэврийн өрөө (`4`, $4 \\times 5$ нүд) шалыг $40 \\times 40$ см плитагаар бүрнэ. Нэг багцад $6$ ширхэг плита бий. Хэдэн багц хэрэгтэй вэ?',
      en: 'One grid cell equals $0.4$ m. The bathroom (`4`, $4 \\times 5$ cells) is tiled with $40 \\times 40$ cm tiles sold in packs of $6$. How many packs are needed?',
    },
    hint: {
      ru: 'Переведи всё в метры: $40$ см $= 0{,}4$ м, значит 1 плитка ровно 1 клетка!',
      mn: 'Бүгдийг метрт шилжүүл: $40$ см $= 0{,}4$ м буюу 1 плита = 1 нүд!',
      en: '$40$ cm $= 0.4$ m, so exactly 1 tile covers 1 grid cell.',
    },
    trapWarning: {
      ru: 'Ловушка ОГЭ: всегда округляй упаковки **вверх** (неполную пачку не продадут!). $20 / 6 = 3{,}33 \\to 4$.',
      mn: 'ОГЭ урхи: багцын тоог үргэлж **дээш** тоймлоно. $20/6 = 3.33 \\to 4$.',
      en: 'Exam trap: ALWAYS round packs UP. $20/6 = 3.33 \\to 4$.',
    },
    answerType: 'numeric',
    expectedAnswer: '4',
    diagram: { kind: 'apartment_plan', cellMeters: 0.4, highlightRoom: '4' },
    solutionSteps: [
      { ru: 'Число клеток в санузле: $4 \\times 5 = 20$ клеток.', mn: 'Нийт нүд: $4 \\times 5 = 20$.', en: 'Total cells: $4 \\times 5 = 20$.' },
      { ru: 'Так как сторона плитки $0{,}4$ м равна стороне клетки, нужно $20$ плиток.', mn: '1 плита = 1 нүд тул $20$ плита хэрэгтэй.', en: 'Since $0.4$ m tile matches 1 cell, $20$ tiles are needed.' },
      { ru: 'Делим на $6$: $20 / 6 = 3$ (ост. $2$) $\\Rightarrow$ нужно **4** упаковки.', mn: '$20 / 6 = 3$ (үлд. $2$) $\\Rightarrow$ **4** багц.', en: '$20 / 6 = 3$ remainder $2 \\Rightarrow$ **4** packs.' },
    ],
  },
  {
    id: 'oge-m-3',
    kimNumber: 3,
    part: 1,
    block: 'practical',
    points: 1,
    fipiCode: 'ОГЭ №3 · Площадь в м²',
    title: { ru: 'Найдите площадь гостиной в м²', mn: 'Зочны өрөөний талбай (м²)', en: 'Living Room Area in m²' },
    topic: { ru: 'Масштаб и площадь прямоугольника', mn: 'Масштаб ба тэгш өнцөгтийн талбай', en: 'Scale and area' },
    statement: {
      ru: 'Сторона одной клетки равна $0{,}4$ м. Найдите площадь гостиной (объект `2`, прямоугольник $5 \\times 8$ клеток). Ответ дайте в квадратных метрах.',
      mn: 'Нэг нүдний тал нь $0{,}4$ м. Зочны өрөө (`2`, $5 \\times 8$ нүд) талбайг м²-аар ол.',
      en: 'Each cell side is $0.4$ m. Find the area of the living room (`2`, $5 \\times 8$ cells) in square meters.',
    },
    hint: {
      ru: 'Сначала найди площадь ОДНОЙ клетки: $0{,}4 \\cdot 0{,}4 = 0{,}16\\text{ м}^2$.',
      mn: 'Эхлээд 1 нүдний талбайг ол: $0{,}4 \\cdot 0{,}4 = 0{,}16\\text{ м}^2$.',
      en: 'Area of one cell is $0.4 \\cdot 0.4 = 0.16\\text{ m}^2$.',
    },
    trapWarning: {
      ru: 'Главная ошибка: умножают число клеток на $0{,}4$, а не на $0{,}4^2 = 0{,}16$!',
      mn: 'Хамгийн түгээмэл алдаа: $0{,}4$-өөр үржүүлэх ($0{,}16$-аар үржүүлэх ёстой!).',
      en: 'Common error: multiplying by $0.4$ instead of $0.4^2 = 0.16$!',
    },
    answerType: 'numeric',
    expectedAnswer: '6.4',
    unit: { ru: 'м²', mn: 'м²', en: 'm²' },
    diagram: { kind: 'apartment_plan', cellMeters: 0.4, highlightRoom: '2' },
    solutionSteps: [
      { ru: 'Длина гостиной: $8 \\cdot 0{,}4 = 3{,}2$ м. Ширина: $5 \\cdot 0{,}4 = 2$ м.', mn: 'Урт: $8 \\cdot 0{,}4 = 3{,}2$ м. Өргөн: $5 \\cdot 0{,}4 = 2$ м.', en: 'Length: $8 \\cdot 0.4 = 3.2$ m. Width: $5 \\cdot 0.4 = 2$ m.' },
      { ru: 'Площадь: $S = 3{,}2 \\cdot 2 = 6{,}4\\text{ м}^2$.', mn: 'Талбай: $S = 3{,}2 \\cdot 2 = 6{,}4\\text{ м}^2$.', en: 'Area: $S = 3.2 \\cdot 2 = 6.4\\text{ m}^2$.' },
    ],
  },
  {
    id: 'oge-m-4',
    kimNumber: 4,
    part: 1,
    block: 'practical',
    points: 1,
    fipiCode: 'ОГЭ №4 · Расстояние между точками',
    title: { ru: 'Кратчайшее расстояние (Пифагор)', mn: 'Хамгийн богино зай (Пифагор)', en: 'Shortest Distance' },
    topic: { ru: 'Расстояние между углами по клеткам', mn: 'Нүдээр зай олох', en: 'Distance on grid' },
    statement: {
      ru: 'Сторона одной клетки равна $0{,}4$ м. Найдите расстояние между противоположными углами коридора размером $6 \\times 8$ клеток. Ответ дайте в метрах.',
      mn: '1 нүдний тал нь $0{,}4$ м. $6 \\times 8$ нүд хэмжээтэй коридорын эсрэг булангуудын хоорондох зайг метрээр ол.',
      en: 'Each cell is $0.4$ m. Find the diagonal distance across a $6 \\times 8$ cell hallway in meters.',
    },
    hint: {
      ru: 'Египетский треугольник $6, 8, 10$! Потом умножь на $0{,}4$.',
      mn: 'Пифагорын гурвал $6, 8, 10$. Дараа нь $0{,}4$-өөр үржүүл.',
      en: 'Use the Pythagorean triple $6, 8, 10$, then multiply by $0.4$.',
    },
    trapWarning: {
      ru: 'Не забудь перевести ответ из **клеток** в **метры** ($10 \\cdot 0{,}4 = 4$).',
      mn: 'Хариуг нүднээс метрт шилжүүлэхээ бүү март.',
      en: 'Remember to convert from cells to meters.',
    },
    answerType: 'numeric',
    expectedAnswer: '4',
    unit: { ru: 'м', mn: 'м', en: 'm' },
    solutionSteps: [
      { ru: 'По теореме Пифагора в клетках: $d = \\sqrt{6^2 + 8^2} = \\sqrt{36 + 64} = 10$ клеток.', mn: '$d = \\sqrt{6^2 + 8^2} = 10$ нүд.', en: '$d = \\sqrt{6^2 + 8^2} = 10$ cells.' },
      { ru: 'В метрах: $10 \\cdot 0{,}4 = 4$ м.', mn: 'Метрээр: $10 \\cdot 0{,}4 = 4$ м.', en: 'In meters: $10 \\cdot 0.4 = 4$ m.' },
    ],
  },
  {
    id: 'oge-m-5',
    kimNumber: 5,
    part: 1,
    block: 'practical',
    points: 1,
    fipiCode: 'ОГЭ №5 · Выбор выгодного тарифа',
    title: { ru: 'Экономическая задача: срок окупаемости', mn: 'Ашигтай хувилбар сонгох', en: 'Cost & Payback Comparison' },
    topic: { ru: 'Сравнение затрат и выгода', mn: 'Зардлыг харьцуулах', en: 'Break-even analysis' },
    statement: {
      ru: 'Покупка и установка электропечи стоят $18\\,000$ руб., а расход в час — $20$ руб. Дровяная печь стоит $12\\,000$ руб., а расход в час — $35$ руб. Через сколько **часов** эксплуатации общая стоимость вариантов сравняется?',
      mn: 'Цахилгаан зуух $18\\,000$ руб (цагт $20$ руб). Модон зуух $12\\,000$ руб (цагт $35$ руб). Хэдэн цагийн дараа нийт зардал тэнцэх вэ?',
      en: 'An electric stove costs $18,000$ rub ($20$ rub/hr). A wood stove costs $12,000$ rub ($35$ rub/hr). After how many **hours** do total costs equalize?',
    },
    hint: {
      ru: 'Разницу в цене покупки раздели на разницу в расходе за 1 час.',
      mn: 'Үнийн зөрүүг цагийн зардлын зөрүүд хуваа.',
      en: 'Divide price difference by hourly cost difference.',
    },
    trapWarning: {
      ru: 'Ловушка: иногда спрашивают не «когда сравняется», а «на сколько часов дешевле». Читай вопрос до конца!',
      mn: 'Урхи: асуултыг дуустал нь унш — зөрүүг эсвэл нийт хугацааг асууж байгааг шалга.',
      en: 'Read the final sentence carefully to see if it asks for hours, difference, or total rubles.',
    },
    answerType: 'numeric',
    expectedAnswer: '400',
    solutionSteps: [
      { ru: 'Разница в покупке: $18\\,000 - 12\\,000 = 6\\,000$ руб.', mn: 'Үнийн зөрүү: $6\\,000$ руб.', en: 'Upfront difference: $6,000$ rub.' },
      { ru: 'Экономия в час: $35 - 20 = 15$ руб/ч.', mn: 'Цагийн хэмнэлт: $15$ руб/цаг.', en: 'Savings per hour: $15$ rub/hr.' },
      { ru: 'Время окупаемости: $6\\,000 / 15 = 400$ часов.', mn: 'Хугацаа: $6\\,000 / 15 = 400$ цаг.', en: 'Break-even time: $6,000 / 15 = 400$ hours.' },
    ],
  },

  // ==================== АЛГЕБРА №6–14 ====================
  {
    id: 'oge-m-6',
    kimNumber: 6,
    part: 1,
    block: 'algebra',
    points: 1,
    fipiCode: 'ОГЭ №6 · Дроби и десятичные',
    title: { ru: 'Действия с обыкновенными дробями', mn: 'Энгийн бутархайн үйлдэл', en: 'Fraction Arithmetic' },
    topic: { ru: 'Числа и вычисления', mn: 'Тоо ба тооцоолол', en: 'Numbers and computation' },
    statement: {
      ru: 'Найдите значение выражения $\\dfrac{3}{4} + \\dfrac{1}{2} \\cdot \\dfrac{5}{2}$. Ответ запишите в виде десятичной дроби.',
      mn: '$\\dfrac{3}{4} + \\dfrac{1}{2} \\cdot \\dfrac{5}{2}$ илэрхийллийн утгыг аравтын бутархайгаар ол.',
      en: 'Evaluate $\\dfrac{3}{4} + \\dfrac{1}{2} \\cdot \\dfrac{5}{2}$. Give the answer as a decimal.',
    },
    hint: {
      ru: 'Сначала умножение, потом сложение! Знаменатель 4 даёт точный десятичный ответ.',
      mn: 'Эхлээд үржүүлж, дараа нь нэм!',
      en: 'Multiply first, then add.',
    },
    trapWarning: {
      ru: 'В бланке ОГЭ нельзя писать обыкновенную дробь `8/4` или `5/2` — только **десятичную** или целое число!',
      mn: 'ОГЭ хариунд энгийн бутархай бичиж болохгүй — зөвхөн аравтын эсвэл бүхэл тоо!',
      en: 'Always convert fractions to decimal form.',
    },
    answerType: 'numeric',
    expectedAnswer: '2',
    hasGenerator: true,
    solutionSteps: [
      { ru: 'Умножение: $\\frac{1}{2} \\cdot \\frac{5}{2} = \\frac{5}{4}$.', mn: 'Үржвэр: $\\frac{5}{4}$.', en: 'Product: $\\frac{5}{4}$.' },
      { ru: 'Сложение: $\\frac{3}{4} + \\frac{5}{4} = \\frac{8}{4} = 2$.', mn: 'Нийлбэр: $\\frac{8}{4} = 2$.', en: 'Sum: $\\frac{8}{4} = 2$.' },
    ],
  },
  {
    id: 'oge-m-7',
    kimNumber: 7,
    part: 1,
    block: 'algebra',
    points: 1,
    fipiCode: 'ОГЭ №7 · Координатная прямая',
    title: { ru: 'Сравнение чисел на координатной прямой', mn: 'Тоон шулуун дээр харьцуулах', en: 'Number Line Inequalities' },
    topic: { ru: 'Числовые неравенства', mn: 'Тоон тэнцэтгэл биш', en: 'Inequalities' },
    statement: {
      ru: 'На координатной прямой отмечено число $a$ (см. рисунок). Какое из утверждений относительно этого числа является **верным**?',
      mn: 'Тоон шулуун дээр $a$ тоо тэмдэглэгдсэн. Дараах өгөгдлүүдээс аль нь **зөв** бэ?',
      en: 'Point $a$ is marked on the number line. Which statement is **true**?',
    },
    hint: {
      ru: 'Подставь вместо $a$ примерное число с рисунка (например, $a = 4{,}6$) и проверь все 4 варианта!',
      mn: 'Зурагнаас $a$-д ойролцоо тоо (жишээ нь $4{,}6$) орлуулж 4 хариуг шалга.',
      en: 'Plug in an approximate number (e.g. $a = 4.6$) and test each option.',
    },
    trapWarning: {
      ru: 'Читай, что просят: **верным** или **неверным**! На этом теряют балл каждый третий.',
      mn: 'Зөв эсвэл буруу гэж асуусныг сайтар шалга!',
      en: 'Watch out for "true" vs "false" in the prompt!',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: '$4 - a > 0$', mn: '$4 - a > 0$', en: '$4 - a > 0$' } },
      { id: '2', label: { ru: '$a - 5 > 0$', mn: '$a - 5 > 0$', en: '$a - 5 > 0$' } },
      { id: '3', label: { ru: '$a - 4 > 0$', mn: '$a - 4 > 0$', en: '$a - 4 > 0$' } },
      { id: '4', label: { ru: '$3 - a > 0$', mn: '$3 - a > 0$', en: '$3 - a > 0$' } },
    ],
    expectedAnswer: '3',
    diagram: { kind: 'number_line', minVal: 0, maxVal: 7, pointVal: 4.6, pointLabel: 'a' },
    hasGenerator: true,
    solutionSteps: [
      { ru: 'По рисунку $4 < a < 5$, возьмём $a \\approx 4{,}6$.', mn: 'Зургаар $4 < a < 5$, $a \\approx 4{,}6$ авъя.', en: 'From the diagram, $a \\approx 4.6$.' },
      { ru: 'Проверим вариант 3: $4{,}6 - 4 = 0{,}6 > 0$ — **верно**!', mn: '3-р хариу: $4{,}6 - 4 = 0{,}6 > 0$ — зөв!', en: 'Option 3: $4.6 - 4 = 0.6 > 0$ — true!' },
    ],
  },
  {
    id: 'oge-m-8',
    kimNumber: 8,
    part: 1,
    block: 'algebra',
    points: 1,
    fipiCode: 'ОГЭ №8 · Степени и корни',
    title: { ru: 'Упрощение выражений со степенями', mn: 'Зэрэг ба язгуурт илэрхийлэл', en: 'Powers and Radicals' },
    topic: { ru: 'Свойства степеней с целым показателем', mn: 'Зэргийн чанар', en: 'Laws of exponents' },
    statement: {
      ru: 'Найдите значение выражения $\\dfrac{a^7 \\cdot a^5}{a^9}$ при $a = 3$.',
      mn: '$a = 3$ үед $\\dfrac{a^7 \\cdot a^5}{a^9}$ илэрхийллийн утгыг ол.',
      en: 'Evaluate $\\dfrac{a^7 \\cdot a^5}{a^9}$ when $a = 3$.',
    },
    hint: {
      ru: 'При умножении показатели складываются, при делении — вычитаются.',
      mn: 'Үржихэд илтгэгчийг нэм, хуваахад хас.',
      en: 'Add exponents when multiplying, subtract when dividing.',
    },
    trapWarning: {
      ru: 'Не подставляй $a = 3$ сразу — сначала упрости степени! Иначе получишь гигантские числа.',
      mn: 'Шууд орлуулж болохгүй, эхлээд илтгэгчийг хялбарчил.',
      en: 'Always simplify exponents before substituting $a$.',
    },
    answerType: 'numeric',
    expectedAnswer: '27',
    hasGenerator: true,
    solutionSteps: [
      { ru: 'Числитель: $a^7 \\cdot a^5 = a^{7+5} = a^{12}$.', mn: 'Хүртвэр: $a^{12}$.', en: 'Numerator: $a^{12}$.' },
      { ru: 'Деление: $\\frac{a^{12}}{a^9} = a^{12-9} = a^3$.', mn: 'Хуваалт: $a^{12-9} = a^3$.', en: 'Quotient: $a^3$.' },
      { ru: 'Подстановка: $3^3 = 27$.', mn: 'Орлуулбал: $3^3 = 27$.', en: 'Evaluate: $3^3 = 27$.' },
    ],
  },
  {
    id: 'oge-m-9',
    kimNumber: 9,
    part: 1,
    block: 'algebra',
    points: 1,
    fipiCode: 'ОГЭ №9 · Квадратное уравнение',
    title: { ru: 'Решение квадратного уравнения', mn: 'Квадрат тэгшитгэл бодох', en: 'Solving Quadratics' },
    topic: { ru: 'Уравнения и выбор корня', mn: 'Тэгшитгэл ба язгуур сонгох', en: 'Quadratic roots' },
    statement: {
      ru: 'Решите уравнение $x^2 - 7x + 12 = 0$. Если уравнение имеет более одного корня, в ответ запишите **больший** из корней.',
      mn: '$x^2 - 7x + 12 = 0$ тэгшитгэлийг бод. Хоёроос олон язгууртай бол **их** язгуурыг бич.',
      en: 'Solve $x^2 - 7x + 12 = 0$. If there are two roots, enter the **larger** one.',
    },
    hint: {
      ru: 'Теорема Виета: $x_1 + x_2 = 7$, $x_1 \\cdot x_2 = 12$.',
      mn: 'Виетийн теорем: $x_1+x_2=7$, $x_1\\cdot x_2=12$.',
      en: 'Vieta: $x_1+x_2=7$, $x_1\\cdot x_2=12$.',
    },
    trapWarning: {
      ru: 'Ловушка: иногда просят **меньший**, а иногда **больший** корень. Перечитай условие!',
      mn: 'Их эсвэл бага язгуурыг асуусныг сайтар шалга!',
      en: 'Double-check whether the prompt asks for the larger or smaller root.',
    },
    answerType: 'numeric',
    expectedAnswer: '4',
    hasGenerator: true,
    solutionSteps: [
      { ru: 'Дискриминант: $D = 7^2 - 4 \\cdot 1 \\cdot 12 = 49 - 48 = 1$.', mn: '$D = 49 - 48 = 1$.', en: '$D = 49 - 48 = 1$.' },
      { ru: 'Корни: $x_1 = \\frac{7-1}{2} = 3$, $x_2 = \\frac{7+1}{2} = 4$.', mn: '$x_1 = 3,\\; x_2 = 4$.', en: '$x_1 = 3,\\; x_2 = 4$.' },
      { ru: 'Больший корень: **4**.', mn: 'Их язгуур: **4**.', en: 'Larger root: **4**.' },
    ],
  },
  {
    id: 'oge-m-10',
    kimNumber: 10,
    part: 1,
    block: 'algebra',
    points: 1,
    fipiCode: 'ОГЭ №10 · Вероятность',
    title: { ru: 'Классическая вероятность события', mn: 'Сонгодог магадлал', en: 'Basic Probability' },
    topic: { ru: 'Теория вероятностей', mn: 'Магадлалын онол', en: 'Probability' },
    statement: {
      ru: 'В фирме такси свободно $20$ машин: $4$ чёрные, $6$ жёлтых и $10$ зелёных. По вызову выехала одна из машин. Найдите вероятность того, что к заказчику приедет **жёлтое** такси.',
      mn: 'Таксины компанид $20$ машин байна: $4$ хар, $6$ шар, $10$ ногоон. Санамсаргүй 1 машин гарав. **Шар** такси ирэх магадлалыг ол.',
      en: 'A taxi fleet has $20$ free cars: $4$ black, $6$ yellow, $10$ green. Find the probability a **yellow** taxi arrives.',
    },
    hint: {
      ru: '$P = \\dfrac{\\text{благоприятные}}{\\text{всего}}$.',
      mn: '$P = \\dfrac{\\text{таатай}}{\\text{нийт}}$.',
      en: '$P = \\text{favorable} / \\text{total}$.',
    },
    trapWarning: {
      ru: 'Вероятность ВСЕГДА лежит от `0` до `1`. Если получил `3,33` — ты перевернул дробь!',
      mn: 'Магадлал үргэлж `0`-ээс `1`-ийн хооронд байна!',
      en: 'Probability is always between `0` and `1`.',
    },
    answerType: 'numeric',
    expectedAnswer: '0.3',
    hasGenerator: true,
    solutionSteps: [
      { ru: 'Благоприятные исходы (жёлтые машины): $m = 6$. Всего машин: $n = 20$.', mn: '$m = 6,\\; n = 20$.', en: '$m = 6,\\; n = 20$.' },
      { ru: '$P = \\frac{6}{20} = \\frac{3}{10} = 0{,}3$.', mn: '$P = 6/20 = 0{,}3$.', en: '$P = 6/20 = 0.3$.' },
    ],
  },
  {
    id: 'oge-m-11',
    kimNumber: 11,
    part: 1,
    block: 'algebra',
    points: 1,
    fipiCode: 'ОГЭ №11 · Графики функций',
    title: { ru: 'Знаки коэффициентов параболы $y = ax^2 + bx + c$', mn: 'Параболын коэффициентүүд', en: 'Parabola Coefficients' },
    topic: { ru: 'Функции и графики', mn: 'Функц ба график', en: 'Functions and graphs' },
    statement: {
      ru: 'По графику квадратичной функции $y = ax^2 + bx + c$ определите знаки коэффициентов **$a$** и **$c$**.',
      mn: '$y = ax^2 + bx + c$ параболын графикаас $a$ ба $c$ коэффициентийн тэмдгийг тодорхойл.',
      en: 'From the graph of $y = ax^2 + bx + c$, determine the signs of **$a$** and **$c$**.',
    },
    hint: {
      ru: 'Ветви вверх $\\Rightarrow a > 0$, вниз $\\Rightarrow a < 0$. Пересечение с осью $Oy$ выше нуля $\\Rightarrow c > 0$, ниже $\\Rightarrow c < 0$.',
      mn: 'Салаа дээш $\\Rightarrow a > 0$. $Oy$ тэнхлэгтэй огтлолцох цэг нь $c$.',
      en: 'Branches up means $a > 0$. The $y$-intercept gives the sign of $c$.',
    },
    trapWarning: {
      ru: 'Коэффициент $c$ — это точка пересечения с **вертикальной** осью $Oy$, а не с $Ox$!',
      mn: '$c$ нь $Oy$ тэнхлэгтэй огтлолцох цэг шүү!',
      en: '$c$ is the $y$-intercept, NOT an $x$-intercept.',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: '$a > 0,\\; c > 0$', mn: '$a > 0,\\; c > 0$', en: '$a > 0,\\; c > 0$' } },
      { id: '2', label: { ru: '$a > 0,\\; c < 0$', mn: '$a > 0,\\; c < 0$', en: '$a > 0,\\; c < 0$' } },
      { id: '3', label: { ru: '$a < 0,\\; c > 0$', mn: '$a < 0,\\; c > 0$', en: '$a < 0,\\; c > 0$' } },
      { id: '4', label: { ru: '$a < 0,\\; c < 0$', mn: '$a < 0,\\; c < 0$', en: '$a < 0,\\; c < 0$' } },
    ],
    expectedAnswer: '2',
    diagram: { kind: 'graph_choice', aSign: 1, cSign: -1, variant: 'parabola' },
    hasGenerator: true,
    solutionSteps: [
      { ru: 'Ветви параболы направлены **вверх** $\\Rightarrow a > 0$.', mn: 'Салаа дээш чиглэсэн $\\Rightarrow a > 0$.', en: 'Branches open upward $\\Rightarrow a > 0$.' },
      { ru: 'График пересекает ось $Oy$ **ниже** нуля $\\Rightarrow c < 0$. Ответ: **2**.', mn: '$Oy$ тэнхлэгийг тэгээс доош огтолсон $\\Rightarrow c < 0$. Хариу: **2**.', en: 'Crosses $y$-axis below $0 \\Rightarrow c < 0$. Answer: **2**.' },
    ],
  },
  {
    id: 'oge-m-12',
    kimNumber: 12,
    part: 1,
    block: 'algebra',
    points: 1,
    fipiCode: 'ОГЭ №12 · Расчёт по формуле',
    title: { ru: 'Выражение переменной из физической формулы', mn: 'Томьёоноос хувьсагч олох', en: 'Rearranging Formulas' },
    topic: { ru: 'Работа с формулами', mn: 'Томьёогоор бодох', en: 'Formula evaluation' },
    statement: {
      ru: 'Мощность постоянного тока вычисляется по формуле $P = I^2 R$. Пользуясь этой формулой, найдите сопротивление $R$ (в Омах), если $P = 180$ Вт и $I = 6$ А.',
      mn: '$P = I^2 R$ томьёоноос $P = 180$ Вт, $I = 6$ А үед эсэргүүцэл $R$-ийг ол.',
      en: 'Using $P = I^2 R$, find resistance $R$ when $P = 180$ W and $I = 6$ A.',
    },
    hint: {
      ru: 'Вырази $R$: $R = \\dfrac{P}{I^2}$.',
      mn: '$R = \\dfrac{P}{I^2}$ гэж илэрхийл.',
      en: 'Solve for $R = P / I^2$.',
    },
    trapWarning: {
      ru: 'Частая ошибка: забывают возвести $I$ в **квадрат**!',
      mn: '$I$-г квадрат зэрэгт дэвшүүлэхээ бүү март!',
      en: 'Do not forget to square $I$.',
    },
    answerType: 'numeric',
    expectedAnswer: '5',
    unit: { ru: 'Ом', mn: 'Ом', en: 'Ohm' },
    hasGenerator: true,
    solutionSteps: [
      { ru: 'Вычисляем $I^2 = 6^2 = 36$.', mn: '$I^2 = 36$.', en: '$I^2 = 36$.' },
      { ru: '$R = \\frac{180}{36} = 5$ Ом.', mn: '$R = 180 / 36 = 5$ Ом.', en: '$R = 180 / 36 = 5$ Ohm.' },
    ],
  },
  {
    id: 'oge-m-13',
    kimNumber: 13,
    part: 1,
    block: 'algebra',
    points: 1,
    fipiCode: 'ОГЭ №13 · Линейное неравенство',
    title: { ru: 'Решение неравенства и выбор промежутка', mn: 'Шугаман тэнцэтгэл биш', en: 'Linear Inequalities' },
    topic: { ru: 'Неравенства и числовые промежутки', mn: 'Тэнцэтгэл биш ба завсар', en: 'Inequality intervals' },
    statement: {
      ru: 'Укажите решение неравенства $5x - 3(2x - 1) \\ge 7$.',
      mn: '$5x - 3(2x - 1) \\ge 7$ тэнцэтгэл бишийн шийдийг ол.',
      en: 'Solve the inequality $5x - 3(2x - 1) \\ge 7$.',
    },
    hint: {
      ru: 'Раскрой скобки и **поменяй знак неравенства** при делении на отрицательное число!',
      mn: 'Сөрөг тоонд хуваахад тэнцэтгэл бишийн тэмдэг **эсрэгээр** эргэнэ!',
      en: 'Flip the inequality sign when dividing by a negative number!',
    },
    trapWarning: {
      ru: 'Топ-1 ошибка на ОГЭ №13: забывают развернуть знак $\\ge$ на $\\le$ при делении на $-1$.',
      mn: 'Хамгийн том алдаа: сөрөг тоонд хуваахад тэмдгээ эргүүлэхээ мартах.',
      en: 'Top exam mistake: forgetting to flip $\\ge$ to $\\le$.',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: '$x \\ge -4$', mn: '$x \\ge -4$', en: '$x \\ge -4$' } },
      { id: '2', label: { ru: '$x \\le -4$', mn: '$x \\le -4$', en: '$x \\le -4$' } },
      { id: '3', label: { ru: '$x \\le 4$', mn: '$x \\le 4$', en: '$x \\le 4$' } },
      { id: '4', label: { ru: '$x \\ge 4$', mn: '$x \\ge 4$', en: '$x \\ge 4$' } },
    ],
    expectedAnswer: '2',
    hasGenerator: true,
    solutionSteps: [
      { ru: 'Раскроем скобки: $5x - 6x + 3 \\ge 7$.', mn: 'Хаалт задлавал: $5x - 6x + 3 \\ge 7$.', en: 'Expand: $5x - 6x + 3 \\ge 7$.' },
      { ru: 'Упростим: $-x \\ge 4$.', mn: 'Хялбарчилбал: $-x \\ge 4$.', en: 'Simplify: $-x \\ge 4$.' },
      { ru: 'Делим на $-1$ (меняем знак!): $x \\le -4$. Ответ: **2**.', mn: '$-1$-д хуваахад (тэмдэг эргэнэ!): $x \\le -4$. Хариу: **2**.', en: 'Divide by $-1$ (flip sign!): $x \\le -4$. Answer: **2**.' },
    ],
  },
  {
    id: 'oge-m-14',
    kimNumber: 14,
    part: 1,
    block: 'algebra',
    points: 1,
    fipiCode: 'ОГЭ №14 · Арифметическая прогрессия',
    title: { ru: 'Задача на арифметическую прогрессию', mn: 'Арифметик прогресс', en: 'Arithmetic Progression' },
    topic: { ru: 'Числовые последовательности', mn: 'Дараалал ба прогресс', en: 'Sequences and series' },
    statement: {
      ru: 'В амфитеатре $12$ рядов. В первом ряду $18$ мест, а в каждом следующем на $2$ места больше, чем в предыдущем. Сколько мест в **12-м** ряду?',
      mn: 'Амфитеатрт $12$ эгнээ бий. 1-р эгнээнд $18$ суудалтай ба дараагийн эгнээ бүрд $2$-оор илүү. **12-р** эгнээнд хэдэн суудалтай вэ?',
      en: 'An amphitheater has $12$ rows. Row 1 has $18$ seats and each next row adds $2$ seats. How many seats are in row **12**?',
    },
    hint: {
      ru: 'Формула $n$-го члена (она БУДЕТ в справочнике ОГЭ!): $a_n = a_1 + d(n - 1)$.',
      mn: 'Томьёо: $a_n = a_1 + d(n - 1)$.',
      en: 'Formula: $a_n = a_1 + d(n - 1)$.',
    },
    trapWarning: {
      ru: 'В формуле стоит $(n - 1) = 11$, а НЕ $12$!',
      mn: 'Томьёонд $(n-1) = 11$ гэж орно, $12$ биш!',
      en: 'Use $n - 1 = 11$, NOT $12$!',
    },
    answerType: 'numeric',
    expectedAnswer: '40',
    hasGenerator: true,
    solutionSteps: [
      { ru: '$a_1 = 18$, $d = 2$, $n = 12$.', mn: '$a_1 = 18, d = 2, n = 12$.', en: '$a_1 = 18, d = 2, n = 12$.' },
      { ru: '$a_{12} = 18 + 2 \\cdot (12 - 1) = 18 + 22 = 40$.', mn: '$a_{12} = 18 + 22 = 40$.', en: '$a_{12} = 18 + 22 = 40$.' },
    ],
  },

  // ==================== ГЕОМЕТРИЯ ЧАСТЬ 1: №15–19 (ПОРОГ >= 2 БАЛЛА!) ====================
  {
    id: 'oge-m-15',
    kimNumber: 15,
    part: 1,
    block: 'geometry',
    points: 1,
    fipiCode: 'ОГЭ №15 · Прямоугольный треугольник',
    title: { ru: 'Теорема Пифагора и элементы треугольника', mn: 'Тэгш өнцөгт гурвалжин (Пифагор)', en: 'Right Triangle & Pythagoras' },
    topic: { ru: 'Треугольники (Геометрия!)', mn: 'Гурвалжин (Геометр!)', en: 'Triangles (Geometry!)' },
    statement: {
      ru: 'В прямоугольном треугольнике $ABC$ катеты равны $a = 9$ и $b = 12$. Найдите гипотенузу $c$.',
      mn: '$ABC$ тэгш өнцөгт гурвалжны катетууд $a = 9$, $b = 12$. Гипотенуз $c$-г ол.',
      en: 'In right triangle $ABC$, legs are $a = 9$ and $b = 12$. Find hypotenuse $c$.',
    },
    hint: {
      ru: '$c^2 = a^2 + b^2$ (или заметь египетский треугольник $3, 4, 5$, умноженный на $3$).',
      mn: '$c^2 = a^2 + b^2$.',
      en: '$c^2 = a^2 + b^2$.',
    },
    trapWarning: {
      ru: 'Не забудь извлечь квадратный корень в конце ($225 \\to 15$)! И помни: для зачёта по ОГЭ нужно минимум **2 балла по геометрии**!',
      mn: 'Төгсгөлд нь язгуур авахаа бүү март ($225 \\to 15$)!',
      en: 'Remember to take the square root at the end!',
    },
    answerType: 'numeric',
    expectedAnswer: '15',
    diagram: { kind: 'right_triangle', legA: 9, legB: 12, hypLabel: 'c = ?' },
    hasGenerator: true,
    solutionSteps: [
      { ru: '$c^2 = 9^2 + 12^2 = 81 + 144 = 225$.', mn: '$c^2 = 81 + 144 = 225$.', en: '$c^2 = 81 + 144 = 225$.' },
      { ru: '$c = \\sqrt{225} = 15$.', mn: '$c = \\sqrt{225} = 15$.', en: '$c = \\sqrt{225} = 15$.' },
    ],
  },
  {
    id: 'oge-m-16',
    kimNumber: 16,
    part: 1,
    block: 'geometry',
    points: 1,
    fipiCode: 'ОГЭ №16 · Окружность и углы',
    title: { ru: 'Вписанный и центральный углы', mn: 'Тойрог ба өнцгүүд', en: 'Inscribed & Central Angles' },
    topic: { ru: 'Окружность (Геометрия!)', mn: 'Тойрог (Геометр!)', en: 'Circles (Geometry!)' },
    statement: {
      ru: 'Центральный угол $AOB$ опирается на дугу $AB$ и равен $116^\\circ$. Найдите **вписанный** угол $ACB$, опирающийся на ту же дугу (в градусах).',
      mn: '$AB$ нуман дээр тулсан төв өнцөг $AOB = 116^\\circ$. Мөн тэр нуман дээр тулсан багтсан өнцөг $ACB$-г ол.',
      en: 'Central angle $AOB = 116^\\circ$ subtends arc $AB$. Find the **inscribed** angle $ACB$ on the same arc.',
    },
    hint: {
      ru: 'Вписанный угол равен **половине** центрального угла, опирающегося на ту же дугу.',
      mn: 'Багтсан өнцөг нь төв өнцгийн хагастай тэнцүү.',
      en: 'Inscribed angle equals half the central angle.',
    },
    trapWarning: {
      ru: 'Не перепутай: вписанный **делим на 2**, центральный **умножаем на 2**!',
      mn: 'Багтсаныг олоход 2-д хуваана, төв өнцгийг олоход 2-оор үржүүлнэ!',
      en: 'Divide by 2 for inscribed; multiply by 2 for central.',
    },
    answerType: 'numeric',
    expectedAnswer: '58',
    unit: { ru: '°', mn: '°', en: '°' },
    diagram: { kind: 'circle_angle', centralDeg: 116, findInscribed: true },
    hasGenerator: true,
    solutionSteps: [
      { ru: '$\\angle ACB = \\frac{1}{2} \\angle AOB$.', mn: '$\\angle ACB = \\frac{1}{2} \\angle AOB$.', en: '$\\angle ACB = \\frac{1}{2} \\angle AOB$.' },
      { ru: '$\\angle ACB = \\frac{116^\\circ}{2} = 58^\\circ$.', mn: '$\\angle ACB = 116^\\circ / 2 = 58^\\circ$.', en: '$\\angle ACB = 58^\\circ$.' },
    ],
  },
  {
    id: 'oge-m-17',
    kimNumber: 17,
    part: 1,
    block: 'geometry',
    points: 1,
    fipiCode: 'ОГЭ №17 · Площадь трапеции',
    title: { ru: 'Площадь трапеции по основаниям и высоте', mn: 'Трапецын талбай', en: 'Area of a Trapezoid' },
    topic: { ru: 'Четырёхугольники (Геометрия!)', mn: 'Дөрвөн өнцөгт (Геометр!)', en: 'Quadrilaterals (Geometry!)' },
    statement: {
      ru: 'Основания трапеции равны $a = 6$ и $b = 14$, а высота равна $h = 5$. Найдите площадь этой трапеции.',
      mn: 'Трапецын сууриуд $a = 6$, $b = 14$, өндөр $h = 5$. Талбайг ол.',
      en: 'A trapezoid has bases $a = 6$, $b = 14$ and height $h = 5$. Find its area.',
    },
    hint: {
      ru: 'Формула (есть в справочнике ОГЭ!): $S = \\dfrac{a + b}{2} \\cdot h$.',
      mn: '$S = \\dfrac{a + b}{2} \\cdot h$.',
      en: '$S = \\frac{a+b}{2} \\cdot h$.',
    },
    trapWarning: {
      ru: 'Частая ошибка: забывают **разделить сумму оснований на 2**!',
      mn: 'Сууриудын нийлбэрийг 2-д хуваахаа бүү март!',
      en: 'Remember to divide $(a+b)$ by $2$!',
    },
    answerType: 'numeric',
    expectedAnswer: '50',
    diagram: { kind: 'trapezoid', topBase: 6, bottomBase: 14, height: 5 },
    hasGenerator: true,
    solutionSteps: [
      { ru: 'Полусумма оснований: $\\frac{6 + 14}{2} = 10$.', mn: 'Сууриудын дундаж: $\\frac{6 + 14}{2} = 10$.', en: 'Average base: $(6+14)/2 = 10$.' },
      { ru: 'Площадь: $S = 10 \\cdot 5 = 50$.', mn: 'Талбай: $S = 10 \\cdot 5 = 50$.', en: 'Area: $10 \\cdot 5 = 50$.' },
    ],
  },
  {
    id: 'oge-m-18',
    kimNumber: 18,
    part: 1,
    block: 'geometry',
    points: 1,
    fipiCode: 'ОГЭ №18 · Фигура на клетчатой бумаге',
    title: { ru: 'Площадь треугольника на клетках 1×1', mn: 'Торт цаасан дээрх гурвалжны талбай', en: 'Lattice Grid Triangle Area' },
    topic: { ru: 'Задачи на клетчатой бумаге (халявный балл!)', mn: 'Торт цаас (хамгийн амар оноо!)', en: 'Grid geometry (easy point!)' },
    statement: {
      ru: 'На клетчатой бумаге с размером клетки $1 \\times 1$ изображён треугольник. Найдите его площадь.',
      mn: '$1 \\times 1$ нүдтэй торт цаасан дээр гурвалжин дүрслэгдсэн. Түүний талбайг ол.',
      en: 'A triangle is drawn on a $1 \\times 1$ grid. Find its area.',
    },
    hint: {
      ru: 'Самый лёгкий балл по геометрии на ОГЭ: просто посчитай основание $a$ и высоту $h$ по клеткам: $S = \\frac{1}{2} a h$.',
      mn: 'Суурь $a$, өндөр $h$-ийг тоол: $S = \\frac{1}{2} a h$.',
      en: 'Count base and height in grid cells: $S = \\frac{1}{2} a h$.',
    },
    trapWarning: {
      ru: 'Не забудь коэффициент $\\frac{1}{2}$! Без него получишь площадь параллелограмма.',
      mn: '$\\frac{1}{2}$-ийг бүү март!',
      en: 'Remember the factor $\\frac{1}{2}$.',
    },
    answerType: 'numeric',
    expectedAnswer: '12',
    diagram: { kind: 'grid_triangle', baseCells: 6, heightCells: 4 },
    hasGenerator: true,
    solutionSteps: [
      { ru: 'По клеткам основание $a = 6$, высота $h = 4$.', mn: '$a = 6,\\; h = 4$.', en: '$a = 6,\\; h = 4$.' },
      { ru: '$S = \\frac{1}{2} \\cdot 6 \\cdot 4 = 12$.', mn: '$S = \\frac{1}{2} \\cdot 6 \\cdot 4 = 12$.', en: '$S = \\frac{1}{2} \\cdot 6 \\cdot 4 = 12$.' },
    ],
  },
  {
    id: 'oge-m-19',
    kimNumber: 19,
    part: 1,
    block: 'geometry',
    points: 1,
    fipiCode: 'ОГЭ №19 · Верные утверждения',
    title: { ru: 'Анализ геометрических высказываний', mn: 'Геометрийн зөв өгүүлбэр олох', en: 'Geometry True/False Statements' },
    topic: { ru: 'Теория геометрии (обязательный балл!)', mn: 'Геометрийн онол', en: 'Geometry theory' },
    statement: {
      ru: 'Какое из следующих утверждений **верно**? (Введите номер `1`, `2` или `3`.)\n\n1) Сумма углов любого треугольника равна $360^\\circ$.\n2) Диагонали ромба перпендикулярны.\n3) Через точку, не лежащую на прямой, можно провести две прямые, параллельные данной.',
      mn: 'Дараах өгүүлбэрүүдээс аль нь **зөв** бэ? (`1`, `2` эсвэл `3`)\n\n1) Аливаа гурвалжны дотоод өнцгүүдийн нийлбэр $360^\\circ$.\n2) Ромбын диагональууд перпендикуляр.\n3) Шулуун дээр оршихгүй цэгээр түүнтэй параллель 2 шулуун татаж болно.',
      en: 'Which statement is **true**? (Enter `1`, `2`, or `3`.)\n\n1) The angles of any triangle sum to $360^\\circ$.\n2) Diagonals of a rhombus are perpendicular.\n3) Two distinct parallel lines pass through a point outside a given line.',
    },
    hint: {
      ru: 'Нарисуй контрпример на черновике: у ромба диагонали всегда под $90^\\circ$!',
      mn: 'Эсрэг жишээ зурж шалга: ромбын диагональууд $90^\\circ$ өнцгөөр огтлолцоно!',
      en: 'Test each statement with a quick sketch.',
    },
    trapWarning: {
      ru: 'Обращай внимание на форму единственного/множественного числа: «утверждение **верно**» (один ответ!) или «утверждения **верны**» (часто два!).',
      mn: 'Нэг эсвэл хэд хэдэн зөв хариу асуусныг сайтар унш!',
      en: 'Check singular ("is true") vs plural ("are true").',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: 'Утверждение 1', mn: 'Өгүүлбэр 1', en: 'Statement 1' } },
      { id: '2', label: { ru: 'Утверждение 2', mn: 'Өгүүлбэр 2', en: 'Statement 2' } },
      { id: '3', label: { ru: 'Утверждение 3', mn: 'Өгүүлбэр 3', en: 'Statement 3' } },
    ],
    expectedAnswer: '2',
    solutionSteps: [
      { ru: '1) Ложно: сумма углов треугольника равна $180^\\circ$ (а $360^\\circ$ — у четырёхугольника).', mn: '1) Худал: $180^\\circ$.', en: '1) False: triangles sum to $180^\\circ$.' },
      { ru: '2) **Верно**: диагонали ромба перпендикулярны и делят его углы пополам.', mn: '2) **Зөв**: ромбын диагональууд перпендикуляр.', en: '2) **True**: rhombus diagonals intersect at $90^\\circ$.' },
      { ru: '3) Ложно: по аксиоме Евклида — только **одну** параллельную прямую.', mn: '3) Худал: зөвхөн 1 параллель шулуун.', en: '3) False: only ONE parallel line exists.' },
    ],
  },

  // ==================== ЧАСТЬ 2: №20–25 (ПО 2 БАЛЛА — КЛЮЧ К ОЦЕНКЕ «5»!) ====================
  {
    id: 'oge-m-20',
    kimNumber: 20,
    part: 2,
    block: 'algebra',
    points: 2,
    fipiCode: 'ОГЭ №20 · Часть 2 (2 балла!)',
    title: { ru: 'Уравнение 4-й степени (биквадратное)', mn: 'Биквадрат тэгшитгэл (2 оноо)', en: 'Biquadratic Equation (2 pts)' },
    topic: { ru: 'Алгебраические уравнения повышенной сложности', mn: 'Алгебрийн хүнд тэгшитгэл', en: 'Advanced algebra equations' },
    statement: {
      ru: 'Решите уравнение $x^4 - 13x^2 + 36 = 0$. *(Для быстрой самопроверки введите **наибольший** корень; на экзамене нужно расписать ВСЕ 4 корня!)*',
      mn: '$x^4 - 13x^2 + 36 = 0$ тэгшитгэлийг бод. *(Хариу шалгахад хамгийн их язгуурыг бич; шалгалтад 4 язгуурыг бүгдийг нь бичнэ!)*',
      en: 'Solve $x^4 - 13x^2 + 36 = 0$. *(Enter the **largest** root to check; show all 4 roots on the exam!)*',
    },
    hint: {
      ru: 'Сделай замену $t = x^2$ ($t \\ge 0$) и реши квадратное уравнение $t^2 - 13t + 36 = 0$.',
      mn: '$t = x^2 \\ge 0$ орлуулга хий!',
      en: 'Substitute $t = x^2 \\ge 0$.',
    },
    trapWarning: {
      ru: 'Ловушка Части 2: не потеряй **отрицательные** корни ($\\pm 2$ и $\\pm 3$)! Потеря одного знака минус = `0` баллов из 2!',
      mn: '2-р хэсгийн урхи: сөрөг язгууруудыг ($\\pm 2, \\pm 3$) бүү хая!',
      en: 'Part 2 trap: include both positive AND negative roots!',
    },
    answerType: 'numeric',
    expectedAnswer: '3',
    hasGenerator: true,
    solutionSteps: [
      { ru: 'Замена $t = x^2 \\ge 0$: $t^2 - 13t + 36 = 0$.', mn: '$t^2 - 13t + 36 = 0$.', en: '$t^2 - 13t + 36 = 0$.' },
      { ru: 'По Виета: $t_1 = 4$, $t_2 = 9$ (оба $\\ge 0$, подходят!).', mn: '$t_1 = 4,\\; t_2 = 9$.', en: '$t_1 = 4,\\; t_2 = 9$.' },
      { ru: 'Обратная замена: $x^2 = 4 \\Rightarrow x = \\pm 2$; $x^2 = 9 \\Rightarrow x = \\pm 3$. Ответ: $-3;\\; -2;\\; 2;\\; 3$.', mn: '$x = -3; -2; 2; 3$.', en: 'Full answer: $-3, -2, 2, 3$.' },
    ],
    rubricCriteria: [
      { ru: '2 балла: получены все 4 корня (-3, -2, 2, 3), обоснованный ход решения.', mn: '2 оноо: 4 язгуур бүгд зөв.', en: '2 pts: all 4 roots obtained with justification.' },
      { ru: '1 балл: ход верный, но допущена одна вычислительная ошибка (не потеря корня!).', mn: '1 оноо: нэг жижиг тооцооны алдаа.', en: '1 pt: valid method with one arithmetic slip.' },
      { ru: '0 баллов: потеряны отрицательные корни или нет решения.', mn: '0 оноо: сөрөг язгуурыг алдсан.', en: '0 pts: missing negative roots or no work.' },
    ],
  },
  {
    id: 'oge-m-21',
    kimNumber: 21,
    part: 2,
    block: 'algebra',
    points: 2,
    fipiCode: 'ОГЭ №21 · Часть 2 (2 балла!)',
    title: { ru: 'Текстовая задача на движение по воде', mn: 'Усны хөдөлгөөний бодлого (2 оноо)', en: 'Boat & Current Word Problem (2 pts)' },
    topic: { ru: 'Текстовые задачи (самый понятный путь к «5»!)', mn: 'Өгүүлбэртэй бодлого', en: 'Word problems' },
    statement: {
      ru: 'Моторная лодка прошла $24$ км по течению реки и вернулась обратно, затратив на весь путь $5$ часов. Скорость течения равна $2$ км/ч. Найдите собственную скорость лодки (в км/ч).',
      mn: 'Завь урсгал дагуу $24$ км яваад буцаж ирэхдээ нийт $5$ цаг зарцуулав. Урсгалын хурд $2$ км/ц. Завины өөрийн хурдыг ол.',
      en: 'A boat travels $24$ km downstream and returns in $5$ hours total. Current speed is $2$ km/h. Find the boat’s speed in still water (km/h).',
    },
    hint: {
      ru: 'Пусть $x$ км/ч — скорость лодки ($x > 2$). Тогда $\\dfrac{24}{x+2} + \\dfrac{24}{x-2} = 5$.',
      mn: '$x > 2$ гэвэл $\\dfrac{24}{x+2} + \\dfrac{24}{x-2} = 5$.',
      en: 'Let $x > 2$ be boat speed: $\\frac{24}{x+2} + \\frac{24}{x-2} = 5$.',
    },
    trapWarning: {
      ru: 'Обязательно пиши в решении **ОДЗ ($x > 2$)** и проверяй, что отрицательный корень отбрасывается по смыслу задачи!',
      mn: 'Заавал $x > 2$ нөхцөл бичээд сөрөг язгуурыг хаяна.',
      en: 'Explicitly state domain $x > 2$ and reject the negative root!',
    },
    answerType: 'numeric',
    expectedAnswer: '10',
    unit: { ru: 'км/ч', mn: 'км/ц', en: 'km/h' },
    hasGenerator: true,
    solutionSteps: [
      { ru: 'Составим уравнение: $\\frac{24}{x+2} + \\frac{24}{x-2} = 5$, где $x > 2$.', mn: '$\\frac{24}{x+2} + \\frac{24}{x-2} = 5, x>2$.', en: 'Equation: $\\frac{24}{x+2} + \\frac{24}{x-2} = 5, x>2$.' },
      { ru: 'Умножаем на $(x^2 - 4)$: $24(x-2) + 24(x+2) = 5(x^2 - 4) \\Rightarrow 5x^2 - 48x - 20 = 0$.', mn: '$5x^2 - 48x - 20 = 0$.', en: 'Simplifies to $5x^2 - 48x - 20 = 0$.' },
      { ru: 'Дискриминант $D = 48^2 + 400 = 2704 = 52^2 \\Rightarrow x = \\frac{48+52}{10} = 10$ км/ч ($x_2 = -0{,}4 < 0$ не подходит).', mn: '$D = 2704 = 52^2 \\Rightarrow x = 10$ км/ц.', en: '$D = 52^2 \\Rightarrow x = 10$ km/h.' },
    ],
    rubricCriteria: [
      { ru: '2 балла: таблица/уравнение, ОДЗ $x > 2$, оба корня и отбор положительного.', mn: '2 оноо: тэгшитгэл, ОДЗ, зөв шийд.', en: '2 pts: full setup, domain, both roots, proper rejection.' },
      { ru: '1 балл: верное уравнение, но арифметическая ошибка.', mn: '1 оноо: тэгшитгэл зөв, тооцооны алдаатай.', en: '1 pt: correct equation, minor arithmetic slip.' },
    ],
  },
  {
    id: 'oge-m-22',
    kimNumber: 22,
    part: 2,
    block: 'algebra',
    points: 2,
    fipiCode: 'ОГЭ №22 · Часть 2 (2 балла!)',
    title: { ru: 'Парабола с выколотой точкой и прямая $y = m$', mn: 'График ба $y = m$ шулуун (2 оноо)', en: 'Graph & Horizontal Line (2 pts)' },
    topic: { ru: 'Графики функций с параметром', mn: 'Параметртэй график', en: 'Graphs with parameter' },
    statement: {
      ru: 'Функция $y = \\dfrac{x^2 - 4}{x - 2}$ приводится к прямой $y = x + 2$ с выколотой точкой при $x = 2$. При каком значении $m$ горизонтальная прямая $y = m$ **не имеет** с графиком общих точек?',
      mn: '$y = \\dfrac{x^2 - 4}{x - 2}$ функц нь $x = 2$ дээр тасархай цэгтэй $y = x + 2$ шулуун болно. Ямар $m$-ийн утганд $y = m$ шулуун графиктай огтлолцохгүй вэ?',
      en: '$y = \\frac{x^2 - 4}{x - 2}$ simplifies to $y = x + 2$ with a hole at $x = 2$. For what value of $m$ does $y = m$ have NO intersections?',
    },
    hint: {
      ru: 'Подставь выколотый $x = 2$ в упрощённую формулу $y = x + 2$.',
      mn: '$x = 2$-ыг $y = x + 2$ томьёонд орлуул.',
      en: 'Plug the hole $x = 2$ into $y = x + 2$.',
    },
    trapWarning: {
      ru: 'На экзамене обязательно **выколи точку на чертеже** пустым кружочком и укажи ОДЗ $x \\ne 2$, иначе снимут 2 балла!',
      mn: 'Зураг дээр хоосон цэг зурж $x \\ne 2$ гэж заавал бич.',
      en: 'Always mark the removable discontinuity as an open circle and write $x \\ne 2$.',
    },
    answerType: 'numeric',
    expectedAnswer: '4',
    solutionSteps: [
      { ru: 'ОДЗ: $x - 2 \\ne 0 \\Rightarrow x \\ne 2$.', mn: 'ОДЗ: $x \\ne 2$.', en: 'Domain: $x \\ne 2$.' },
      { ru: 'Упрощаем: $\\frac{(x-2)(x+2)}{x-2} = x + 2$ при $x \\ne 2$.', mn: '$y = x + 2, x \\ne 2$.', en: '$y = x + 2$ for $x \\ne 2$.' },
      { ru: 'Координата $y$ выколотой точки: $y(2) = 2 + 2 = 4 \\Rightarrow m = 4$.', mn: '$m = 2 + 2 = 4$.', en: 'Hole is at $(2, 4)$, so $m = 4$.' },
    ],
    rubricCriteria: [
      { ru: '2 балла: ОДЗ, чистый чертёж с выколотой точкой, верный ответ $m = 4$.', mn: '2 оноо: ОДЗ, график, зөв хариу.', en: '2 pts: domain, clean graph with hole, correct $m$.' },
    ],
  },
  {
    id: 'oge-m-23',
    kimNumber: 23,
    part: 2,
    block: 'geometry',
    points: 2,
    fipiCode: 'ОГЭ №23 · Часть 2 (2 балла!)',
    title: { ru: 'Геометрическая задача на вычисление', mn: 'Геометрийн бодлого (2 оноо)', en: 'Geometry Computation (2 pts)' },
    topic: { ru: 'Биссектрисы и подобные треугольники (Геометрия!)', mn: 'Биссектрис ба төсөөтэй гурвалжин', en: 'Bisectors & similarity (Geometry!)' },
    statement: {
      ru: 'В прямоугольном треугольнике $ABC$ с прямым углом $C$ катеты равны $AC = 6$, $BC = 8$. Найдите **высоту $CH$**, проведённую к гипотенузе $AB$.',
      mn: '$C = 90^\\circ$ тэгш өнцөгт $ABC$ гурвалжны катетууд $AC = 6, BC = 8$. Гипотенуз руу буулгасан $CH$ өндрийг ол.',
      en: 'In right triangle $ABC$ ($\\angle C = 90^\\circ$), legs are $AC = 6, BC = 8$. Find altitude $CH$ to hypotenuse $AB$.',
    },
    hint: {
      ru: 'Золотая формула ОГЭ (метод площадей): $h = \\dfrac{a \\cdot b}{c}$!',
      mn: 'Талбайн арга: $h = \\dfrac{a \\cdot b}{c}$!',
      en: 'Area method: $h = \\frac{ab}{c}$.',
    },
    trapWarning: {
      ru: 'Не забудь сначала найти гипотенузу $AB$ и **обосновать равенство площадей** $\\frac{1}{2}ab = \\frac{1}{2}ch$!',
      mn: 'Талбайн тэнцэтгэлээ үндэслэлтэй бичээрэй!',
      en: 'Write out both area expressions clearly for full 2 points.',
    },
    answerType: 'numeric',
    expectedAnswer: '4.8',
    hasGenerator: true,
    solutionSteps: [
      { ru: 'По теореме Пифагора: $AB = \\sqrt{6^2 + 8^2} = 10$.', mn: '$AB = 10$.', en: '$AB = \\sqrt{36+64} = 10$.' },
      { ru: 'Площадь: $S = \\frac{1}{2} AC \\cdot BC = \\frac{1}{2} AB \\cdot CH$.', mn: '$S = \\frac{1}{2}ab = \\frac{1}{2}ch$.', en: '$\\frac{1}{2}ab = \\frac{1}{2}ch$.' },
      { ru: '$CH = \\frac{6 \\cdot 8}{10} = 4{,}8$.', mn: '$CH = 48 / 10 = 4{,}8$.', en: '$CH = 48/10 = 4.8$.' },
    ],
    rubricCriteria: [
      { ru: '2 балла: найдена гипотенуза, обосновано равенство площадей, точный ответ 4,8.', mn: '2 оноо: бүрэн үндэслэл + зөв хариу.', en: '2 pts: full justification + exact answer.' },
    ],
  },
  {
    id: 'oge-m-24',
    kimNumber: 24,
    part: 2,
    block: 'geometry',
    points: 2,
    fipiCode: 'ОГЭ №24 · Часть 2 (2 балла!)',
    title: { ru: 'Задача на доказательство (признаки подобия)', mn: 'Батлах бодлого (2 оноо)', en: 'Geometry Proof (2 pts)' },
    topic: { ru: 'Доказательство в геометрии', mn: 'Геометрийн баталгаа', en: 'Geometry proofs' },
    statement: {
      ru: 'В выпуклом четырёхугольнике $ABCD$ известно, что $AB = BC$, $AD = CD$. Докажите, что диагональ $BD$ перпендикулярна диагонали $AC$. *(Самопроверка: какой признак равенства треугольников используется в доказательстве?)*',
      mn: '$ABCD$ гүдгэр дөрвөн өнцөгтөд $AB = BC, AD = CD$. $BD \\perp AC$ гэж батал. *(Аль тэнцүүгийн шинжийг ашиглах вэ?)*',
      en: 'In convex quadrilateral $ABCD$, $AB = BC$ and $AD = CD$. Prove $BD \\perp AC$. *(Self-check: which triangle congruence rule starts the proof?)*',
    },
    hint: {
      ru: 'Рассмотри $\\triangle ABD$ и $\\triangle CBD$ — у них общая сторона $BD$ и две пары равных сторон!',
      mn: '$\\triangle ABD$ ба $\\triangle CBD$-г харьцуул: 3 тал тэнцүү!',
      en: 'Compare $\\triangle ABD$ and $\\triangle CBD$: all 3 sides match!',
    },
    trapWarning: {
      ru: 'В №24 нельзя писать «очевидно по рисунку» — каждый шаг обосновывай конкретной теоремой (3-й признак равенства, свойство равнобедренного треугольника).',
      mn: 'Алхам бүрийг теоремоор баталж бичнэ.',
      en: 'Cite the exact theorem for every step.',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: 'По трём сторонам (ССС)', mn: 'Гурван талаар (ССС)', en: 'SSS congruence' } },
      { id: '2', label: { ru: 'По двум углам (АА)', mn: 'Хоёр өнцгөөр (AA)', en: 'AA similarity' } },
      { id: '3', label: { ru: 'Теорема синусов', mn: 'Синусын теорем', en: 'Law of sines' } },
    ],
    expectedAnswer: '1',
    solutionSteps: [
      { ru: '$\\triangle ABD = \\triangle CBD$ по трём сторонам ($AB=BC$, $AD=CD$, $BD$ — общая).', mn: '$\\triangle ABD = \\triangle CBD$ (3 тал).', en: '$\\triangle ABD \\cong \\triangle CBD$ by SSS.' },
      { ru: 'Значит $\\angle ABD = \\angle CBD$, то есть $BO$ — биссектриса равнобедренного $\\triangle ABC$.', mn: '$BO$ нь адил хажуут $\\triangle ABC$-ийн биссектрис.', en: 'Hence $BO$ bisects $\\angle ABC$ in isosceles $\\triangle ABC$.' },
      { ru: 'В равнобедренном треугольнике биссектриса к основанию является высотой $\\Rightarrow BD \\perp AC$. Ч.т.д.', mn: 'Биссектрис нь өндөр болно $\\Rightarrow BD \\perp AC$.', en: 'Therefore $BO$ is also the altitude $\\Rightarrow BD \\perp AC$. QED.' },
    ],
    rubricCriteria: [
      { ru: '2 балла: полное логическое доказательство без пробелов.', mn: '2 оноо: бүрэн баталгаа.', en: '2 pts: complete rigorous proof.' },
    ],
  },
  {
    id: 'oge-m-25',
    kimNumber: 25,
    part: 2,
    block: 'geometry',
    points: 2,
    fipiCode: 'ОГЭ №25 · Часть 2 (олимпиадный балл!)',
    title: { ru: 'Медиана и площадь треугольника (максимум 31/31)', mn: 'Медиан ба талбай (2 оноо)', en: 'Median & Area Ratios (2 pts)' },
    topic: { ru: 'Сложная геометрия (резерв на 31 балл)', mn: 'Хүнд геометр', en: 'Hard geometry' },
    statement: {
      ru: 'В треугольнике $ABC$ медиана $AM$ делит его на два треугольника. Площадь $\\triangle ABC$ равна $36$. Найдите площадь $\\triangle ABM$.',
      mn: '$ABC$ гурвалжны $AM$ медиан гурвалжныг 2 хэсэгт хуваана. $S_{\\triangle ABC} = 36$ бол $S_{\\triangle ABM}$-ийг ол.',
      en: 'Median $AM$ splits $\\triangle ABC$ into two triangles. If $S_{\\triangle ABC} = 36$, find $S_{\\triangle ABM}$.',
    },
    hint: {
      ru: 'Медиана любого треугольника делит его на **два равновеликих** треугольника (с равными площадями)!',
      mn: 'Медиан нь гурвалжныг **тэнцүү талбайтай** 2 гурвалжинд хуваадаг.',
      en: 'A median always splits a triangle into two equal-area halves.',
    },
    trapWarning: {
      ru: 'Свойство медиан часто спасает на №25: основания равны ($BM = MC$), высота $h$ общая $\\Rightarrow S_1 = S_2$.',
      mn: 'Сууриуд тэнцүү, өндөр нийтлэг тул талбайнууд тэнцүү.',
      en: 'Equal bases and shared altitude guarantee equal areas.',
    },
    answerType: 'numeric',
    expectedAnswer: '18',
    hasGenerator: true,
    solutionSteps: [
      { ru: 'По свойству медианы $BM = MC$, а высота из вершины $A$ к стороне $BC$ общая.', mn: '$BM = MC$, өндөр нийтлэг.', en: '$BM = MC$ with shared height from $A$.' },
      { ru: 'Следовательно $S_{\\triangle ABM} = \\frac{1}{2} S_{\\triangle ABC} = \\frac{36}{2} = 18$.', mn: '$S_{\\triangle ABM} = 36 / 2 = 18$.', en: '$S_{\\triangle ABM} = 36 / 2 = 18$.' },
    ],
    rubricCriteria: [
      { ru: '2 балла: доказано равенство площадей и верно найден результат.', mn: '2 оноо: зөв үндэслэл + хариу.', en: '2 pts: justified equal areas + exact answer.' },
    ],
  },
];

function randInt(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function makeRng(seed: number): () => number {
  let s = seed * 1664525 + 1013904223;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function generateOgeVariant(
  base: OgeMathTask,
  variantNum: number,
  customRng?: () => number
): OgeMathTask {
  if (!base.hasGenerator) return base;
  const rng = customRng ?? makeRng(variantNum * 97 + base.kimNumber * 31 + 17);
  const tag = ` · Вар. #${variantNum}`;

  switch (base.kimNumber) {
    case 6: {
      const k = randInt(2, 6, rng);
      const a = randInt(1, 3, rng);
      const b = randInt(1, 5, rng);
      const expected = (a + b) * 0.5;
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        statement: {
          ru: `Найдите значение выражения $\\dfrac{${a}}{2} + \\dfrac{${b}}{${2 * k}} \\cdot ${k}$. Ответ запишите в виде десятичной дроби.`,
          mn: `$\\dfrac{${a}}{2} + \\dfrac{${b}}{${2 * k}} \\cdot ${k}$ илэрхийллийн утгыг ол.`,
          en: `Evaluate $\\dfrac{${a}}{2} + \\dfrac{${b}}{${2 * k}} \\cdot ${k}$.`,
        },
        expectedAnswer: String(expected),
        solutionSteps: [
          { ru: `Умножение: $\\frac{${b}}{${2 * k}} \\cdot ${k} = \\frac{${b}}{2}$.`, mn: `Үржвэр: $\\frac{${b}}{2}$.`, en: `Product: $\\frac{${b}}{2}$.` },
          { ru: `Сложение: $\\frac{${a} + ${b}}{2} = \\frac{${a + b}}{2} = ${String(expected).replace('.', '{,}')}$.`, mn: `Нийлбэр: $${expected}$.`, en: `Sum: $${expected}$.` },
        ],
      };
    }
    case 7: {
      const baseInt = randInt(2, 5, rng);
      const pt = Number((baseInt + 0.6).toFixed(1));
      const trueIdx = 3;
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        diagram: { kind: 'number_line', minVal: 0, maxVal: 7, pointVal: pt, pointLabel: 'a' },
        choices: [
          { id: '1', label: { ru: `$${baseInt} - a > 0$`, mn: `$${baseInt} - a > 0$`, en: `$${baseInt} - a > 0$` } },
          { id: '2', label: { ru: `$a - ${baseInt + 1} > 0$`, mn: `$a - ${baseInt + 1} > 0$`, en: `$a - ${baseInt + 1} > 0$` } },
          { id: '3', label: { ru: `$a - ${baseInt} > 0$`, mn: `$a - ${baseInt} > 0$`, en: `$a - ${baseInt} > 0$` } },
          { id: '4', label: { ru: `$${baseInt - 1} - a > 0$`, mn: `$${baseInt - 1} - a > 0$`, en: `$${baseInt - 1} - a > 0$` } },
        ],
        expectedAnswer: String(trueIdx),
        solutionSteps: [
          { ru: `По рисунку $a \\approx ${String(pt).replace('.', '{,}')}$ (между $${baseInt}$ и $${baseInt + 1}$).`, mn: `$a \\approx ${pt}$.`, en: `$a \\approx ${pt}$.` },
          { ru: `Вариант 3: $${String(pt).replace('.', '{,}')} - ${baseInt} = 0{,}6 > 0$ — **верно**!`, mn: `3-р хариу зөв: $0.6 > 0$.`, en: `Option 3 is true: $0.6 > 0$.` },
        ],
      };
    }
    case 8: {
      const a = randInt(2, 5, rng);
      const p1 = randInt(5, 9, rng);
      const p2 = randInt(4, 7, rng);
      const diff = randInt(2, 3, rng);
      const denomP = p1 + p2 - diff;
      const ans = Math.pow(a, diff);
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        statement: {
          ru: `Найдите значение выражения $\\dfrac{a^{${p1}} \\cdot a^{${p2}}}{a^{${denomP}}}$ при $a = ${a}$.`,
          mn: `$a = ${a}$ үед $\\dfrac{a^{${p1}} \\cdot a^{${p2}}}{a^{${denomP}}}$ илэрхийллийн утгыг ол.`,
          en: `Evaluate $\\dfrac{a^{${p1}} \\cdot a^{${p2}}}{a^{${denomP}}}$ when $a = ${a}$.`,
        },
        expectedAnswer: String(ans),
        solutionSteps: [
          { ru: `Упрощение: $a^{${p1}+${p2}-${denomP}} = a^{${diff}}$.`, mn: `Хялбарчилбал: $a^{${diff}}$.`, en: `Simplify: $a^{${diff}}$.` },
          { ru: `Подстановка: $${a}^{${diff}} = ${ans}$.`, mn: `Хариу: $${ans}$.`, en: `Result: $${ans}$.` },
        ],
      };
    }
    case 9: {
      const r1 = randInt(1, 5, rng);
      const r2 = r1 + randInt(1, 4, rng);
      const b = r1 + r2;
      const c = r1 * r2;
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        statement: {
          ru: `Решите уравнение $x^2 - ${b}x + ${c} = 0$. Если корней несколько, в ответ запишите **больший** корень.`,
          mn: `$x^2 - ${b}x + ${c} = 0$ бод. **Их** язгуурыг бич.`,
          en: `Solve $x^2 - ${b}x + ${c} = 0$. Enter the **larger** root.`,
        },
        expectedAnswer: String(r2),
        solutionSteps: [
          { ru: `По теореме Виета: $x_1 + x_2 = ${b}$, $x_1 \\cdot x_2 = ${c}$.`, mn: `$x_1+x_2=${b}, x_1 x_2=${c}$.`, en: `$x_1+x_2=${b}, x_1 x_2=${c}$.` },
          { ru: `Корни: $${r1}$ и $${r2}$. Больший: **${r2}**.`, mn: `Их язгуур: **${r2}**.`, en: `Larger root: **${r2}**.` },
        ],
      };
    }
    case 10: {
      const totals = [10, 20, 25, 40, 50];
      const total = totals[randInt(0, totals.length - 1, rng)];
      const fav = randInt(2, Math.max(3, Math.floor(total * 0.45)), rng);
      const prob = Number((fav / total).toFixed(2));
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        statement: {
          ru: `В фирме такси свободно $${total}$ машин, из них $${fav}$ жёлтые. На вызов выехала случайная машина. Найдите вероятность, что приедет **жёлтое** такси.`,
          mn: 'Нийт $' + total + '$ машинаас $' + fav + '$ нь шар. Шар такси ирэх магадлалыг ол.',
          en: `Out of $${total}$ free taxis, $${fav}$ are yellow. Find the probability a yellow taxi arrives.`,
        },
        expectedAnswer: String(prob),
        solutionSteps: [
          { ru: `$P = \\frac{${fav}}{${total}} = ${String(prob).replace('.', '{,}')}$.`, mn: `$P = \\frac{${fav}}{${total}} = ${prob}$.`, en: `$P = \\frac{${fav}}{${total}} = ${prob}$.` },
        ],
      };
    }
    case 11: {
      const aSign = rng() > 0.5 ? 1 : -1;
      const cSign = rng() > 0.5 ? 1 : -1;
      const ansId = aSign > 0 ? (cSign > 0 ? '1' : '2') : cSign > 0 ? '3' : '4';
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        diagram: { kind: 'graph_choice', aSign, cSign, variant: 'parabola' },
        expectedAnswer: ansId,
        solutionSteps: [
          {
            ru: `Ветви параболы направлены **${aSign > 0 ? 'вверх' : 'вниз'}** $\\Rightarrow a ${aSign > 0 ? '>' : '<'} 0$.`,
            mn: `Салаа ${aSign > 0 ? 'дээш' : 'доош'} $\\Rightarrow a ${aSign > 0 ? '>' : '<'} 0$.`,
            en: `Branches open ${aSign > 0 ? 'up' : 'down'} $\\Rightarrow a ${aSign > 0 ? '>' : '<'} 0$.`,
          },
          {
            ru: `Ось $Oy$ пересечена **${cSign > 0 ? 'выше' : 'ниже'}** нуля $\\Rightarrow c ${cSign > 0 ? '>' : '<'} 0$. Ответ: **${ansId}**.`,
            mn: `$Oy$ огтлолцол ${cSign > 0 ? 'дээр' : 'доор'} $\\Rightarrow c ${cSign > 0 ? '>' : '<'} 0$. Хариу: **${ansId}**.`,
            en: `$y$-intercept is ${cSign > 0 ? 'above' : 'below'} $0 \\Rightarrow c ${cSign > 0 ? '>' : '<'} 0$. Answer: **${ansId}**.`,
          },
        ],
      };
    }
    case 12: {
      const I = randInt(3, 9, rng);
      const R = randInt(4, 15, rng);
      const P = I * I * R;
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        statement: {
          ru: `Мощность постоянного тока $P = I^2 R$. Найдите сопротивление $R$ (в Омах), если $P = ${P}$ Вт и $I = ${I}$ А.`,
          mn: `$P = I^2 R$ томьёоноос $P = ${P}$ Вт, $I = ${I}$ А үед $R$-ийг ол.`,
          en: `Using $P = I^2 R$, find $R$ when $P = ${P}$ W and $I = ${I}$ A.`,
        },
        expectedAnswer: String(R),
        solutionSteps: [
          { ru: `$I^2 = ${I}^2 = ${I * I}$.`, mn: `$I^2 = ${I * I}$.`, en: `$I^2 = ${I * I}$.` },
          { ru: `$R = \\frac{${P}}{${I * I}} = ${R}$ Ом.`, mn: `$R = ${R}$ Ом.`, en: `$R = ${R}$ Ohm.` },
        ],
      };
    }
    case 13: {
      const k = randInt(2, 5, rng);
      const b = randInt(2, 6, rng);
      const xLim = -b;
      const rhs = k + xLim * -1;
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        statement: {
          ru: `Укажите решение неравенства $x - 2x + ${k} \\ge ${rhs}$.`,
          mn: `$x - 2x + ${k} \\ge ${rhs}$ тэнцэтгэл бишийг бод.`,
          en: `Solve $x - 2x + ${k} \\ge ${rhs}$.`,
        },
        choices: [
          { id: '1', label: { ru: `$x \\ge ${xLim}$`, mn: `$x \\ge ${xLim}$`, en: `$x \\ge ${xLim}$` } },
          { id: '2', label: { ru: `$x \\le ${xLim}$`, mn: `$x \\le ${xLim}$`, en: `$x \\le ${xLim}$` } },
          { id: '3', label: { ru: `$x \\le ${-xLim}$`, mn: `$x \\le ${-xLim}$`, en: `$x \\le ${-xLim}$` } },
          { id: '4', label: { ru: `$x \\ge ${-xLim}$`, mn: `$x \\ge ${-xLim}$`, en: `$x \\ge ${-xLim}$` } },
        ],
        expectedAnswer: '2',
        solutionSteps: [
          { ru: `$-x \\ge ${rhs - k} \\Rightarrow$ делим на $-1$ и меняем знак: $x \\le ${xLim}$.`, mn: `$x \\le ${xLim}$.`, en: `$x \\le ${xLim}$.` },
        ],
      };
    }
    case 14: {
      const a1 = randInt(12, 24, rng);
      const d = randInt(2, 4, rng);
      const n = randInt(8, 15, rng);
      const ans = a1 + d * (n - 1);
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        statement: {
          ru: `В амфитеатре $${n}$ рядов. В первом ряду $${a1}$ мест, в каждом следующем на $${d}$ места больше. Сколько мест в **${n}-м** ряду?`,
          mn: 'Амфитеатрт $' + n + '$ эгнээ. 1-р эгнээ $' + a1 + '$, дараагийнх $' + d + '$-аар илүү. $' + n + '$-р эгнээнд хэдэн суудалтай вэ?',
          en: `An amphitheater has $${n}$ rows. Row 1 has $${a1}$ seats and each next adds $${d}$. Seats in row **${n}**?`,
        },
        expectedAnswer: String(ans),
        solutionSteps: [
          { ru: `$a_{${n}} = ${a1} + ${d} \\cdot (${n} - 1) = ${a1} + ${d * (n - 1)} = ${ans}$.`, mn: `$a_{${n}} = ${ans}$.`, en: `$a_{${n}} = ${ans}$.` },
        ],
      };
    }
    case 15: {
      const triples = [
        [3, 4, 5],
        [6, 8, 10],
        [5, 12, 13],
        [9, 12, 15],
        [8, 15, 17],
        [12, 16, 20],
        [7, 24, 25],
      ];
      const [a, b, c] = triples[randInt(0, triples.length - 1, rng)];
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        statement: {
          ru: `В прямоугольном треугольнике $ABC$ катеты равны $a = ${a}$ и $b = ${b}$. Найдите гипотенузу $c$.`,
          mn: `Катетууд $a = ${a}, b = ${b}$. Гипотенуз $c$-г ол.`,
          en: `Legs of a right triangle are $a = ${a}$ and $b = ${b}$. Find hypotenuse $c$.`,
        },
        diagram: { kind: 'right_triangle', legA: a, legB: b, hypLabel: 'c = ?' },
        expectedAnswer: String(c),
        solutionSteps: [
          { ru: `$c^2 = ${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c}$.`, mn: `$c^2 = ${c * c}$.`, en: `$c^2 = ${c * c}$.` },
          { ru: `$c = \\sqrt{${c * c}} = ${c}$.`, mn: `$c = ${c}$.`, en: `$c = ${c}$.` },
        ],
      };
    }
    case 16: {
      const inscribed = randInt(28, 76, rng);
      const central = inscribed * 2;
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        statement: {
          ru: `Центральный угол $AOB$ опирается на дугу $AB$ и равен $${central}^\\circ$. Найдите **вписанный** угол $ACB$, опирающийся на ту же дугу.`,
          mn: `Төв өнцөг $AOB = ${central}^\\circ$. Багтсан өнцөг $ACB$-г ол.`,
          en: `Central angle $AOB = ${central}^\\circ$. Find inscribed angle $ACB$ on the same arc.`,
        },
        diagram: { kind: 'circle_angle', centralDeg: central, findInscribed: true },
        expectedAnswer: String(inscribed),
        solutionSteps: [
          { ru: `$\\angle ACB = \\frac{${central}^\\circ}{2} = ${inscribed}^\\circ$.`, mn: `$\\angle ACB = ${inscribed}^\\circ$.`, en: `$\\angle ACB = ${inscribed}^\\circ$.` },
        ],
      };
    }
    case 17: {
      const a = randInt(4, 10, rng);
      const b = a + 2 * randInt(2, 6, rng);
      const h = randInt(3, 9, rng);
      const area = ((a + b) / 2) * h;
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        statement: {
          ru: `Основания трапеции равны $a = ${a}$ и $b = ${b}$, а высота $h = ${h}$. Найдите площадь трапеции.`,
          mn: `Сууриуд $a = ${a}, b = ${b}$, өндөр $h = ${h}$. Талбайг ол.`,
          en: `Trapezoid bases are $a = ${a}, b = ${b}$, height $h = ${h}$. Find area.`,
        },
        diagram: { kind: 'trapezoid', topBase: a, bottomBase: b, height: h },
        expectedAnswer: String(area),
        solutionSteps: [
          { ru: `$S = \\frac{${a} + ${b}}{2} \\cdot ${h} = ${(a + b) / 2} \\cdot ${h} = ${area}$.`, mn: `$S = ${area}$.`, en: `$S = ${area}$.` },
        ],
      };
    }
    case 18: {
      const baseC = randInt(4, 8, rng);
      const hC = randInt(3, 6, rng);
      const area = (baseC * hC) / 2;
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        diagram: { kind: 'grid_triangle', baseCells: baseC, heightCells: hC },
        expectedAnswer: String(area),
        solutionSteps: [
          { ru: `По клеткам основание $a = ${baseC}$, высота $h = ${hC}$.`, mn: `$a = ${baseC}, h = ${hC}$.`, en: `$a = ${baseC}, h = ${hC}$.` },
          { ru: `$S = \\frac{1}{2} \\cdot ${baseC} \\cdot ${hC} = ${String(area).replace('.', '{,}')}$.`, mn: `$S = ${area}$.`, en: `$S = ${area}$.` },
        ],
      };
    }
    case 20: {
      const m = randInt(1, 3, rng);
      const n = m + randInt(1, 3, rng);
      const sumSq = m * m + n * n;
      const prodSq = m * m * n * n;
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        statement: {
          ru: `Решите уравнение $x^4 - ${sumSq}x^2 + ${prodSq} = 0$. *(Для проверки введите **наибольший** корень; на ОГЭ запишите все 4 корня!)*`,
          mn: `$x^4 - ${sumSq}x^2 + ${prodSq} = 0$ бод. *(Шалгахад их язгуурыг бич!)*`,
          en: `Solve $x^4 - ${sumSq}x^2 + ${prodSq} = 0$. *(Enter the largest root to check.)*`,
        },
        expectedAnswer: String(n),
        solutionSteps: [
          { ru: `Замена $t = x^2 \\ge 0$: $t^2 - ${sumSq}t + ${prodSq} = 0 \\Rightarrow t_1 = ${m * m}, t_2 = ${n * n}$.`, mn: `$t_1=${m * m}, t_2=${n * n}$.`, en: `$t_1=${m * m}, t_2=${n * n}$.` },
          { ru: `Все 4 корня: $-${n};\\; -${m};\\; ${m};\\; ${n}$. Наибольший: **${n}**.`, mn: `Бүх 4 язгуур: $\\pm ${m}, \\pm ${n}$.`, en: `Roots: $\\pm ${m}, \\pm ${n}$.` },
        ],
      };
    }
    case 21: {
      const x = randInt(8, 16, rng);
      const c = randInt(2, 4, rng);
      const s = (x * x - c * c) / 2;
      const totalT = s / (x + c) + s / (x - c);
      if (Number.isInteger(s) && Number.isInteger(totalT) && totalT > 0 && totalT <= 12) {
        return {
          ...base,
          fipiCode: `${base.fipiCode}${tag}`,
          statement: {
            ru: `Моторная лодка прошла $${s}$ км по течению и вернулась обратно за $${totalT}$ ч. Скорость течения $${c}$ км/ч. Найдите собственную скорость лодки (в км/ч).`,
            mn: `Завь урсгал дагуу $${s}$ км явж буцахад $${totalT}$ цаг зарцуулав. Урсгал $${c}$ км/ц. Завины хурдыг ол.`,
            en: `A boat travels $${s}$ km downstream and returns in $${totalT}$ hrs (current $${c}$ km/h). Find boat speed.`,
          },
          expectedAnswer: String(x),
          solutionSteps: [
            { ru: `$\\frac{${s}}{x+${c}} + \\frac{${s}}{x-${c}} = ${totalT}$ при $x > ${c}$.`, mn: `$\\frac{${s}}{x+${c}} + \\frac{${s}}{x-${c}} = ${totalT}$.`, en: `Set up equation with $x > ${c}$.` },
            { ru: `Положительный корень: $x = ${x}$ км/ч.`, mn: `$x = ${x}$ км/ц.`, en: `$x = ${x}$ km/h.` },
          ],
        };
      }
      return base;
    }
    case 23: {
      const triples = [
        [3, 4, 5],
        [6, 8, 10],
        [9, 12, 15],
        [12, 16, 20],
      ];
      const [a, b, c] = triples[randInt(0, triples.length - 1, rng)];
      const h = Number(((a * b) / c).toFixed(2));
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        statement: {
          ru: `В прямоугольном треугольнике $ABC$ ($\\angle C = 90^\\circ$) катеты $AC = ${a}$, $BC = ${b}$. Найдите высоту $CH$ к гипотенузе $AB$.`,
          mn: `Тэгш өнцөгт $ABC$ гурвалжны катетууд $AC = ${a}, BC = ${b}$. $CH$ өндрийг ол.`,
          en: `In right triangle $ABC$, legs are $AC = ${a}, BC = ${b}$. Find altitude $CH$ to $AB$.`,
        },
        expectedAnswer: String(h),
        solutionSteps: [
          { ru: `$AB = \\sqrt{${a}^2 + ${b}^2} = ${c}$.`, mn: `$AB = ${c}$.`, en: `$AB = ${c}$.` },
          { ru: `$CH = \\frac{${a} \\cdot ${b}}{${c}} = ${String(h).replace('.', '{,}')}$.`, mn: `$CH = ${h}$.`, en: `$CH = ${h}$.` },
        ],
      };
    }
    case 25: {
      const s = 2 * randInt(10, 45, rng);
      return {
        ...base,
        fipiCode: `${base.fipiCode}${tag}`,
        statement: {
          ru: `В треугольнике $ABC$ медиана $AM$ делит его на два треугольника. Площадь $\\triangle ABC$ равна $${s}$. Найдите площадь $\\triangle ABM$.`,
          mn: `$S_{\\triangle ABC} = ${s}$, $AM$ медиан бол $S_{\\triangle ABM}$-ийг ол.`,
          en: `Median $AM$ splits $\\triangle ABC$ ($S = ${s}$). Find $S_{\\triangle ABM}$.`,
        },
        expectedAnswer: String(s / 2),
        solutionSteps: [
          { ru: `Медиана делит площадь пополам: $S_{\\triangle ABM} = \\frac{${s}}{2} = ${s / 2}$.`, mn: `$S_{\\triangle ABM} = ${s / 2}$.`, en: `$S_{\\triangle ABM} = ${s / 2}$.` },
        ],
      };
    }
    default:
      return base;
  }
}

export interface CheatSheetBlock {
  title: OgeLocalizedText;
  isGivenOnExam: boolean;
  items: OgeLocalizedText[];
}

export const OGE_MATH_CHEAT_SHEET: CheatSheetBlock[] = [
  {
    title: {
      ru: 'ВЫДАДУТ на экзамене (справочник ФИПИ)',
      mn: 'Шалгалтад ӨГНӨ (ФИПИ лавлах)',
      en: 'PROVIDED on the Exam',
    },
    isGivenOnExam: true,
    items: [
      { ru: 'Дискриминант и корни: $D = b^2 - 4ac$, $x_{1,2} = \\frac{-b \\pm \\sqrt{D}}{2a}$', mn: 'Дискриминант: $D = b^2 - 4ac$', en: 'Quadratic formula' },
      { ru: 'Свойства степеней: $a^n a^m = a^{n+m}$, $\\frac{a^n}{a^m} = a^{n-m}$, $(a^n)^m = a^{nm}$', mn: 'Зэргийн чанарууд', en: 'Exponent rules' },
      { ru: 'Прогрессии: $a_n = a_1 + d(n-1)$, $S_n = \\frac{a_1+a_n}{2}\\cdot n$', mn: 'Арифметик ба геометр прогресс', en: 'Arithmetic & geometric progressions' },
      { ru: 'Таблица квадратов двузначных чисел (10–99)', mn: 'Хоёр оронтой тооны квадратын хүснэгт', en: 'Squares table (10–99)' },
      { ru: 'Площади: треугольника, трапеции, параллелограмма, ромба', mn: 'Үндсэн талбайн томьёонууд', en: 'Basic area formulas' },
      { ru: 'Тригонометрия $30^\\circ, 45^\\circ, 60^\\circ$, теорема косинусов и синусов', mn: '$30^\\circ, 45^\\circ, 60^\\circ$ хүснэгт', en: 'Trig values table' },
    ],
  },
  {
    title: {
      ru: 'НЕ ВЫДАДУТ — выучить обязательно!',
      mn: 'ӨГӨХГҮЙ — заавал цээжил!',
      en: 'NOT PROVIDED — Memorize!',
    },
    isGivenOnExam: false,
    items: [
      { ru: 'Теорема Виета: $x_1 + x_2 = -\\frac{b}{a}$, $x_1 x_2 = \\frac{c}{a}$', mn: 'Виетийн теорем', en: 'Vieta formulas' },
      { ru: 'Формулы сокращённого умножения: $(a\\pm b)^2$, $a^2-b^2=(a-b)(a+b)$', mn: 'Хураангуй үржүүлэхийн томьёо', en: 'Factoring identities' },
      { ru: 'Классическая вероятность: $P = m / n$ (всегда от $0$ до $1$!)', mn: 'Магадлал: $P = m/n$', en: 'Probability $P = m/n$' },
      { ru: 'Вписанный угол $= \\frac{1}{2}$ центрального; касательная $\\perp$ радиусу', mn: 'Багтсан өнцөг $= \\frac{1}{2}$ төв өнцөг', en: 'Inscribed angle & tangent theorems' },
      { ru: 'Высота к гипотенузе: $h = \\frac{ab}{c}$ (экономит 5 минут в №23!)', mn: 'Тэгш өнцөгт гурвалжны өндөр $h=ab/c$', en: 'Right triangle altitude $h=ab/c$' },
      { ru: 'Признаки равенства и подобия треугольников (нужны для №24!)', mn: 'Гурвалжны тэнцүү ба төсөөгийн шинж', en: 'Congruence & similarity criteria' },
    ],
  },
  {
    title: {
      ru: 'Как железно взять «5» (22–31 балл)',
      mn: '«5» авах стратеги (22–31 оноо)',
      en: 'Guaranteed Grade-5 Strategy',
    },
    isGivenOnExam: true,
    items: [
      { ru: 'Минимум 2 балла по ГЕОМЕТРИИ — без этого ставят «2» даже при 19 по алгебре!', mn: 'Геометрээс заавал ≥ 2 оноо!', en: 'Minimum 2 Geometry points required!' },
      { ru: 'Первая часть без ошибок = 19 баллов (это пока только «4»!).', mn: '1-р хэсэг бүтэн = 19 оноо («4»!).', en: 'Perfect Part 1 = 19 pts (only Grade 4).' },
      { ru: 'Самый быстрый путь к «5» (+4..6 баллов): **№20** (уравнение) + **№21** (движение) + **№23** (вычисление).', mn: '«5» руу хурдан зам: **№20 + №21 + №23**.', en: 'Fastest path to 5: **№20 + №21 + №23**.' },
      { ru: 'В Части 2 ВСЕГДА пиши: «ОДЗ», «по теореме…», проверку корней и слово «Ответ:».', mn: '2-р хэсэгт ОДЗ, теорем, «Хариу:» заавал бич.', en: 'In Part 2 always state domain, theorem, and final Answer.' },
    ],
  },
];
