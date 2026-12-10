import { useState } from 'react';
import { LogOut, Save } from 'lucide-react';
import { useAuth, useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { Avatar, Button, Field, StarRating, inputCls } from '../components/ui';
import { ROLE_DESCRIPTION, ROLE_LABEL } from '../lib/constants';
import { isCompleted } from '../lib/workflow';
import { AdminDeviceCard } from '../components/AdminDeviceCard';

export function ProfilePage() {
  const me = useMe();
  const { signOut, setProfile } = useAuth();
  const data = useData();
  const [name, setName] = useState(me.full_name);
  const [position, setPosition] = useState(me.position ?? '');
  const [busy, setBusy] = useState(false);

  const authored = data.tickets.filter((t) => t.author_id === me.id);
  const assigned = data.tickets.filter((t) => t.assignee_id === me.id);
  const ids = new Set(assigned.map((t) => t.id));
  const fb = data.feedback.filter((f) => ids.has(f.ticket_id));
  const avg = fb.length ? fb.reduce((s, f) => s + f.rating, 0) / fb.length : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center text-center">
        <Avatar profile={me} size={104} className="shadow-[0_16px_36px_rgba(17,18,20,0.18)]" />
        <p className="mt-4 font-display text-[28px] font-black text-ink">{me.full_name}</p>
        <p className="mt-0.5 text-[15px] text-slate-500">{me.position ?? ROLE_DESCRIPTION[me.role]}</p>
        <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-ice py-1 pl-1 pr-3.5">
          <span className="rounded-full bg-ink px-2.5 py-0.5 font-display text-[12px] font-extrabold text-white">{ROLE_LABEL[me.role]}</span>
          <span className="font-display text-[14px] font-extrabold text-slate-500">логин {(me.email ?? '').split('@')[0]}</span>
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-[26px] bg-white p-4 shadow-[0_6px_24px_rgba(17,18,20,0.08)] ring-1 ring-black/[0.03]">
        {me.role === 'staff' ? (
          <>
            <Stat value={assigned.length} label="задач" />
            <Stat value={assigned.filter(isCompleted).length} label="выполнено" />
            <div>
              <p className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-400">рейтинг</p>
              <p className="mt-1 font-display text-[26px] font-black leading-none text-ink">{fb.length ? avg.toFixed(1) : '—'}</p>
              <div className="mt-1"><StarRating value={Math.round(avg)} size={11} /></div>
            </div>
          </>
        ) : (
          <>
            <Stat value={authored.length} label="заявок" />
            <Stat value={authored.filter((t) => t.type === 'kaizen').length} label="идей" />
            <Stat value={authored.filter(isCompleted).length} label="решено" />
          </>
        )}
      </div>

      <div className="space-y-4">
        <Field label="ФИО" required>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Должность">
          <input className={inputCls} value={position} onChange={(e) => setPosition(e.target.value)} />
        </Field>
        <Button
          className="w-full"
          loading={busy}
          disabled={!name.trim()}
          icon={<Save className="h-4 w-4" />}
          onClick={async () => {
            setBusy(true);
            const ok = await data.updateProfile(me.id, { full_name: name.trim(), position: position.trim() || null });
            setBusy(false);
            if (ok) setProfile({ ...me, full_name: name.trim(), position: position.trim() || null });
          }}
        >
          Сохранить
        </Button>
        {me.role === 'admin' && <AdminDeviceCard className="mb-3 rounded-2xl text-sm" />}
        <Button variant="danger" className="w-full" icon={<LogOut className="h-4 w-4" />} onClick={() => void signOut()}>
          Выйти из аккаунта
        </Button>
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <p className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <p className="mt-1 font-display text-[26px] font-black leading-none text-ink">{value}</p>
    </div>
  );
}
