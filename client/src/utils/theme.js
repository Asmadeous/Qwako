import { useSyncExternalStore } from 'react';

// Light or dark dashboard, remembered on this device. Layout puts `dark` on
// <html> while a dashboard page is open; the public site always stays light.
const KEY = 'tg-dashboard-theme';
const listeners = new Set();

const read = () => (localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light');

export const setDashboardTheme = (theme) => {
  localStorage.setItem(KEY, theme);
  listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useDashboardTheme = () => useSyncExternalStore(subscribe, read);
