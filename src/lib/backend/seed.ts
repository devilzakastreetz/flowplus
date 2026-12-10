/**
 * Демонстрационные данные для локального демо-режима.
 * Совпадают с наполнением supabase/schema.sql.
 */
import type { AppNotification, Feedback, HistoryEntry, Priority, Profile, Snapshot, Status, Ticket, TicketType } from '../types';
import { applyStatusTimestamps } from '../workflow';

const P = (n: number) => `00000000-0000-4000-a000-00000000000${n}`;
export const IDS = { adm: P(1), stu: P(2), e1: P(4) } as const;
type Key = keyof typeof IDS;

const H = 3_600_000;

export const SEED_PROFILES: Profile[] = [
  { id: IDS.adm, full_name: 'Сулейман Я.', email: '0001@flowpulse.kz', role: 'admin', position: 'Начальник хаба', department: 'Управление хабом', created_at: '' },
  { id: IDS.stu, full_name: 'Асанали Б.', email: '1001@flowpulse.kz', role: 'user', position: 'Кладовщик, зона приёмки', department: 'Склад', created_at: '' },
  { id: IDS.e1, full_name: 'Амир Д.', email: '2001@flowpulse.kz', role: 'staff', position: 'Инженер склада', department: 'Техническая служба', created_at: '' },
];

type Step = [Key, Status, number, string?];

interface SeedTicket {
  number: string;
  type: TicketType;
  title: string;
  category: string;
  description: string;
  location?: string;
  solution?: string;
  expected_effect?: string;
  priority: Priority;
  author: Key;
  assignee?: Key;
  deadlineH?: number;
  before?: string;
  after?: string;
  report?: string;
  delay?: string;
  feasibility?: string;
  resources?: string;
  risks?: string;
  admin_comment?: string;
  rejection?: string;
  return_reason?: string;
  is_repeat?: boolean;
  path: Step[];
  feedback?: [number, string];
}

const SEED: SeedTicket[] = [
  {
    number: 'PRB-001', type: 'problem', title: 'Сбой сканера штрих-кодов в зоне приёмки', category: 'WMS и IT-системы',
    description: 'ТСД на линии приёмки №2 не считывает штрих-коды EAN-13 с паллетных этикеток. Приёмка идёт вручную, у ворот очередь из 3 фур.',
    location: 'Зона приёмки, ворота №1', solution: 'Проверить прошивку и заменить сканирующий модуль', priority: 'high',
    author: 'stu', before: '/demo/scanner-before.svg',
    path: [['stu', 'Новая', 0.7, 'Заявка о проблеме создана']],
  },
  {
    number: 'PRB-002', type: 'problem', title: 'Неисправен гидравлический доклевеллер на рампе №3', category: 'Зона погрузки-разгрузки',
    description: 'Платформа доклевеллера не поднимается до уровня кузова, гидравлика гудит. Отгрузка на рампе №3 остановлена, машины переводим на рампу №2.',
    location: 'Рампа №3', priority: 'critical', author: 'stu', assignee: 'e1', deadlineH: 5, before: '/demo/dock-before.svg',
    path: [['stu', 'Новая', 7, 'Заявка о проблеме создана'], ['adm', 'На рассмотрении', 6.7, 'Критично: отгрузка остановлена'], ['adm', 'Назначен исполнитель', 6.5, 'Исполнитель: Амир Д.'], ['e1', 'Принята в работу', 5, 'Диагностика: износ уплотнений цилиндра']],
  },
  {
    number: 'PRB-003', type: 'problem', title: 'Течь гидравлики у ричтрака в секторе B', category: 'Складское оборудование',
    description: 'Под ричтраком №7 масляное пятно, на полу скользко. Техника выведена из работы, сектор B обслуживается одним погрузчиком.',
    location: 'Сектор B, стеллаж 12', priority: 'high', author: 'stu', assignee: 'e1', deadlineH: 24,
    before: '/demo/forklift-before.svg', after: '/demo/forklift-after.svg',
    report: 'Заменён шланг высокого давления, долито масло HLP-46, пятно убрано сорбентом. Тестовый подъём 1200 кг — течи нет.',
    path: [['stu', 'Новая', 48, 'Заявка о проблеме создана'], ['adm', 'Назначен исполнитель', 46, 'Исполнитель: Амир Д.'], ['e1', 'Принята в работу', 30], ['e1', 'На проверке', 3, 'Заменён шланг, течи нет']],
  },
  {
    number: 'PRB-004', type: 'problem', title: 'Не работает освещение в зоне кросс-докинга', category: 'Безопасность',
    description: 'Не горят 6 светильников над проездом погрузчиков, ночная смена работает в полутьме.',
    location: 'Зона кросс-докинга', priority: 'high', author: 'stu', assignee: 'e1', deadlineH: -24,
    before: '/demo/light-before.svg', after: '/demo/light-after.svg', report: 'Заменены 6 светильников LED 150 Вт, проверена линия питания и автомат щита ЩО-3.',
    path: [['stu', 'Новая', 72, 'Заявка о проблеме создана'], ['adm', 'Назначен исполнитель', 69, 'Исполнитель: Амир Д.'], ['e1', 'Принята в работу', 60], ['e1', 'На проверке', 34, 'Заменены 6 светильников'], ['adm', 'Выполнена', 30, 'Отчёт принят']],
  },
  {
    number: 'PRB-005', type: 'problem', title: 'Зависает печать транспортных накладных в WMS', category: 'WMS и IT-системы',
    description: 'При печати пакета ТТН больше 20 штук модуль печати WMS зависает на 5–7 минут. Водители ждут документы.',
    location: 'Зона отгрузки, пост логиста', priority: 'high', author: 'stu', assignee: 'e1', deadlineH: 20, before: '/demo/generic-before.svg',
    path: [['stu', 'Новая', 5, 'Заявка о проблеме создана'], ['adm', 'Назначен исполнитель', 4, 'Исполнитель: Амир Д.']],
  },
  {
    number: 'PRB-006', type: 'problem', title: 'Повреждено ограждение стеллажа в секторе C', category: 'Безопасность',
    description: 'Погрузчик задел защитный отбойник, стойка стеллажа деформирована. Ряд закрыт лентой.',
    location: 'Сектор C, ряд 4', priority: 'critical', author: 'stu', assignee: 'e1', deadlineH: -216,
    before: '/demo/rack-before.svg', after: '/demo/rack-after.svg', report: 'Стойка заменена, установлен новый отбойник, проведена проверка нагрузки.',
    path: [['stu', 'Новая', 240, 'Заявка о проблеме создана'], ['adm', 'Назначен исполнитель', 238, 'Исполнитель: Амир Д.'], ['e1', 'Принята в работу', 236], ['e1', 'На проверке', 222, 'Стойка заменена'], ['adm', 'Выполнена', 220, 'Отчёт принят'], ['stu', 'Закрыта', 216, 'Оценка: 5']],
    feedback: [5, 'Быстро и аккуратно, погрузчики снова ездят без объезда.'],
  },
  {
    number: 'PRB-007', type: 'problem', title: 'Неоптимальный маршрут доставки в Наурызбайский район', category: 'Транспорт и маршруты',
    description: 'Машины маршрута №14 возвращаются через центр города: лишние 20+ км и опоздания в окна доставки.',
    location: 'Маршрут №14', priority: 'medium', author: 'stu', assignee: 'e1', deadlineH: -336,
    before: '/demo/route-before.svg', after: '/demo/route-after.svg', report: 'Маршрут перестроен через ВОАД, добавлена точка дозаправки.',
    path: [['stu', 'Новая', 480, 'Заявка о проблеме создана'], ['adm', 'Назначен исполнитель', 456, 'Исполнитель: Амир Д.'], ['e1', 'Принята в работу', 432], ['e1', 'На проверке', 384, 'Маршрут перестроен через ВОАД'], ['adm', 'Выполнена', 360, 'Отчёт принят'], ['stu', 'Закрыта', 336, 'Оценка: 4']],
    feedback: [4, 'Маршрут стал короче на 14 км, но окна доставки всё ещё узкие.'],
  },
  {
    number: 'KZN-001', type: 'kaizen', title: 'Цветовая разметка и QR-навигация в зоне комплектации', category: 'Организация процессов',
    description: 'Комплектовщики тратят до 25% смены на поиск ячеек: адресация на стеллажах выцвела, новые сотрудники путают ряды.',
    location: 'Зона комплектации, сектора A–C',
    solution: 'Нанести цветовую напольную разметку по зонам (A — синий, B — зелёный, C — жёлтый) и QR-коды на торцах стеллажей с переходом к карте ячеек в WMS.',
    expected_effect: 'Комплектация быстрее на 18%, ошибок отбора меньше на 30%, адаптация новичков за 4 смены вместо 10.',
    priority: 'medium', author: 'stu',
    path: [['stu', 'Новая', 24, 'Kaizen-идея подана'], ['adm', 'На рассмотрении', 20, 'Оцениваем стоимость разметки']],
  },
  {
    number: 'KZN-002', type: 'kaizen', title: 'Перенос зоны упаковки ближе к рампам отгрузки', category: 'Организация процессов',
    description: 'Упакованные паллеты везут через весь склад: 2,1 км лишнего пробега погрузчика за смену.',
    location: 'Зона упаковки → Рампа №2', solution: 'Перенести 3 стола упаковки к рампе №2, освободившееся место отдать под буфер приёмки.',
    expected_effect: 'Минус 12 минут на отгрузку одной машины, пробег погрузчиков меньше на 2,1 км в смену.',
    priority: 'medium', author: 'stu', assignee: 'e1', deadlineH: 96,
    feasibility: 'Целесообразно: перенос за одну ночную смену', resources: 'Бригада из 3 человек, 1 смена', risks: 'Временная теснота у рампы №2', admin_comment: 'Одобрено, план на эту неделю',
    path: [['stu', 'Новая', 144, 'Kaizen-идея подана'], ['adm', 'Одобрено', 120, 'Одобрено, план на эту неделю'], ['adm', 'Запланировано', 120, 'Исполнитель: Амир Д.'], ['e1', 'На этапе внедрения', 72, 'Столы переносим ночью']],
  },
  {
    number: 'KZN-003', type: 'kaizen', title: 'Электронный чек-лист приёмки ТС на планшете', category: 'WMS и IT-системы',
    description: 'Бумажные акты приёмки теряются, фото пломб не сохраняются, спорные случаи с перевозчиками решаются неделями.',
    location: 'Зона приёмки', solution: 'Чек-лист в планшете с обязательной фотофиксацией пломб и выгрузкой в WMS.',
    expected_effect: 'Отказ от бумажных актов, минус 7 минут на приёмку одной машины, доказательная база по претензиям.',
    priority: 'medium', author: 'stu', assignee: 'e1', deadlineH: -288, report: 'Чек-лист запущен на 4 планшетах, обучены 12 кладовщиков.',
    feasibility: 'Высокая', resources: '4 планшета, 2 дня настройки', risks: 'Нет', admin_comment: 'Внедрено, отличный результат',
    path: [['stu', 'Новая', 600, 'Kaizen-идея подана'], ['adm', 'Одобрено', 576], ['adm', 'Запланировано', 576, 'Исполнитель: Амир Д.'], ['e1', 'На этапе внедрения', 528], ['e1', 'На проверке', 336, 'Чек-лист на 4 планшетах'], ['adm', 'Внедрено', 312, 'Отличный результат'], ['stu', 'Закрыта', 288, 'Оценка: 5']],
    feedback: [5, 'Приёмка стала заметно быстрее, спорных актов больше нет.'],
  },
  {
    number: 'KZN-004', type: 'kaizen', title: 'Закупка роботов-тележек AMR для перемещения паллет', category: 'Складское оборудование',
    description: 'Не хватает водителей погрузчиков в ночную смену.', location: 'Весь склад',
    solution: 'Купить 6 автономных мобильных роботов для внутренних перемещений.', expected_effect: 'Снижение потребности в водителях погрузчиков на 3 ставки.',
    priority: 'low', author: 'stu', rejection: 'Бюджет на этот год исчерпан; вернёмся к идее при планировании следующего года',
    path: [['stu', 'Новая', 432, 'Kaizen-идея подана'], ['adm', 'Отклонено', 408, 'Бюджет на этот год исчерпан']],
  },
];

const SEED_NOTIFICATIONS: [Key, string, string, boolean, number][] = [
  ['stu', 'PRB-004', '#PRB-004 · Выполнена', false, 30],
  ['stu', 'PRB-002', '#PRB-002 · Принята в работу', false, 5],
  ['stu', 'KZN-002', '#KZN-002 · На этапе внедрения', true, 72],
  ['stu', 'KZN-004', '#KZN-004 · Отклонено', true, 408],
  ['e1', 'PRB-005', 'Новая задача #PRB-005', false, 4],
  ['e1', 'PRB-002', 'Новая задача #PRB-002', true, 6.5],
  ['adm', 'PRB-001', '#PRB-001 · Новая', false, 0.7],
  ['adm', 'PRB-003', '#PRB-003 · На проверке', false, 3],
  ['adm', 'KZN-001', '#KZN-001 · Новая', true, 24],
];

export function buildSeed(): Snapshot & { seq: { prb: number; kzn: number; history: number; notification: number; feedback: number } } {
  const now = Date.now();
  const iso = (hAgo: number) => new Date(now - hAgo * H).toISOString();
  const tickets: Ticket[] = [];
  const history: HistoryEntry[] = [];
  const feedback: Feedback[] = [];
  const notifications: AppNotification[] = [];
  let hid = 1;

  SEED.forEach((s, idx) => {
    const id = `10000000-0000-4000-b000-${String(idx + 1).padStart(12, '0')}`;
    let t: Ticket = {
      id,
      number: s.number,
      type: s.type,
      title: s.title,
      category: s.category,
      description: s.description,
      location: s.location ?? null,
      solution: s.solution ?? null,
      expected_effect: s.expected_effect ?? null,
      priority: s.priority,
      status: 'Новая',
      author_id: IDS[s.author],
      assignee_id: s.assignee ? IDS[s.assignee] : null,
      deadline: s.deadlineH !== undefined ? new Date(now + s.deadlineH * H).toISOString() : null,
      photo_before_url: s.before ?? null,
      photo_after_url: s.after ?? null,
      report_comment: s.report ?? null,
      delay_reason: s.delay ?? null,
      feasibility: s.feasibility ?? null,
      resources: s.resources ?? null,
      risks: s.risks ?? null,
      admin_comment: s.admin_comment ?? null,
      rejection_reason: s.rejection ?? null,
      return_reason: s.return_reason ?? null,
      status_comment: null,
      is_repeat: !!s.is_repeat,
      created_at: iso(s.path[0][2]),
      updated_at: iso(s.path[0][2]),
      first_reaction_at: null,
      assigned_at: null,
      accepted_at: null,
      completed_at: null,
      closed_at: null,
    };
    let prev: Status | null = null;
    for (const [actor, status, hAgo, comment] of s.path) {
      const at = iso(hAgo);
      if (prev) t = applyStatusTimestamps(t, { ...t, status }, at);
      t.status = status;
      t.updated_at = at;
      history.push({ id: hid++, ticket_id: id, actor_id: IDS[actor], old_status: prev, new_status: status, comment: comment ?? null, created_at: at });
      prev = status;
    }
    tickets.push(t);
    if (s.feedback) {
      feedback.push({ id: feedback.length + 1, ticket_id: id, author_id: t.author_id, rating: s.feedback[0], comment: s.feedback[1], created_at: t.closed_at ?? t.updated_at });
    }
  });

  SEED_NOTIFICATIONS.forEach(([who, num, title, read, hAgo], i) => {
    const t = tickets.find((x) => x.number === num)!;
    notifications.push({ id: i + 1, user_id: IDS[who], ticket_id: t.id, title, body: t.title, is_read: read, created_at: iso(hAgo) });
  });

  const profiles = SEED_PROFILES.map((p) => ({ ...p, created_at: iso(24 * 60) }));
  tickets.sort((a, b) => b.created_at.localeCompare(a.created_at));

  return {
    profiles,
    tickets,
    history,
    notifications,
    feedback,
    seq: { prb: 7, kzn: 4, history: hid, notification: notifications.length + 1, feedback: feedback.length + 1 },
  };
}
