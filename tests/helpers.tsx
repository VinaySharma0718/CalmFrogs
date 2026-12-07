import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App';
import { StoreProvider } from '../src/lib/store';
import { ToastProvider } from '../src/components/Toast';
import { FocusProvider } from '../src/lib/focus';
import { defaultState, STORAGE_KEY } from '../src/lib/storage';
import { buildDemoState } from '../src/data/demo';
import type { AppState } from '../src/lib/types';

/** Seed localStorage with a state before the app mounts. */
export function seed(state: AppState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/** A signed-in student with no data. */
export function freshStudent(name = 'Jordan'): AppState {
  const s = defaultState();
  return { ...s, profile: { name, classStanding: 'Sophomore', college: '', onboarded: true, createdAt: new Date().toISOString() } };
}

/** The sample-data student (tasks, check-ins, sample D2L feed…). */
export function demoStudent(): AppState {
  return buildDemoState(defaultState(), 'Alex');
}

export function stored(): AppState {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
}

/** Render the whole app (all providers + routes) at a path. */
export function renderApp(path = '/app') {
  const user = userEvent.setup();
  const utils = render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <StoreProvider>
          <FocusProvider>
            <App />
          </FocusProvider>
        </StoreProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
  return { user, ...utils };
}

/** Wait until the store effect has flushed state to localStorage. */
export async function flush() {
  await new Promise((r) => setTimeout(r, 0));
}

export const SAMPLE_ICS = (lines: string[]) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'X-WR-CALNAME:TCU Online', ...lines, 'END:VCALENDAR'].join('\r\n');
