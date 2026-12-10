import { createContext, useContext, useState, type ReactNode } from 'react';
import {
  Bell,
  CircleHelp,
  History,
  MoreHorizontal,
  ClipboardCheck,
  Eye,
  EyeOff,
  Home,
  Inbox,
  Layers,
  ListChecks,
  LogOut,
  PlusCircle,
  RefreshCw,
  User,
  Wrench,
} from 'lucide-react';
import { useAuth, useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { APP_NAME } from '../lib/constants';
import { backend } from '../lib/api';
import { cn } from '../lib/utils';
import { TicketSheet } from '../components/TicketDetail';
import { Modal } from '../components/ui';
import { HowItWorks } from '../pages/Login';
import { UserHome } from './UserHome';
import { NewTicket } from './NewTicket';
import { MyTickets } from './MyTickets';
import { NotificationsPage } from './NotificationsPage';
import { ProfilePage } from './ProfilePage';
import { StaffTasks } from './StaffTasks';
import { AdminInbox, AdminReview, AdminAll } from './AdminMobile';

export type TabId = 'home' | 'mine' | 'new' | 'notifications' | 'profile' | 'tasks' | 'inbox' | 'review' | 'all';

interface MobileCtxValue {
  hidden: boolean;
  setTab: (t: TabId) => void;
  newType: 'problem' | 'kaizen';
  startNew: (type: 'problem' | 'kaizen') => void;
  showHelp: () => void;
}
const MobileCtx = createContext<MobileCtxValue>({ hidden: false, setTab: () => {}, newType: 'problem', startNew: () => {}, showHelp: () => {} });
export const useMobile = () => useContext(MobileCtx);

interface Tab {
  id: TabId;
  label: string;
  icon: ReactNode;
}

export function MobileApp() {
  const me = useMe();
  const { signOut } = useAuth();
  const data = useData();
  const [hidden, setHidden] = useState(false);
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const [newType, setNewType] = useState<'problem' | 'kaizen'>('problem');

  const tabs: Tab[] =
    me.role === 'user'
      ? [
          { id: 'home', label: 'Главная', icon: <Home /> },
          { id: 'mine', label: 'Заявки', icon: <ListChecks /> },
          { id: 'new', label: 'Сообщить', icon: <PlusCircle /> },
          { id: 'notifications', label: 'Уведомления', icon: <Bell /> },
          { id: 'profile', label: 'Профиль', icon: <User /> },
        ]
      : me.role === 'staff'
        ? [
            { id: 'tasks', label: 'Задачи', icon: <Wrench /> },
            { id: 'notifications', label: 'Уведомления', icon: <Bell /> },
            { id: 'profile', label: 'Профиль', icon: <User /> },
          ]
        : [
            { id: 'inbox', label: 'Входящие', icon: <Inbox /> },
            { id: 'review', label: 'Проверка', icon: <ClipboardCheck /> },
            { id: 'all', label: 'Все', icon: <Layers /> },
            { id: 'notifications', label: 'Уведомления', icon: <Bell /> },
          ];
  const [tab, setTab] = useState<TabId>(tabs[0].id);

  const startNew = (type: 'problem' | 'kaizen') => {
    setNewType(type);
    setTab('new');
  };

  let page: ReactNode;
  switch (tab) {
    case 'home': page = <UserHome />; break;
    case 'mine': page = <MyTickets />; break;
    case 'new': page = <NewTicket key={newType} initialType={newType} onDone={() => setTab('mine')} />; break;
    case 'notifications': page = <NotificationsPage />; break;
    case 'profile': page = <ProfilePage />; break;
    case 'tasks': page = <StaffTasks />; break;
    case 'inbox': page = <AdminInbox />; break;
    case 'review': page = <AdminReview />; break;
    case 'all': page = <AdminAll />; break;
  }

  const activeTasks = data.tickets.filter((t) => t.assignee_id === me.id && ['Назначен исполнитель', 'Принята в работу', 'Возвращена на доработку'].includes(t.status)).length;

  return (
    <MobileCtx.Provider value={{ hidden, setTab, newType, startNew, showHelp: () => setHelp(true) }}>
      <div className="min-h-dvh bg-ice sm:py-6">
        <div className="relative mx-auto min-h-dvh max-w-[480px] overflow-hidden bg-white sm:min-h-[calc(100dvh-3rem)] sm:rounded-[40px] sm:shadow-2xl sm:shadow-slate-300">
          {/* ---------- Шапка: круглые мягкие кнопки, как в кошельке ---------- */}
          <header className="flex items-center justify-between px-5 pb-1 pt-[calc(env(safe-area-inset-top)+0.9rem)]">
            <button
              onClick={() => setHidden((h) => !h)}
              aria-label={hidden ? 'Показать цифры' : 'Скрыть цифры'}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-coral-soft text-coral transition hover:brightness-95 [&_svg]:h-[22px] [&_svg]:w-[22px]"
            >
              {hidden ? <EyeOff /> : <Eye />}
            </button>
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setMenu(true)}
                aria-label="Меню"
                className="flex h-12 w-12 items-center justify-center rounded-full bg-coral-soft text-coral transition hover:brightness-95 [&_svg]:h-6 [&_svg]:w-6"
              >
                <MoreHorizontal />
              </button>
              <button
                onClick={() => setTab('notifications')}
                aria-label="Уведомления"
                className="relative flex h-12 w-12 items-center justify-center rounded-full bg-coral-soft text-coral transition hover:brightness-95 [&_svg]:h-[22px] [&_svg]:w-[22px]"
              >
                <History />
                {data.unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-coral px-1 text-[10px] font-bold text-white">
                    {data.unread}
                  </span>
                )}
              </button>
            </div>
          </header>

          <main key={tab} className="sheet-in px-5 pb-36 pt-2">{page}</main>

          {/* ---------- Плавающее нижнее меню ---------- */}
          <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[480px] px-4 pb-[calc(env(safe-area-inset-bottom)+0.9rem)]">
            <div className="flex h-[72px] items-center justify-around rounded-full bg-white/90 px-2 shadow-[0_12px_40px_rgba(17,18,20,0.14)] ring-1 ring-black/[0.04] backdrop-blur-xl">
              {tabs.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      if (t.id === 'new') setNewType('problem');
                      setTab(t.id);
                    }}
                    aria-label={t.label}
                    title={t.label}
                    className={cn(
                      'relative flex h-[56px] w-[64px] items-center justify-center rounded-full transition [&_svg]:h-[27px] [&_svg]:w-[27px]',
                      active ? 'bg-coral-soft text-coral [&_svg]:stroke-[2.4]' : 'text-slate-400 hover:text-slate-600 [&_svg]:stroke-[2]',
                    )}
                  >
                    {t.icon}
                    <span className="sr-only">{t.label}</span>
                    {t.id === 'notifications' && data.unread > 0 && (
                      <span className="absolute right-3 top-2.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-coral" />
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          <TicketSheet />

          <Modal open={menu} onClose={() => setMenu(false)} title={me.full_name}>
            <div className="space-y-2">
              <MenuItem icon={<User />} label="Мой профиль" onClick={() => { setTab('profile'); setMenu(false); }} />
              <MenuItem icon={<RefreshCw />} label="Обновить данные" onClick={() => { void data.refresh(); setMenu(false); }} />
              <MenuItem icon={<CircleHelp />} label="Как работает FlowPulse" onClick={() => { setHelp(true); setMenu(false); }} />
              <MenuItem icon={<LogOut />} label="Выйти" danger onClick={() => void signOut()} />
              <p className="flex items-center justify-center gap-1.5 pt-2 text-center text-xs text-slate-400">
                <span className={cn('h-2 w-2 rounded-full', backend.mode !== 'supabase' || data.online ? 'bg-mint' : 'bg-amber-400')} />
                {APP_NAME} · {backend.mode === 'supabase' ? (data.online ? 'синхронизация включена' : 'подключение…') : 'демо-режим'}
              </p>
            </div>
          </Modal>
          <Modal open={help} onClose={() => setHelp(false)} title="Как работает FlowPulse">
            <HowItWorks />
          </Modal>
        </div>
      </div>
    </MobileCtx.Provider>
  );
}

function MenuItem({ icon, label, onClick, danger }: { icon: ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-2xl bg-ice px-4 py-4 text-left font-display text-[16px] font-extrabold transition hover:bg-slate-100 [&_svg]:h-5 [&_svg]:w-5',
        danger ? 'text-coral' : 'text-ink',
      )}
    >
      {icon}
      {label}
    </button>
  );
}
