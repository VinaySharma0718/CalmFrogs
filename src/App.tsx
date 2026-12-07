import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useStore } from './lib/store';
import AppLayout from './components/layout/AppLayout';
import { Frog } from './components/Frog';
import Landing from './pages/Landing';

const Onboarding = lazy(() => import('./pages/Onboarding'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Tasks = lazy(() => import('./pages/Tasks'));
const Focus = lazy(() => import('./pages/Focus'));
const Journal = lazy(() => import('./pages/Journal'));
const Learn = lazy(() => import('./pages/Learn'));
const Mood = lazy(() => import('./pages/Mood'));
const Relief = lazy(() => import('./pages/Relief'));
const Resources = lazy(() => import('./pages/Resources'));
const Habits = lazy(() => import('./pages/Habits'));
const Settings = lazy(() => import('./pages/Settings'));
const Connect = lazy(() => import('./pages/Connect'));
const NotFound = lazy(() => import('./pages/NotFound'));

function Loading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3" role="status" aria-live="polite">
      <Frog size={72} className="animate-float" />
      <p className="text-sm font-medium text-frog-600 dark:text-frog-300">Hopping over…</p>
    </div>
  );
}

function useTheme() {
  const { state } = useStore();
  const { theme, reducedMotion } = state.settings;
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reducedMotion);
  }, [reducedMotion]);
}

function RequireProfile({ children }: { children: JSX.Element }) {
  const { state } = useStore();
  if (!state.profile?.onboarded) return <Navigate to="/onboarding" replace />;
  return children;
}

export default function App() {
  useTheme();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route
          path="/app"
          element={
            <RequireProfile>
              <AppLayout />
            </RequireProfile>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="focus" element={<Focus />} />
          <Route path="journal" element={<Journal />} />
          <Route path="learn" element={<Learn />} />
          <Route path="mood" element={<Mood />} />
          <Route path="relief" element={<Relief />} />
          <Route path="resources" element={<Resources />} />
          <Route path="habits" element={<Habits />} />
          <Route path="settings" element={<Settings />} />
          <Route path="connect" element={<Connect />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

export { Loading };
