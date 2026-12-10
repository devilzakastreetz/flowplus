import type { ReactNode } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight, CircleHelp, Lightbulb, ListChecks, Star } from 'lucide-react';
import { useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { TicketCard } from '../components/TicketCard';
import { avatarTone } from '../components/ui';
import { cn, initials } from '../lib/utils';
import { awaitsConfirmation, isFinished } from '../lib/workflow';
import type { Ticket } from '../lib/types';
import { useMobile } from './MobileApp';

/** Главная сотрудника склада — в духе кошелька: аватар, крупная цифра, круглые действия, разделы */
export function UserHome() {
  const me = useMe();
  const { tickets, openTicket } = useData();
  const { hidden, setTab, startNew, showHelp } = useMobile();

  const mine = tickets.filter((t) => t.author_id === me.id).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const problems = mine.filter((t) => t.type === 'problem');
  const ideas = mine.filter((t) => t.type === 'kaizen');
  const active = mine.filter((t) => !isFinished(t));
  const toRate = mine.filter(awaitsConfirmation);
  const solved = mine.filter((t) => ['Выполнена', 'Внедрено', 'Закрыта'].includes(t.status));
  const show = (n: number) => (hidden ? '••' : String(n));

  return (
    <div className="pb-4">
      {/* ---------- Профиль и главная цифра ---------- */}
      <div className="flex flex-col items-center pt-1 text-center">
        <button
          onClick={() => setTab('profile')}
          aria-label="Профиль"
          className={cn('flex h-[112px] w-[112px] items-center justify-center rounded-full font-display text-[42px] font-black shadow-[0_18px_40px_rgba(242,86,77,0.38)] transition active:scale-95', avatarTone(me))}
        >
          {initials(me.full_name)}
        </button>
        <button onClick={() => setTab('profile')} className="mt-5 inline-flex items-center gap-1.5 font-display text-[26px] font-black text-ink">
          {me.full_name}
          <ChevronDown className="h-6 w-6 text-slate-400" />
        </button>
        <p className="mt-1 font-display text-[64px] font-black leading-none tracking-tight text-ink">{show(active.length)}</p>
        <p className="mt-1 text-[15px] font-medium text-slate-500">
          в работе · решено {show(solved.length)} из {show(mine.length)}
        </p>
      </div>

      {/* ---------- Круглые действия ---------- */}
      <div className="mt-8 grid grid-cols-4 gap-2">
        <RoundAction label="Проблема" tone="coral" onClick={() => startNew('problem')}><AlertTriangle /></RoundAction>
        <RoundAction label="Идея" tone="mint" onClick={() => startNew('kaizen')}><Lightbulb /></RoundAction>
        <RoundAction label="Заявки" tone="azure" onClick={() => setTab('mine')}><ListChecks /></RoundAction>
        <RoundAction label="Помощь" tone="ink" onClick={showHelp}><CircleHelp /></RoundAction>
      </div>

      {/* ---------- Ждут оценки ---------- */}
      {toRate.length > 0 && (
        <section className="mt-10">
          <SectionHead title="Оцените работу" tone="coral" right={show(toRate.length)} onOpen={() => setTab('mine')} />
          <div className="mt-3 space-y-3">
            {toRate.slice(0, 2).map((t) => (
              <button
                key={t.id}
                onClick={() => openTicket(t.id)}
                className="flex w-full items-center gap-4 rounded-[26px] bg-white p-4 text-left shadow-[0_6px_24px_rgba(17,18,20,0.08)] ring-1 ring-black/[0.03] transition active:scale-[0.99]"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-500">
                  <Star className="h-6 w-6 fill-amber-400" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="line-clamp-2 font-display text-[16px] font-extrabold leading-snug text-ink">{t.title}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-[14px] text-slate-500">{t.status} · #{t.number}</span>
                </span>
                <span className="shrink-0 rounded-full bg-ink px-3 py-1.5 font-display text-[13px] font-extrabold text-white">Оценить</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Проблемы ---------- */}
      <TicketSection
        title="Проблемы"
        tone="coral"
        items={problems}
        hidden={hidden}
        onOpen={() => setTab('mine')}
        empty="Заметили сбой на складе? Нажмите «Проблема» — фото и место, заявка уйдёт начальнику хаба."
      />

      {/* ---------- Kaizen-идеи ---------- */}
      <TicketSection
        title="Kaizen-идеи"
        tone="mint"
        items={ideas}
        hidden={hidden}
        onOpen={() => setTab('mine')}
        empty="Знаете, как ускорить работу? Маленькие улучшения каждый день — суть Kaizen."
      />
    </div>
  );
}

const TONE = {
  coral: { fill: 'bg-coral', soft: 'bg-coral-soft text-coral', glow: 'shadow-[0_12px_28px_rgba(242,86,77,0.35)]' },
  mint: { fill: 'bg-mint', soft: 'bg-mint-soft text-mint', glow: 'shadow-[0_12px_28px_rgba(18,184,134,0.33)]' },
  azure: { fill: 'bg-azure', soft: 'bg-azure-soft text-azure', glow: 'shadow-[0_12px_28px_rgba(52,120,246,0.32)]' },
  ink: { fill: 'bg-ink', soft: 'bg-ice text-ink', glow: 'shadow-[0_12px_28px_rgba(17,18,20,0.25)]' },
} as const;
type Tone = keyof typeof TONE;

function RoundAction({ label, tone, onClick, children }: { label: string; tone: Tone; onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} className="group flex flex-col items-center gap-2.5">
      <span
        className={cn(
          'flex h-[68px] w-[68px] items-center justify-center rounded-full text-white transition group-active:scale-95 [&_svg]:h-[30px] [&_svg]:w-[30px] [&_svg]:stroke-[2.2]',
          TONE[tone].fill,
          TONE[tone].glow,
        )}
      >
        {children}
      </span>
      <span className="font-display text-[15px] font-bold text-slate-600">{label}</span>
    </button>
  );
}

export function SectionHead({ title, tone, right, onOpen }: { title: string; tone: Tone; right?: ReactNode; onOpen?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <button onClick={onOpen} className="flex items-center gap-2.5">
        <h2 className="font-display text-[28px] font-black text-ink">{title}</h2>
        {onOpen && (
          <span className={cn('flex h-9 w-9 items-center justify-center rounded-full', TONE[tone].soft)}>
            <ChevronRight className="h-5 w-5 stroke-[2.6]" />
          </span>
        )}
      </button>
      {right !== undefined && <span className="font-display text-[26px] font-black text-ink">{right}</span>}
    </div>
  );
}

function TicketSection({
  title,
  tone,
  items,
  hidden,
  onOpen,
  empty,
}: {
  title: string;
  tone: Tone;
  items: Ticket[];
  hidden: boolean;
  onOpen: () => void;
  empty: string;
}) {
  const active = items.filter((t) => !isFinished(t)).length;
  return (
    <section className="mt-10">
      <SectionHead title={title} tone={tone} right={hidden ? '••' : items.length} onOpen={onOpen} />
      <div className="mt-3 flex items-center justify-between rounded-2xl bg-ice px-4 py-3.5">
        <span className="font-display text-[17px] font-bold text-slate-500">Сейчас в работе</span>
        <span className="flex items-center gap-2 font-display text-[18px] font-black text-ink">
          <span className={cn('h-2.5 w-2.5 rounded-full', TONE[tone].fill)} />
          {hidden ? '••' : active}
        </span>
      </div>
      <div className="mt-1">
        {items.slice(0, 3).map((t) => <TicketCard key={t.id} ticket={t} />)}
        {!items.length && <p className="px-1 pt-4 text-[15px] leading-relaxed text-slate-500">{empty}</p>}
      </div>
    </section>
  );
}
