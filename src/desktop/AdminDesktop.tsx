import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  ClipboardList,
  History,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  MessageSquareHeart,
  Smartphone,
  Timer,
  Users,
  X,
} from 'lucide-react';
import { useAuth, useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { backend } from '../lib/api';
import { APP_NAME, UNIVERSITY, wording } from '../lib/constants';
import { cn, timeAgo } from '../lib/utils';
import { IS_DESKTOP_APP } from '../lib/device';
import { AdminDeviceCard } from '../components/AdminDeviceCard';
import { Avatar } from '../components/ui';
import { Logo } from '../components/Logo';
import { TicketDetail } from '../components/TicketDetail';
import {
  AnalyticsModule,
  AuditModule,
  ControlModule,
  DashboardModule,
  FeedbackModule,
  KaizenModule,
  ProblemsModule,
  StaffModule,
} from './modules';
import { isOverdue, isStaffActive } from '../lib/workflow';

type ModuleId = 'dashboard' | 'problems' | 'kaizen' | 'staff' | 'control' | 'feedback' | 'analytics' | 'audit';

export function AdminDesktop({ onMobile }: { onMobile?: () => void }) {
  const me = useMe();
  const { signOut } = useAuth();
  const data = useData();
  const [mod, setMod] = useState<ModuleId>('dashboard');
  const [bell, setBell] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const counts: Partial<Record<ModuleId, number>> = {
    problems: data.tickets.filter((t) => t.type === 'problem' && t.status === 'Новая').length,
    kaizen: data.tickets.filter((t) => t.type === 'kaizen' && (t.status === 'Новая' || t.status === 'На рассмотрении')).length,
    control: data.tickets.filter((t) => isStaffActive(t) && isOverdue(t)).length,
  };

  const nav: { id: ModuleId; label: string; icon: ReactNode }[] = [
    { id: 'dashboard', label: 'Главная панель', icon: <LayoutDashboard /> },
    { id: 'problems', label: 'Проблемы', icon: <ClipboardList /> },
    { id: 'kaizen', label: 'Kaizen-идеи', icon: <Lightbulb /> },
    { id: 'staff', label: 'Персонал', icon: <Users /> },
    { id: 'control', label: 'Контроль исполнения', icon: <Timer /> },
    { id: 'feedback', label: 'Обратная связь', icon: <MessageSquareHeart /> },
    { id: 'analytics', label: 'Аналитика', icon: <BarChart3 /> },
    { id: 'audit', label: 'История операций', icon: <History /> },
  ];

  let page: ReactNode;
  switch (mod) {
    case 'dashboard': page = <DashboardModule go={(m) => setMod(m as ModuleId)} />; break;
    case 'problems': page = <ProblemsModule />; break;
    case 'kaizen': page = <KaizenModule />; break;
    case 'staff': page = <StaffModule />; break;
    case 'control': page = <ControlModule />; break;
    case 'feedback': page = <FeedbackModule />; break;
    case 'analytics': page = <AnalyticsModule />; break;
    case 'audit': page = <AuditModule />; break;
  }

  const open = data.openTicketId ? data.ticketById.get(data.openTicketId) : null;

  return (
    <div className="flex min-h-dvh bg-ice">
      {/* ------------------------------ Сайдбар ------------------------------ */}
      <aside className="sticky top-0 flex h-dvh w-[272px] shrink-0 flex-col border-r border-slate-200/70 bg-white px-4 py-5 text-ink">
        <div className="flex items-center gap-3 px-2">
          <Logo size={42} />
          <div>
            <p className="font-display text-[20px] font-black leading-tight text-ink">{APP_NAME}</p>
            <p className="text-xs font-medium text-slate-400">Админ-панель хаба</p>
          </div>
        </div>
        <nav className="mt-8 flex-1 space-y-1 overflow-y-auto">
          {nav.map((n, i) => (
            <button
              key={n.id}
              onClick={() => { setMod(n.id); data.openTicket(null); }}
              className={cn(
                'flex w-full items-center gap-3 rounded-full px-4 py-3 text-left font-display text-[15px] font-extrabold transition [&_svg]:h-[19px] [&_svg]:w-[19px] [&_svg]:stroke-[2.2]',
                mod === n.id ? 'bg-ink text-white' : 'text-slate-500 hover:bg-ice hover:text-ink',
              )}
            >
              <span className={cn(mod === n.id ? 'text-white' : 'text-slate-400')}>{n.icon}</span>
              <span className="flex-1">{n.label}</span>
              {!!counts[n.id] && (
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-bold', n.id === 'control' ? 'bg-coral text-white' : n.id === 'kaizen' ? 'bg-mint text-white' : 'bg-azure text-white')}>
                  {counts[n.id]}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <AdminDeviceCard />
          {onMobile && !IS_DESKTOP_APP && (
            <button onClick={onMobile} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">
              <Smartphone className="h-[18px] w-[18px] text-slate-400" /> Мобильный режим
            </button>
          )}
          <div className="flex items-center gap-3 rounded-[20px] bg-ice p-3">
            <Avatar profile={me} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-[15px] font-extrabold text-ink">{me.full_name}</p>
              <p className="truncate text-xs text-slate-500">{me.position ?? 'Администратор'}</p>
            </div>
            <button onClick={() => void signOut()} title="Выйти" className="rounded-full p-2 text-slate-400 hover:bg-white hover:text-ink">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ------------------------------ Контент ------------------------------ */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 bg-ice/90 px-8 backdrop-blur">
          <p className="text-sm text-slate-500">
            {IS_DESKTOP_APP ? 'FlowPulse Admin · приложение для ПК' : 'Админ-панель'} · <span className="font-medium text-ink">{nav.find((n) => n.id === mod)?.label}</span>
          </p>
          <div className="flex items-center gap-3">
            <span className={cn('inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold', data.online ? 'bg-white text-ink' : 'bg-amber-50 text-amber-700')}>
              <span className={cn('h-2 w-2 rounded-full', data.online ? 'pulse-dot bg-mint' : 'bg-amber-500')} />
              {backend.mode === 'supabase' ? (data.online ? 'Синхронизация · онлайн' : 'Подключение…') : 'Демо-режим · синхронизация вкладок'}
            </span>
            <div className="relative" ref={bellRef}>
              <button onClick={() => setBell((b) => !b)} className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink hover:bg-slate-100" aria-label="Уведомления">
                <Bell className="h-5 w-5" />
                {data.unread > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">{data.unread}</span>
                )}
              </button>
              {bell && (
                <div className="absolute right-0 top-12 w-96 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                  <div className="flex items-center justify-between px-3 py-2">
                    <p className="font-semibold text-ink">Уведомления</p>
                    {data.unread > 0 && (
                      <button className="text-xs font-semibold text-ink underline underline-offset-2" onClick={() => void data.markRead(data.notifications.filter((n) => !n.is_read).map((n) => n.id))}>
                        Прочитать все
                      </button>
                    )}
                  </div>
                  <ul className="max-h-96 overflow-y-auto">
                    {data.notifications.slice(0, 30).map((n) => (
                      <li key={n.id}>
                        <button
                          onClick={() => {
                            if (!n.is_read) void data.markRead([n.id]);
                            if (n.ticket_id) data.openTicket(n.ticket_id);
                            setBell(false);
                          }}
                          className={cn('flex w-full gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50', !n.is_read && 'bg-sky-50')}
                        >
                          <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.is_read ? 'bg-slate-200' : 'bg-pink-500')} />
                          <span className="min-w-0">
                            <span className="block text-sm font-medium text-ink">{wording(n.title)}</span>
                            <span className="block truncate text-xs text-slate-500">{wording(n.body)}</span>
                            <span className="text-[11px] text-slate-400">{timeAgo(n.created_at)}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                    {!data.notifications.length && <li className="px-3 py-6 text-center text-sm text-slate-400">Нет уведомлений</li>}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-8">{page}</main>
      </div>

      {/* --------------------------- Карточка заявки --------------------------- */}
      {open && (
        <>
          <div className="fixed inset-0 z-30 bg-ink/20" onClick={() => data.openTicket(null)} />
          <aside className="drawer-in fixed right-0 top-0 z-40 h-dvh w-full max-w-[560px] overflow-y-auto bg-white px-6 shadow-2xl">
            <TicketDetail ticket={open} onClose={() => data.openTicket(null)} />
          </aside>
        </>
      )}
    </div>
  );
}
