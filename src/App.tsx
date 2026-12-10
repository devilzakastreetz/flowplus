import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import { ToastProvider } from './context/ToastContext';
import { Login } from './pages/Login';
import { MobileApp } from './mobile/MobileApp';
import { AdminDesktop } from './desktop/AdminDesktop';
import { Logo } from './components/Logo';
import { IS_DESKTOP_APP } from './lib/device';

/** Заставка: белый экран с коралловым знаком FlowPulse */
function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-white">
      <div className="splash-pop">
        <Logo size={112} />
      </div>
      <p className="poster mt-5 text-[34px] text-ink">FlowPulse</p>
    </div>
  );
}

function Workspace() {
  const { loading } = useData();
  if (loading) return <Splash />;
  // Компьютер — только приватная админ-панель; телефон — сотрудники склада и персонал
  return IS_DESKTOP_APP ? <AdminDesktop /> : <MobileApp />;
}

function Gate() {
  const { profile, loading } = useAuth();
  if (loading) return <Splash />;
  if (!profile) return <Login />;
  return (
    <DataProvider key={profile.id}>
      <Workspace />
    </DataProvider>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </ToastProvider>
  );
}
