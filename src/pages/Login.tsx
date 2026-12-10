import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  Apple,
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardList,
  Delete,
  Download,
  Globe,
  HardHat,
  Lightbulb,
  Lock,
  MapPin,
  Monitor,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Star,
  Wrench,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { backend, isSupabaseConfigured } from '../lib/api';
import { DEMO_ACCOUNTS, ROLE_LABEL } from '../lib/constants';
import type { Role } from '../lib/types';
import { cn, errorMessage } from '../lib/utils';
import { Logo } from '../components/Logo';
import { Modal } from '../components/ui';
import { IS_DESKTOP_APP } from '../lib/device';

const REPO = 'https://github.com/devilzakastreetz/flowplus';
const WEB = 'https://devilzakastreetz.github.io/flowplus/';
const DOWNLOADS = [
  { icon: <Smartphone className="h-5 w-5" />, tone: 'bg-mint', title: 'Android', note: 'Установить APK', href: `${REPO}/releases/latest/download/FlowPulse.apk` },
  { icon: <Apple className="h-5 w-5" />, tone: 'bg-ink', title: 'iPhone и iPad', note: 'Safari → «На экран Домой»', href: WEB },
  { icon: <Globe className="h-5 w-5" />, tone: 'bg-azure', title: 'Браузер и MacBook', note: 'Открыть веб-версию', href: WEB },
  { icon: <Monitor className="h-5 w-5" />, tone: 'bg-coral', title: 'Windows', note: 'Админ-панель начальника хаба', href: `${REPO}/releases/latest/download/FlowPulse-Admin-Setup.exe` },
];

const ROLE_ICON: Record<Role, ReactNode> = {
  user: <ClipboardList className="h-5 w-5" />,
  staff: <HardHat className="h-5 w-5" />,
  admin: <ShieldCheck className="h-5 w-5" />,
};

/* ------------------------------ Иллюстрация ------------------------------ */
function Bubble({ className, children, r = '0deg', delay = '0s', dark }: { className?: string; children: ReactNode; r?: string; delay?: string; dark?: boolean }) {
  return (
    <div
      className={cn(
        'float absolute flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 font-display text-[15px] font-extrabold shadow-[0_12px_30px_rgba(17,18,20,0.14)]',
        dark ? 'bg-ink text-white' : 'bg-white text-ink',
        className,
      )}
      style={{ ['--r' as string]: r, animationDelay: delay, transform: `rotate(${r})` }}
    >
      {children}
    </div>
  );
}

const STORIES: { title: string; tone: string; bubbles: ReactNode }[] = [
  {
    title: 'Заметил сбой — сообщи за минуту',
    tone: 'bg-[radial-gradient(circle_at_32%_26%,#ff9d96_0%,#f2564d_48%,#c7342c_100%)] shadow-[0_30px_60px_rgba(242,86,77,0.35)]',
    bubbles: (
      <>
        <Bubble className="left-0 top-[8%]" r="-6deg"><AlertTriangle className="h-4 w-4 text-coral" /> Сканер не читает</Bubble>
        <Bubble className="right-0 top-[60%]" r="5deg" delay="-1.5s"><MapPin className="h-4 w-4 text-azure" /> Рампа №3</Bubble>
        <Bubble className="bottom-0 left-[4%]" dark r="-3deg" delay="-3s"><Check className="h-4 w-4 text-mint" /> Заявка у начальника</Bubble>
      </>
    ),
  },
  {
    title: 'Маленькие улучшения каждый день',
    tone: 'bg-[radial-gradient(circle_at_32%_26%,#7be3bd_0%,#12b886_50%,#0b8a63_100%)] shadow-[0_30px_60px_rgba(18,184,134,0.35)]',
    bubbles: (
      <>
        <Bubble className="left-0 top-[8%]" r="-5deg"><Lightbulb className="h-4 w-4 text-mint" /> Kaizen-идея</Bubble>
        <Bubble className="right-0 top-[60%]" r="6deg" delay="-2s">−12 мин на отгрузку</Bubble>
        <Bubble className="bottom-0 left-[4%]" dark r="-2deg" delay="-3.5s"><Check className="h-4 w-4 text-mint" /> Внедрено</Bubble>
      </>
    ),
  },
  {
    title: 'Статус и оценка в реальном времени',
    tone: 'bg-[radial-gradient(circle_at_32%_26%,#9cc0fb_0%,#3478f6_50%,#1f5fd1_100%)] shadow-[0_30px_60px_rgba(52,120,246,0.35)]',
    bubbles: (
      <>
        <Bubble className="left-[2%] top-[10%]" dark r="-6deg">
          {[0, 1, 2, 3, 4].map((i) => <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />)}
        </Bubble>
        <Bubble className="right-0 top-[60%]" r="5deg" delay="-1.8s"><Wrench className="h-4 w-4 text-azure" /> Амир в работе</Bubble>
        <Bubble className="bottom-0 left-[4%]" r="-3deg" delay="-3s"><Check className="h-4 w-4 text-mint" /> Закрыта</Bubble>
      </>
    ),
  },
];

function Scene({ step }: { step: number }) {
  const s = STORIES[step];
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[330px]">
      <div className={cn('absolute inset-[14%] rounded-full transition-all duration-700', s.tone)} />
      <div className="absolute inset-[14%] flex items-center justify-center">
        <svg width="120" height="120" viewBox="0 0 64 64" aria-hidden>
          <path d="M12 34 H22 L27 22 L34 44 L40 28 L44 34 H52" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div key={step} className="sheet-in absolute inset-0">{s.bubbles}</div>
    </div>
  );
}

/* --------------------------- Цифровая клавиатура --------------------------- */
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

function Keypad({ onKey, compact }: { onKey: (k: string) => void; compact?: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-y-1">
      {KEYS.map((k, i) =>
        k === '' ? (
          <span key={i} />
        ) : (
          <button
            key={i}
            type="button"
            onClick={() => onKey(k)}
            aria-label={k === 'del' ? 'Стереть' : k}
            className={cn(
              'flex items-center justify-center rounded-full font-display font-black text-ink transition active:scale-90 active:bg-ice',
              compact ? 'h-14 text-[26px]' : 'h-[62px] text-[30px]',
            )}
          >
            {k === 'del' ? <Delete className="h-7 w-7 stroke-[2.2]" /> : k}
          </button>
        ),
      )}
    </div>
  );
}

function CodeCells({ label, value, active, secret, onClick }: { label: string; value: string; active: boolean; secret?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center justify-between rounded-[24px] px-5 py-4 text-left transition',
        active ? 'bg-white shadow-[0_8px_30px_rgba(17,18,20,0.10)] ring-2 ring-ink' : 'bg-ice',
      )}
    >
      <span className="font-display text-[13px] font-extrabold uppercase tracking-[0.12em] text-slate-400">{label}</span>
      <span className="flex gap-2.5">
        {[0, 1, 2, 3].map((i) => {
          const ch = value[i];
          return (
            <span
              key={i}
              className={cn(
                'flex h-10 w-8 items-center justify-center font-display text-[30px] font-black leading-none',
                ch ? 'text-ink' : 'text-slate-300',
              )}
            >
              {ch ? (secret ? '•' : ch) : '–'}
            </span>
          );
        })}
      </span>
    </button>
  );
}

/* --------------------------------- Экран --------------------------------- */
export function Login() {
  const { signIn, demoLogin, authError } = useAuth();
  const toast = useToast();
  const [view, setView] = useState<'intro' | 'form'>(IS_DESKTOP_APP ? 'form' : 'intro');
  const [step, setStep] = useState(0);
  const [login, setLogin] = useState('');
  const [pin, setPin] = useState('');
  const [field, setField] = useState<'login' | 'pin'>('login');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState(authError ?? '');
  const [downloads, setDownloads] = useState(false);
  const [about, setAbout] = useState(false);
  const canDownload = !IS_DESKTOP_APP && !Capacitor.isNativePlatform();

  useEffect(() => {
    if (authError) {
      setError(authError);
      setView('form');
    }
  }, [authError]);

  useEffect(() => {
    if (view !== 'intro') return;
    const id = setTimeout(() => setStep((s) => (s + 1) % STORIES.length), 4200);
    return () => clearTimeout(id);
  }, [view, step]);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
      setPin('');
      setField('pin');
    } finally {
      setBusy(null);
    }
  }

  const submit = useCallback(
    (l: string, p: string) => {
      if (l.length < 4) return setField('login');
      if (p.length < 4) return setField('pin');
      void run('form', () => signIn(l, p));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [signIn],
  );

  const press = useCallback(
    (k: string) => {
      if (busy) return;
      setError('');
      if (field === 'login') {
        if (k === 'del') return setLogin((v) => v.slice(0, -1));
        if (login.length >= 4) return;
        const next = login + k;
        setLogin(next);
        if (next.length === 4) setField('pin');
      } else {
        if (k === 'del') {
          if (!pin) {
            setField('login');
            setLogin((v) => v.slice(0, -1));
          } else setPin((v) => v.slice(0, -1));
          return;
        }
        if (pin.length >= 4) return;
        const next = pin + k;
        setPin(next);
        if (next.length === 4) submit(login, next);
      }
    },
    [busy, field, login, pin, submit],
  );

  // Физическая клавиатура (компьютер, эмулятор)
  useEffect(() => {
    if (view !== 'form') return;
    const h = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
      else if (e.key === 'Enter') submit(login, pin);
      else if (e.key === 'Tab') {
        e.preventDefault();
        setField((f) => (f === 'login' ? 'pin' : 'login'));
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [view, press, submit, login, pin]);

  const ready = login.length === 4 && pin.length === 4;

  const form = (
    <div className="space-y-3">
      <CodeCells label="Логин" value={login} active={field === 'login'} onClick={() => setField('login')} />
      <CodeCells label="PIN-код" value={pin} active={field === 'pin'} secret onClick={() => setField('pin')} />
      {error ? (
        <p className="rounded-2xl bg-coral-soft px-4 py-3 text-center text-sm font-semibold text-coral-deep">{error}</p>
      ) : (
        <p className="py-1 text-center text-[14px] text-slate-500">
          {IS_DESKTOP_APP ? 'Вход только для начальника хаба' : 'Логин и PIN выдаёт начальник хаба'}
        </p>
      )}
    </div>
  );

  const submitBtn = (
    <button
      type="button"
      onClick={() => submit(login, pin)}
      disabled={!ready || busy === 'form'}
      className="flex h-[60px] w-full items-center justify-center gap-2 rounded-full bg-ink font-display text-[19px] font-black text-white shadow-[0_14px_30px_rgba(17,18,20,0.25)] transition active:scale-[0.99] disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
    >
      {busy === 'form' && <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />}
      Войти
    </button>
  );

  const demo = !isSupabaseConfigured && (
    <div className="space-y-2 pt-4">
      <p className="text-center font-display text-xs font-extrabold uppercase tracking-wider text-slate-400">Демо-вход</p>
      {DEMO_ACCOUNTS.filter((a) => (IS_DESKTOP_APP ? a.role === 'admin' : a.role !== 'admin')).map((a) => (
        <button
          key={a.role}
          type="button"
          onClick={() => void run(a.role, () => demoLogin(a.role))}
          className="flex w-full items-center gap-3 rounded-2xl bg-ice px-4 py-3 text-left transition hover:bg-slate-100"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink">{ROLE_ICON[a.role]}</span>
          <span className="flex-1">
            <span className="block font-display text-[15px] font-extrabold text-ink">{ROLE_LABEL[a.role]}</span>
            <span className="block text-xs text-slate-500">{a.name}</span>
          </span>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </button>
      ))}
      {backend.resetDemo && (
        <button type="button" onClick={() => { backend.resetDemo?.(); toast('Демо-данные восстановлены'); }} className="mx-auto flex items-center gap-1 text-xs font-semibold text-slate-500">
          <RotateCcw className="h-3.5 w-3.5" /> Сбросить демо-данные
        </button>
      )}
    </div>
  );

  /* ---------------------- Приложение для компьютера ---------------------- */
  if (IS_DESKTOP_APP) {
    return (
      <div className="grid min-h-dvh grid-cols-[1.1fr_1fr] bg-white">
        <div className="relative flex flex-col justify-between overflow-hidden bg-ink p-12 text-white">
          <div className="relative z-10 flex items-center gap-3">
            <Logo size={48} />
            <span className="font-display text-2xl font-black">FlowPulse</span>
          </div>
          <div className="relative z-10">
            <p className="poster text-[72px] leading-[0.95]">Админ-<br />панель хаба</p>
            <p className="mt-6 max-w-md text-lg font-medium text-white/70">
              Проблемы склада и Kaizen-идеи сотрудников: назначайте исполнителей, проверяйте отчёты и следите за эффектом — в одном окне.
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap gap-2.5 font-display text-[15px] font-extrabold">
            <span className="rounded-full bg-coral px-4 py-2">Проблема</span>
            <span className="rounded-full bg-azure px-4 py-2">Исполнитель</span>
            <span className="rounded-full bg-white px-4 py-2 text-ink">Отчёт</span>
            <span className="rounded-full bg-mint px-4 py-2">Оценка</span>
          </div>
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-coral" />
          <div className="pointer-events-none absolute right-40 top-44 h-28 w-28 rounded-full bg-mint" />
          <div className="pointer-events-none absolute right-16 top-[17rem] h-14 w-14 rounded-full bg-azure" />
        </div>
        <div className="flex items-center justify-center px-10 py-8">
          <div className="w-full max-w-sm">
            <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-coral-soft px-3 py-1 font-display text-xs font-extrabold text-coral-deep">
              <Lock className="h-3.5 w-3.5" /> Приватный доступ
            </span>
            <h1 className="poster text-[40px] text-ink">Вход начальника хаба</h1>
            <p className="mb-6 mt-2 text-slate-500">Только для администратора и только на этом компьютере. Можно печатать с клавиатуры.</p>
            {form}
            <div className="mt-3"><Keypad onKey={press} compact /></div>
            <div className="mt-3">{submitBtn}</div>
            {demo}
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------- Телефон ------------------------------- */
  return (
    <div className="min-h-dvh bg-white">
      <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-[calc(env(safe-area-inset-top)+1.1rem)]">
        {view === 'intro' ? (
          <>
            <div className="flex gap-1.5">
              {STORIES.map((_, i) => (
                <button key={i} onClick={() => setStep(i)} aria-label={`История ${i + 1}`} className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                  <span className={cn('block h-full rounded-full bg-ink', i < step && 'w-full', i > step && 'w-0', i === step && 'story-fill')} key={`${i}-${step}`} />
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2.5">
              <Logo size={34} />
              <span className="font-display text-[20px] font-black text-ink">FlowPulse</span>
            </div>

            <div className="flex flex-1 flex-col justify-center py-4">
              <Scene step={step} />
              <h1 key={step} className="poster sheet-in mt-5 text-center text-[40px] text-ink">{STORIES[step].title}</h1>
              <p className="mt-3 text-center text-[16px] text-slate-500">Kaizen-система логистического хаба</p>
            </div>

            <div className="space-y-3">
              <button onClick={() => setView('form')} className="flex h-[60px] w-full items-center justify-center rounded-full bg-ink font-display text-[19px] font-black text-white shadow-[0_14px_30px_rgba(17,18,20,0.25)] transition active:scale-[0.99]">
                Войти
              </button>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setAbout(true)} className="h-14 rounded-full bg-ice font-display text-[16px] font-extrabold text-ink transition active:scale-[0.98]">
                  Как это работает
                </button>
                {canDownload ? (
                  <button onClick={() => setDownloads(true)} className="flex h-14 items-center justify-center gap-1.5 rounded-full bg-coral-soft font-display text-[16px] font-extrabold text-coral-deep transition active:scale-[0.98]">
                    <Download className="h-5 w-5" /> Скачать
                  </button>
                ) : (
                  <span className="flex h-14 items-center justify-center rounded-full bg-mint-soft font-display text-[16px] font-extrabold text-mint-deep">Kaizen 改善</span>
                )}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <button onClick={() => { setView('intro'); setError(''); }} aria-label="Назад" className="flex h-12 w-12 items-center justify-center rounded-full bg-ice text-ink transition hover:bg-slate-100">
                <ArrowLeft className="h-6 w-6" />
              </button>
              <span className="font-display text-[19px] font-black text-ink">Вход</span>
              <Logo size={44} />
            </div>
            <h1 className="poster mt-6 text-[34px] text-ink">Введите логин и PIN</h1>
            <div className="mt-5">{form}</div>
            <div className="mt-auto pt-4">
              <Keypad onKey={press} />
              <div className="mt-3">{submitBtn}</div>
              {demo}
            </div>
          </>
        )}
      </div>

      <Modal open={downloads} onClose={() => setDownloads(false)} title="Скачать FlowPulse">
        <div className="space-y-2.5">
          {DOWNLOADS.map((d) => (
            <a key={d.title} href={d.href} target="_blank" rel="noreferrer" className="flex items-center gap-4 rounded-[22px] bg-ice p-4 transition hover:bg-slate-100">
              <span className={cn('flex h-12 w-12 items-center justify-center rounded-full text-white', d.tone)}>{d.icon}</span>
              <span className="flex-1">
                <span className="block font-display text-[17px] font-extrabold text-ink">{d.title}</span>
                <span className="block text-sm text-slate-500">{d.note}</span>
              </span>
              <ArrowRight className="h-5 w-5 text-slate-400" />
            </a>
          ))}
        </div>
      </Modal>
      <Modal open={about} onClose={() => setAbout(false)} title="Как работает FlowPulse">
        <HowItWorks />
      </Modal>
    </div>
  );
}

export function HowItWorks() {
  const steps = [
    { icon: <AlertTriangle className="h-5 w-5" />, tone: 'bg-coral', title: 'Сотрудник сообщает', text: 'Проблема на складе или Kaizen-идея: фото, место и пара слов.' },
    { icon: <ShieldCheck className="h-5 w-5" />, tone: 'bg-ink', title: 'Начальник хаба решает', text: 'Ставит приоритет и срок, одобряет идею и назначает исполнителя.' },
    { icon: <Wrench className="h-5 w-5" />, tone: 'bg-azure', title: 'Персонал выполняет', text: 'Принимает задачу, устраняет или внедряет и прикладывает фото «после».' },
    { icon: <Check className="h-5 w-5" />, tone: 'bg-mint', title: 'Статус в реальном времени', text: 'Каждый шаг сразу виден автору, приходят уведомления.' },
    { icon: <Star className="h-5 w-5" />, tone: 'bg-amber-400', title: 'Оценка в 5 звёзд', text: 'Автор оценивает результат или возвращает на доработку.' },
  ];
  return (
    <ol className="relative space-y-5">
      <span className="absolute bottom-4 left-[19px] top-4 w-0.5 bg-slate-200" />
      {steps.map((s) => (
        <li key={s.title} className="relative flex gap-4">
          <span className={cn('z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white', s.tone)}>{s.icon}</span>
          <span>
            <span className="block font-display text-[16px] font-extrabold text-ink">{s.title}</span>
            <span className="block text-sm text-slate-500">{s.text}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
