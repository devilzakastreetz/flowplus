import type { Priority, Role, Status, TicketType } from './types';

export const APP_NAME = 'FlowPulse';
export const UNIVERSITY = 'Kaizen-система логистического хаба';
/** Домен логинов: «1001» → 1001@flowpulse.kz */
export const LOGIN_DOMAIN = 'flowpulse.kz';

export const CATEGORIES = [
  'Складское оборудование',
  'Зона погрузки-разгрузки',
  'WMS и IT-системы',
  'Транспорт и маршруты',
  'Безопасность',
  'Организация процессов',
] as const;

/** Частые места на складе — подсказки при создании заявки */
export const LOCATIONS = [
  'Зона приёмки, ворота №1',
  'Рампа №1',
  'Рампа №2',
  'Рампа №3',
  'Сектор B, стеллаж 12',
  'Сектор C, ряд 4',
  'Зона кросс-докинга',
  'Зона комплектации',
  'Зона упаковки',
  'Парковка ТС',
  'Серверная WMS',
];

export const PROBLEM_FLOW: Status[] = [
  'Новая',
  'На рассмотрении',
  'Назначен исполнитель',
  'Принята в работу',
  'На проверке',
  'Выполнена',
  'Закрыта',
];

export const KAIZEN_FLOW: Status[] = [
  'Новая',
  'На рассмотрении',
  'Одобрено',
  'Запланировано',
  'На этапе внедрения',
  'На проверке',
  'Внедрено',
  'Закрыта',
];

export const ALL_STATUSES: Status[] = [
  'Новая',
  'На рассмотрении',
  'Назначен исполнитель',
  'Принята в работу',
  'Одобрено',
  'Отклонено',
  'Запланировано',
  'На этапе внедрения',
  'На проверке',
  'Выполнена',
  'Внедрено',
  'Закрыта',
  'Возвращена на доработку',
];

/** Статусы, в которых работа завершена (для расчёта просрочки) */
export const DONE_STATUSES: Status[] = ['Выполнена', 'Внедрено', 'Закрыта', 'Отклонено'];

/** Регламент переходов — зеркало таблицы public.workflow_transitions */
export const TRANSITIONS: { type: TicketType; from: Status; to: Status; role: Role }[] = [
  { type: 'problem', from: 'Новая', to: 'На рассмотрении', role: 'admin' },
  { type: 'problem', from: 'Новая', to: 'Назначен исполнитель', role: 'admin' },
  { type: 'problem', from: 'На рассмотрении', to: 'Назначен исполнитель', role: 'admin' },
  { type: 'problem', from: 'На проверке', to: 'Выполнена', role: 'admin' },
  { type: 'problem', from: 'На проверке', to: 'Возвращена на доработку', role: 'admin' },
  { type: 'problem', from: 'Возвращена на доработку', to: 'Назначен исполнитель', role: 'admin' },
  { type: 'problem', from: 'Выполнена', to: 'Закрыта', role: 'admin' },
  { type: 'problem', from: 'Назначен исполнитель', to: 'Принята в работу', role: 'staff' },
  { type: 'problem', from: 'Принята в работу', to: 'На проверке', role: 'staff' },
  { type: 'problem', from: 'Возвращена на доработку', to: 'Принята в работу', role: 'staff' },
  { type: 'problem', from: 'Возвращена на доработку', to: 'На проверке', role: 'staff' },
  { type: 'problem', from: 'Выполнена', to: 'Закрыта', role: 'user' },
  { type: 'problem', from: 'Выполнена', to: 'Возвращена на доработку', role: 'user' },
  { type: 'kaizen', from: 'Новая', to: 'На рассмотрении', role: 'admin' },
  { type: 'kaizen', from: 'Новая', to: 'Одобрено', role: 'admin' },
  { type: 'kaizen', from: 'Новая', to: 'Отклонено', role: 'admin' },
  { type: 'kaizen', from: 'На рассмотрении', to: 'Одобрено', role: 'admin' },
  { type: 'kaizen', from: 'На рассмотрении', to: 'Отклонено', role: 'admin' },
  { type: 'kaizen', from: 'Одобрено', to: 'Запланировано', role: 'admin' },
  { type: 'kaizen', from: 'На проверке', to: 'Внедрено', role: 'admin' },
  { type: 'kaizen', from: 'На проверке', to: 'Возвращена на доработку', role: 'admin' },
  { type: 'kaizen', from: 'Возвращена на доработку', to: 'Запланировано', role: 'admin' },
  { type: 'kaizen', from: 'Внедрено', to: 'Закрыта', role: 'admin' },
  { type: 'kaizen', from: 'Одобрено', to: 'Запланировано', role: 'staff' },
  { type: 'kaizen', from: 'Запланировано', to: 'На этапе внедрения', role: 'staff' },
  { type: 'kaizen', from: 'На этапе внедрения', to: 'На проверке', role: 'staff' },
  { type: 'kaizen', from: 'Возвращена на доработку', to: 'На этапе внедрения', role: 'staff' },
  { type: 'kaizen', from: 'Возвращена на доработку', to: 'На проверке', role: 'staff' },
  { type: 'kaizen', from: 'Внедрено', to: 'Закрыта', role: 'user' },
  { type: 'kaizen', from: 'Внедрено', to: 'Возвращена на доработку', role: 'user' },
];

export const STATUS_STYLE: Record<Status, string> = {
  'Новая': 'bg-coral-soft text-coral-deep',
  'На рассмотрении': 'bg-amber-100 text-amber-800',
  'Назначен исполнитель': 'bg-violet-100 text-violet-700',
  'Принята в работу': 'bg-azure-soft text-azure-deep',
  'Одобрено': 'bg-azure-soft text-azure-deep',
  'Отклонено': 'bg-slate-100 text-slate-500',
  'Запланировано': 'bg-violet-100 text-violet-700',
  'На этапе внедрения': 'bg-azure-soft text-azure-deep',
  'На проверке': 'bg-amber-100 text-amber-800',
  'Выполнена': 'bg-mint-soft text-mint-deep',
  'Внедрено': 'bg-mint-soft text-mint-deep',
  'Закрыта': 'bg-slate-100 text-slate-600',
  'Возвращена на доработку': 'bg-coral-soft text-coral-deep',
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
  critical: 'Критический',
};

export const PRIORITY_STYLE: Record<Priority, string> = {
  low: 'bg-slate-100 text-slate-600',
  medium: 'bg-azure-soft text-azure-deep',
  high: 'bg-amber-100 text-amber-800',
  critical: 'bg-coral text-white',
};

export const ROLE_LABEL: Record<Role, string> = {
  user: 'Сотрудник',
  staff: 'Персонал',
  admin: 'Администратор',
};

export const ROLE_DESCRIPTION: Record<Role, string> = {
  user: 'Сотрудник склада · сообщает о проблемах и предлагает идеи',
  staff: 'Персонал · устраняет проблемы и внедряет идеи',
  admin: 'Начальник хаба · распределяет и проверяет',
};

export const TYPE_LABEL: Record<TicketType, string> = {
  problem: 'Проблема',
  kaizen: 'Kaizen-идея',
};

export const DEMO_PASSWORD = '0000';

export const DEMO_ACCOUNTS: { role: Role; email: string; name: string; hint: string }[] = [
  { role: 'user', email: '1001@flowpulse.kz', name: 'Асанали Б.', hint: 'Кладовщик' },
  { role: 'staff', email: '2001@flowpulse.kz', name: 'Амир Д.', hint: 'Инженер склада' },
  { role: 'admin', email: '0001@flowpulse.kz', name: 'Сулейман Я.', hint: 'Начальник хаба' },
];

/** Текст истории и уведомлений для экрана */
export const wording = (s: string | null | undefined) =>
  s ?? '';
