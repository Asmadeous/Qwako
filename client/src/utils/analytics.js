// Google Analytics 4. Loads only when VITE_GA_MEASUREMENT_ID is set and the
// visitor has allowed analytics cookies; the choice is kept on their device.
export const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID;
const KEY = 'tg_analytics'; // 'granted' or 'denied'
export const OPEN_COOKIE_SETTINGS = 'tg:cookie-settings';

let loaded = false;

export const analyticsChoice = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

const load = () => {
  if (!GA_ID || loaded) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // gtag reads the arguments object itself.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID); // page views on route changes come from GA4's browser history tracking
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(script);
};

// Removes Google Analytics' cookies from this site.
const clearCookies = () => {
  const domains = ['', window.location.hostname, `.${window.location.hostname}`];
  document.cookie.split(';').forEach((cookie) => {
    const name = cookie.split('=')[0].trim();
    if (!name.startsWith('_ga')) return;
    domains.forEach((domain) => {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`;
    });
  });
};

export const setAnalyticsChoice = (choice) => {
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    // Storage refused: the choice lasts for this visit only.
  }
  if (choice === 'granted') {
    load();
  } else {
    if (GA_ID) window[`ga-disable-${GA_ID}`] = true;
    clearCookies();
  }
};

// At start-up: load analytics if the visitor already allowed it.
export const startAnalytics = () => {
  if (analyticsChoice() === 'granted') load();
};
