import { AlertTriangle, BellOff, CheckCheck, Lightbulb } from 'lucide-react';
import { useData } from '../context/DataContext';
import { Empty } from '../components/ui';
import { cn, timeAgo } from '../lib/utils';
import { wording } from '../lib/constants';

export function NotificationsPage() {
  const { notifications, markRead, openTicket, unread } = useData();
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-[32px] font-black leading-tight text-ink">Уведомления</h2>
          <p className="text-sm text-slate-500">{unread ? `Непрочитанных: ${unread}` : 'Все прочитаны'}</p>
        </div>
        {unread > 0 && (
          <button
            onClick={() => void markRead(notifications.filter((n) => !n.is_read).map((n) => n.id))}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-azure-soft px-4 font-display text-[14px] font-extrabold text-azure-deep"
          >
            <CheckCheck className="h-4 w-4" /> Прочитать
          </button>
        )}
      </div>
      <ul>
        {notifications.map((n) => (
          <li key={n.id}>
            <button
              onClick={() => {
                if (!n.is_read) void markRead([n.id]);
                if (n.ticket_id) openTicket(n.ticket_id);
              }}
              className="flex w-full items-start gap-3.5 border-b border-slate-100 py-4 text-left transition active:opacity-70"
            >
              <span className="relative mt-0.5 shrink-0">
                <span className={cn('flex h-12 w-12 items-center justify-center rounded-full [&_svg]:h-[22px] [&_svg]:w-[22px] [&_svg]:stroke-[2.3]', /KZN/.test(n.title) ? 'bg-mint-soft text-mint' : 'bg-coral-soft text-coral')}>
                  {/KZN/.test(n.title) ? <Lightbulb /> : <AlertTriangle />}
                </span>
                {!n.is_read && <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-azure" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn('block font-display text-[17px] leading-snug text-ink', n.is_read ? 'font-bold' : 'font-black')}>{wording(n.title)}</span>
                {n.body && <span className="mt-0.5 block text-sm text-slate-600">{wording(n.body)}</span>}
                <span className="mt-1 block text-xs text-slate-400">{timeAgo(n.created_at)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!notifications.length && <Empty icon={<BellOff className="h-6 w-6" />} title="Уведомлений нет" text="Здесь появятся изменения статусов ваших заявок." />}
    </div>
  );
}
