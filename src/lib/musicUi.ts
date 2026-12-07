import { useSyncExternalStore } from 'react';

/** UI state of the music dock, shared between the header button, Focus page and the dock itself. */
export type DockMode = 'closed' | 'mini' | 'open';

let mode: DockMode = 'closed';
let picker = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const musicUi = {
  get: () => mode,
  pickerOpen: () => picker,
  set(m: DockMode) {
    mode = m;
    if (m === 'closed') picker = false;
    emit();
  },
  openPicker() {
    mode = 'open';
    picker = true;
    emit();
  },
  closePicker() {
    picker = false;
    emit();
  },
  toggle() {
    mode = mode === 'open' ? 'mini' : 'open';
    emit();
  },
  subscribe(f: () => void) {
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  },
};

export function useDockMode() {
  return useSyncExternalStore(musicUi.subscribe, musicUi.get, musicUi.get);
}
export function usePickerOpen() {
  return useSyncExternalStore(musicUi.subscribe, musicUi.pickerOpen, musicUi.pickerOpen);
}
