import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { TicketCard } from '../components/TicketCard';
import { Empty, Segmented, avatarTone } from '../components/ui';
import { cn, firstName, initials } from '../lib/utils';
import { isCompleted, isOverdue, isStaffActive } from '../lib/workflow';
import { useMobile } from './MobileApp';

type F = 'new' | 'work' | 'review' | 'done';

export function StaffTasks() {
  const me = useMe();
  const { tickets } = useData();
  const { hidden } = useMobile();
  const mine = tickets.filter((t) => t.assignee_id === me.id);
  const groups: Record<F, typeof mine> = {
    new: mine.filter((t) => ['Назначен исполнитель', 'Одобрено', 'Запланировано'].includes(t.status)),
    work: mine.filter((t) => ['Принята в работу', 'На этапе внедрения', 'Возвращена на доработку'].includes(t.status)),
    review: mine.filter((t) => t.status === 'На проверке'),
    done: mine.filter((t) => isCompleted(t)),
  };
  const [f, setF] = useState<F>(groups.new.length ? 'new' : 'work');
  const overdue = mine.filter((t) => isStaffActive(t) && isOverdue(t)).length;
  const byDeadline = [...groups[f]].sort((a, b) => (a.deadline ?? '9').localeCompare(b.deadline ?? '9'));

  const show = (n: number) => (hidden ? '••' : String(n));

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center pt-1 text-center">
        <span className={cn('flex h-[104px] w-[104px] items-center justify-center rounded-full font-display text-[40px] font-black shadow-[0_18px_40px_rgba(52,120,246,0.35)]', avatarTone(me))}>
          {initials(me.full_name)}
        </span>
        <p className="mt-4 font-display text-[26px] font-black text-ink">Привет, {firstName(me.full_name)}</p>
        <p className="mt-1 font-display text-[64px] font-black leading-none tracking-tight text-ink">{show(groups.new.length + groups.work.length)}</p>
        <p className="mt-1 text-[15px] font-medium text-slate-500">активных задач · {me.position}</p>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-[26px] bg-white p-4 shadow-[0_6px_24px_rgba(17,18,20,0.08)] ring-1 ring-black/[0.03]">
        <Kpi dot="bg-azure" value={show(groups.new.length)} label="Новые" />
        <Kpi dot="bg-amber-400" value={show(groups.work.length)} label="В работе" />
        <Kpi dot={overdue ? 'bg-coral' : 'bg-mint'} value={show(overdue)} label="Просрочено" bad={overdue > 0} />
      </div>

      <Segmented
        value={f}
        onChange={setF}
        options={[
          { value: 'new', label: 'Назначенные', count: groups.new.length },
          { value: 'work', label: 'В работе', count: groups.work.length },
          { value: 'review', label: 'На проверке', count: groups.review.length },
          { value: 'done', label: 'Выполненные', count: groups.done.length },
        ]}
      />

      <div>
        {byDeadline.map((t) => <TicketCard key={t.id} ticket={t} showDeadline />)}
        {!byDeadline.length && <Empty icon={<CheckCircle2 className="h-6 w-6" />} title="Задач нет" text="Новые задачи появятся здесь сразу после назначения." />}
      </div>
    </div>
  );
}

function Kpi({ dot, value, label, bad }: { dot: string; value: string; label: string; bad?: boolean }) {
  return (
    <div>
      <p className="flex items-center gap-1.5 font-display text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-400">
        <span className={cn('h-2 w-2 rounded-full', dot)} /> {label}
      </p>
      <p className={cn('mt-1.5 font-display text-[28px] font-black leading-none', bad ? 'text-coral' : 'text-ink')}>{value}</p>
    </div>
  );
}
