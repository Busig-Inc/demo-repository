export const money = (n) => Math.round(n).toLocaleString('ru-RU') + ' $'
export const initial = () => ({
  page: 0,
  rush: false,
  talk: [],
  visits: [],
  done: [],
  lines: [],
  funds: [],
  amount: {},
  terms: [],
  grant: 'ru',
  years: 2,
  orders: 'big',
  work: 5,
  hire: false,
  plan: [],
  growth: 'stay',
  crisis: [],
  delay: false,
  read: [],
  fork: '',
  asked: [],
  guess: [],
  meDone: false,
  pick: {},
  guessed: false,
})
export const visits = {
  lena: [
    'Лена, инженер',
    1,
    0,
    'Что нужно согласовать до запуска второй установки?',
    ['Запуск', 'Обслуживание', 'Доплаты'],
    'За обслуживание нужны доплаты. Лена подготовила график.',
  ],
  pavel: [
    'Павел, аспирант',
    1,
    0,
    'Восстановите порядок работы над диссертацией.',
    ['Подготовка', 'Эксперимент', 'Повторная проверка', 'Статья'],
    'Павлу нужны четыре блока для полной серии опытов.',
  ],
  uni: [
    'Проректор',
    2,
    0,
    'Кто подписывает договор, владеет установкой и принимает деньги?',
    ['Институт', 'Заведующий лично', 'Покупатель'],
    'Лист согласования готов. Запуск без задержки.',
  ],
  lawyer: [
    'Патентный поверенный',
    2,
    600,
    'Фото установки уже показывали. Что осталось закрытым?',
    ['Режимы и описание способа', 'Фотографии установки'],
    'Для международной заявки подготовлены закрытые материалы.',
  ],
  expo: [
    'Отраслевая выставка',
    4,
    700,
    'Гарантируем четыре баллона особо чистого газа в месяц. Кому подходит предложение?',
    ['Электроника · 4 в месяц', 'Металлургия · 12 в месяц'],
    'Получено письмо о совместных работах. Открыт промышленный партнёр.',
  ],
  early: [
    'Заявка на грант',
    4,
    0,
    'Соберите разделы заявки в порядке от замысла до расходов.',
    ['Научный вопрос', 'Результат', 'План работ', 'Смета'],
    'Заявка принята. Решение фонда на квартал раньше.',
  ],
  check: [
    'Независимый анализ',
    3,
    500,
    'В журнале образец Г-042. Отправьте соответствующий баллон.',
    ['Г-042', 'Г-024', 'Г-420'],
    'Протокол чистоты готов для лицензиата.',
  ],
}
export const costs = [
  ['Оборудование', 3200],
  ['Монтаж и безопасность', 1100],
  ['Пробный запуск', 900],
  ['Запас на брак', 800],
]
export const funds = {
  inv: [
    'Инвестор',
    'Аркадий финансирует установку в обмен на долю прибыли и поставки.',
    6000,
  ],
  grant: [
    'Грант',
    'Два года на исследования. Конкурс, отчёты и сроки программы.',
    4000,
  ],
  industry: [
    'Промышленный партнёр',
    'Два квартала проверки, затем оплата по этапам.',
    6000,
  ],
  loan: ['Заём', 'Деньги сразу. Платежи идут даже без продаж.', 6000],
  orders: [
    'Заводские заказы',
    'Оплата за работы. Часть времени группы занята.',
    3000,
  ],
  science: [
    'Только исследования',
    'Бюджет института. Вторую установку откладываем.',
    0,
  ],
}
export const terms = {
  inv: [
    ['rights', 'Права остаются у института', 'Общие права с Аркадием'],
    ['half', 'Лаборатории 50% прибыли', 'Лаборатории 35% прибыли'],
    [
      'free',
      'Можно работать с другими покупателями',
      'Продажи только через Аркадия',
    ],
    ['four', 'Четыре баллона в месяц', 'Шесть баллонов в месяц'],
  ],
  industry: [
    [
      'improve',
      'Улучшения остаются в лаборатории',
      'Улучшения получает партнёр',
    ],
    [
      'publish',
      'Публикации после согласования',
      'Публикации заморожены на три года',
    ],
    ['open', 'Нет эксклюзивности', 'Работа только с партнёром'],
  ],
}
export const grants = {
  ru: ['Российский фонд', 8000, 'Собственная тема'],
  applied: [
    'Прикладной грант',
    16000,
    'Софинансирование 1 000 $ и 20% времени группы на внедрение',
  ],
  world: [
    'Международная программа',
    12800,
    'Приоритеты фонда и 10% времени группы на координацию',
  ],
}
export const plans = {
  patent: [
    'Российская заявка',
    600,
    'Дата подачи зафиксирована. Патент ещё не выдан.',
  ],
  abroad: [
    'Международная заявка',
    3000,
    'Нужна для совместного предприятия с иностранным партнёром, но одной заявки мало: нужны ещё контакты.',
  ],
  secret: ['Секрет производства', 200, 'Доступ к режимам только у команды.'],
  talk: [
    'Статья и конференция',
    700,
    'Результаты станут известны потенциальным партнёрам.',
  ],
  buyers: [
    'Поиск новых партнёров',
    1000,
    'Список покупателей для выхода на новый рынок.',
  ],
  next: [
    'Следующий грант',
    300,
    'При 40% времени на науку фонд рассмотрит заявку.',
  ],
  reserve: [
    'Финансовый резерв',
    100,
    'Четыре квартала откладываем по 500 $ из доплат.',
  ],
}
export const growth = {
  major: [
    'Совместное предприятие · 51%',
    'Иностранный партнёр вкладывает 1 млн €. Лаборатория решает, когда остановить производство.',
  ],
  minor: [
    'Совместное предприятие · 49%',
    'Капитал партнёра 2 млн €. Выше мощность, меньше контроля.',
  ],
  license: [
    'Лицензия',
    'Взнос 8 000 $ и 10% продаж партнёра. Права остаются у института. Закрываются свой рынок, остановка и продажа доли.',
  ],
  transfer: [
    'Продажа прав',
    '30 000 $ один раз. Исключительное право получает партнёр. Отчислений нет.',
  ],
  self: [
    'Своя вторая секция',
    'Вложить 10 000 $. Удваивает выпуск, расходы растут на 800 $ в квартал.',
  ],
  stay: [
    'Сохранить масштаб',
    'Обязательства и устройство лаборатории остаются прежними.',
  ],
}
export const actions = {
  price: [
    'Снизить цену',
    '550 $ за баллон при себестоимости 300 $. Сохраним 75% объёма.',
  ],
  market: [
    'Другой рынок',
    '2 000 $ на образцы. Через два квартала восстанавливаем часть продаж.',
  ],
  help: ['Новое финансирование', ''],
  research: [
    'Следующая разработка',
    'Вложить 4 000 $. Через год начнутся выплаты по 2 000 $ в квартал.',
  ],
  stop: [
    'Остановить производство',
    'Вернуть время на опыты. Продажи и содержание установки прекращаются.',
  ],
  sell: ['Продать долю', 'Получить 15 000 $ один раз и выйти из производства.'],
  none: [
    'Ничего не менять',
    'Оставить текущий план и покрывать расходы из запаса.',
  ],
}
export const entries = Object.entries
export const sum = (a) => a.reduce((x, y) => x + y, 0)
export function model(s) {
  const has = (k) => s.funds.includes(k),
    did = (k) => s.visits.includes(k),
    t = (k) => s.terms.includes(k),
    p = (k) => s.plan.includes(k),
    a = (k) => s.crisis.includes(k)
  const days = (s.rush ? 4 : 10) - sum(s.visits.map((k) => visits[k][1]))
  const wallet = 1500 - sum(s.visits.map((k) => visits[k][2]))
  const total = sum(s.funds.map((k) => s.amount[k] || 0))
  const pure = has('science'),
    inv = has('inv'),
    ind = has('industry')
  const co = has('grant') && s.grant === 'applied' ? 1000 : 0
  const exclusive = (inv && !t('free')) || (ind && !t('open'))
  const improveLost = ind && !t('improve')
  const shared = inv && !t('rights')
  const share = inv
    ? ((t('half') ? 50 : 35) -
        (s.amount.inv > 6000 ? (s.talk?.[1] === 1 ? 15 : 10) : 0)) /
      100
    : 1
  const volume = inv && !t('four') ? 6 : 4
  const orderTime = has('orders') ? (s.orders === 'big' ? 3 : 2) : 0
  const need = pure ? 0 : volume + orderTime
  const capacity = pure ? 0 : s.work + (s.hire ? 2 : 0)
  const grantTime = has('grant')
    ? { ru: 0, applied: 20, world: 10 }[s.grant]
    : 0
  const science = pure ? 100 : 100 - s.work * 10 - grantTime
  const output = Math.min(volume, capacity)
  const orders = has('orders') ? (s.orders === 'big' ? 1700 : 1300) : 0
  const orderNet =
    capacity - output >= orderTime ? orders : s.orders === 'big' ? -500 : 0
  const debt = has('loan')
    ? Math.ceil((s.amount.loan * (s.years === 2 ? 112 : 135)) / (s.years * 400))
    : 0
  const grant = has('grant') ? grants[s.grant][1] : 0
  const start = did('early') ? 2 : 3
  const payment = (k, q) => {
    const n = s.amount[k] || 0
    if (k === 'grant') return q >= start && q < start + 8 ? n / 8 : 0
    if (k === 'industry')
      return q === 3 ? Math.floor(n / 2) : q === 4 ? Math.ceil(n / 2) : 0
    if (k === 'orders')
      return Math.max(0, Math.min(orders, n - (q - 1) * orders))
    return q === 1 ? n : 0
  }
  const receipts = (q) => sum(s.funds.map((k) => payment(k, q)))
  let collected = 0,
    launch = 0
  const calendar = Array.from({ length: 10 }, (_, i) => {
    const q = i + 1,
      income = receipts(q)
    collected += income
    if (!pure && !launch && collected >= 6000) launch = q + (did('uni') ? 0 : 1)
    return { q, income, balance: collected - (pure ? 0 : 6000) }
  })
  const first = launch + (s.delay ? 1 : 0)
  const overhead =
    (s.hire && !pure ? 1500 : 0) + (pure ? 0 : did('lena') ? [900, 1000, 1200][s.pick?.lena ?? 0] : 1200)
  const loan = (q) => (q <= s.years * 4 ? debt : 0)
  const grantFree = (q) =>
    q >= start && q < start + 8 ? (grant - (s.amount.grant || 0)) / 8 : 0
  const factory = (q) => (q <= 4 ? orderNet - payment('orders', q) : 0)
  const margin = Math.round(output * 3 * 500 * share)
  let balance = wallet - co + (pure ? 0 : total - 6000)
  const pre = []
  for (let q = 1; q <= first + 3; q++) {
    const net =
      (q >= first ? margin : 0) +
      grantFree(q) +
      factory(q) -
      loan(q) -
      (q >= launch ? overhead : 0)
    balance += net
    pre.push(balance)
  }
  const price = (k) =>
    plans[k][1] + (k === 'abroad' && !did('lawyer') ? 400 : 0)
  const free = balance - sum(s.plan.map(price))
  const known = did('expo') || p('talk') || p('buyers')
  const protectedIP = p('patent') || p('secret')
  const scale = free + (p('reserve') ? 2000 : 0)
  const g = s.growth,
    joint = ['major', 'minor'].includes(g),
    transfer = g === 'transfer',
    license = g === 'license'
  const production = !pure && !transfer && !license
  const units = output * 3 * ({ major: 2, minor: 3, self: 2 }[g] || 1)
  const cut = share * (joint ? (g === 'major' ? 0.51 : 0.49) : 1)
  const cash =
    scale + ({ license: 8000, transfer: 30000, self: -10000 }[g] || 0)
  const spending = (a('market') ? 2000 : 0) + (a('research') ? 4000 : 0)
  const closed = a('sell') || a('stop')
  const rescue =
    science >= 40 || (science >= 30 && (did('pavel') || did('early')))
  const upfront =
    (a('sell') ? 15000 : 0) + (a('help') && !rescue ? 6000 : 0) - spending
  const run = production && !closed
  const burn = run
    ? overhead + (g === 'self' ? 800 : 0)
    : s.hire && !pure
      ? 1500
      : 0
  let bank = cash + upfront
  const reports = Array.from({ length: 8 }, (_, i) => {
    const q = i + 1,
      time = first + 3 + q
    const retained = Math.min(
      1,
      (a('price') ? 0.75 : 0.2) + (a('market') && q > 2 ? 0.5 : 0),
    )
    const sales = Math.round(
      run
        ? units * retained * (a('price') ? 250 : 500) * cut
        : license
          ? 12 * 800 * 0.1 * retained
          : 0,
    )
    const aid =
      (p('next') && rescue && q >= 3 ? 1000 : 0) +
      (a('help') && rescue && q === 3 ? 6000 : 0) +
      grantFree(time)
    const development = a('research') && q > 4 ? 2000 : 0
    const income = sales + aid + development
    const expenses = burn + loan(time) + (a('help') && !rescue ? 840 : 0)
    bank += income - expenses
    return { q, sales, aid, development, income, expenses, bank, fund: grantFree(time) }
  })
  const horizon = first + 11
  const tail = has('loan') ? Math.max(0, s.years * 4 - horizon) * debt : 0
  const endScience = closed ? 100 : science
  const ending =
    bank < 0
      ? 'Денег на продолжение не хватило'
      : a('sell')
        ? 'Выход из бизнеса'
        : transfer
          ? 'Технология у партнёра'
          : license
            ? 'Лаборатория на роялти'
            : !run
              ? 'Время для исследований'
              : joint
                ? 'Совместное предприятие'
                : 'Собственное производство'
  return {
    days,
    wallet,
    total,
    pure,
    exclusive,
    shared,
    improveLost,
    share,
    volume,
    need,
    capacity,
    science,
    output,
    orders,
    orderNet,
    debt,
    grant,
    co,
    calendar,
    launch,
    first,
    margin,
    overhead,
    pre,
    price,
    free,
    known,
    protectedIP,
    scale,
    cash,
    production,
    transfer,
    license,
    joint,
    spending,
    rescue,
    run,
    burn,
    reports,
    bank,
    tail,
    endScience,
    ending,
    closed,
  }
}
// Each reason carries the number of the decision that caused it.
export function locks(s, group, key) {
  const m = model(s),
    reasons = []
  const block = (test, step, label) => {
    if (test) reasons.push([step, label])
  }
  const lack = (need, available, step) =>
    block(need > available, step, 'Не хватает ' + money(need - available))
  if (group === 'visits') {
    const [, days, cost] = visits[key]
    block(days > m.days, 1, 'Нужно дней: ' + days + ', осталось ' + m.days)
    lack(cost, m.wallet, 1)
  }
  if (group === 'funds') {
    block(
      key === 'industry' && !s.visits.includes('expo'),
      1,
      'Нет контакта с выставки',
    )
    block(
      (key === 'loan' && s.funds.includes('inv')) ||
        (key === 'inv' && s.funds.includes('loan')),
      2,
      'Заём и вложения Аркадия вместе взять нельзя',
    )
    block(
      key === 'inv' && s.fork === 'own',
      1,
      'Вы решили искать деньги без Аркадия',
    )
    block(
      key === 'inv' && s.talk?.[0] === 2,
      1,
      'Вы не поддержали разговор с Аркадием',
    )
    block(s.funds.length >= 2, 2, 'Оба места заняты')
    block(
      s.funds.includes('science') || (key === 'science' && s.funds.length),
      2,
      'Исследования выбирают отдельно',
    )
  }
  if (group === 'plan') {
    block(s.plan.length >= 4, 5, 'Снимите одно из четырёх дел')
    block(
      key === 'abroad' && !s.plan.includes('patent'),
      5,
      'Сначала нужна российская заявка',
    )
    block(
      key === 'talk' &&
        s.funds.includes('industry') &&
        !s.terms.includes('publish'),
      3,
      'Публикации на паузе три года',
    )
    block(key === 'buyers' && m.exclusive, 3, 'Продажи ограничены договором')
    block(key === 'next' && !m.rescue, 4, 'Фонд не одобрит заявку: науке нужно 40% времени (30%, если заявку подготовили с Павлом или в грантовом отделе)')
    block(key === 'reserve' && m.pure, 2, 'Доплат нет: резерв формируется из доплат от продаж')
    if (m.price(key)) lack(m.price(key), m.free, 4)
  }
  if (group === 'growth') {
    const joint = ['major', 'minor'].includes(key)
    if (joint || ['license', 'transfer'].includes(key)) {
      block(m.exclusive, 3, 'Договор запрещает другого партнёра')
      block(m.shared, 3, 'Нет согласия совладельца прав')
    }
    if (joint) {
      block(m.pure, 2, 'Нет производства: совместное предприятие создают вокруг действующей установки')
      block(!s.plan.includes('abroad'), 5, 'Нет международной заявки')
      block(!m.known, 5, 'Партнёр о вас пока не знает: нужны выставка, доклад или список покупателей')
    }
    if (['license', 'transfer'].includes(key)) {
      block(!m.protectedIP, 5, 'Не подготовлена защита')
      block(!s.visits.includes('check'), 1, 'Нет независимого анализа')
    }
    if (key === 'self') {
      block(m.pure, 2, 'Для второй секции сначала нужна промышленная линия. Опытная установка продолжает работать в лаборатории')
      lack(10000, m.scale, 5)
    }
  }
  if (group === 'crisis') {
    block(s.crisis.length >= 2, 7, 'Уже выбраны два действия')
    block(
      (key === 'none' && s.crisis.length) || s.crisis.includes('none'),
      7,
      'Бездействие выбирают отдельно',
    )
    block(
      key === 'stop' && s.growth === 'minor',
      6,
      'При доле 49% партнёр отклонил остановку',
    )
    const exit = ['stop', 'sell'].includes(key)
    if (exit || ['market', 'price'].includes(key)) {
      block(!m.production, m.pure ? 2 : 6, 'Нет своего производства')
      block(
        s.crisis.some((k) => ['stop', 'sell'].includes(k)) ||
          (exit && s.crisis.some((k) => ['price', 'market'].includes(k))),
        7,
        'Сначала снимите несовместимое действие',
      )
    }
    if (key === 'market') {
      block(!s.plan.includes('buyers'), 5, 'Нет списка покупателей')
      lack(2000, m.cash - m.spending, 6)
    }
    if (key === 'research') {
      block(m.science < 40, 4, 'Нужно 40% времени на науку')
      block(m.transfer, 6, 'Права проданы партнёру')
      lack(4000, m.cash - m.spending, 6)
    }
  }
  return reasons
}
