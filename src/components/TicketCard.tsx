import { Clock } from 'lucide-react';
import { useData } from '../context/DataContext';
import type { Ticket } from '../lib/types';
import { cn, deadlineLabel, timeAgo } from '../lib/utils';
import { isFinished } from '../lib/workflow';
import { TypeIcon } from './TicketDetail';
import { PriorityBadge, StatusBadge } from './ui';

/** Строка заявки — как позиция в кошельке: круглая иконка, название и метки, номер и время справа */
export function TicketCard({ ticket: t, showDeadline }: { ticket: Ticket; showDeadline?: boolean }) {
  const { openTicket } = useData();
  const dl = deadlineLabel(t.deadline, t.completed_at);
  const kaizen = t.type === 'kaizen';
  return (
    <button
      onClick={() => openTicket(t.id)}
      className="flex w-full items-start gap-3.5 border-b border-slate-100 py-4 text-left transition last:border-0 active:opacity-70"
    >
      <span
        className={cn(
          'mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-full',
          kaizen ? 'bg-mint-soft text-mint' : 'bg-coral-soft text-coral',
        )}
      >
        <TypeIcon type={t.type} className="h-[22px] w-[22px] stroke-[2.3]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 font-display text-[17px] font-extrabold leading-snug text-ink">{t.title}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <StatusBadge status={t.status} />
          {!kaizen && !isFinished(t) && (t.priority === 'high' || t.priority === 'critical') && <PriorityBadge priority={t.priority} />}
        </span>
        <span className="mt-1.5 flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-slate-400">
          <span className="truncate">{t.location ?? t.category}</span>
          <span className="shrink-0">· {timeAgo(t.updated_at ?? t.created_at)}</span>
        </span>
        {showDeadline && t.deadline && !isFinished(t) && (
          <span
            className={cn(
              'mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-display text-[12px] font-extrabold',
              dl.tone === 'bad' && 'bg-coral-soft text-coral-deep',
              dl.tone === 'warn' && 'bg-amber-100 text-amber-800',
              dl.tone === 'ok' && 'bg-mint-soft text-mint-deep',
            )}
          >
            <Clock className="h-3 w-3" /> {dl.text}
          </span>
        )}
      </span>
      <span className="shrink-0 pt-0.5 font-display text-[14px] font-black text-slate-400">{t.number}</span>
    </button>
  );
}
