import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { GA_ID, OPEN_COOKIE_SETTINGS, analyticsChoice, setAnalyticsChoice } from '@/utils/analytics';

const KEY = 'tg_cookie_notice';

const noticeSeen = () => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return true;
  }
};

// Without Google Analytics the site only sets the sign-in cookie, so this just
// says so once. With it, analytics waits for the visitor's choice, which they
// can change later from "Cookie settings" in the footer.
const CookieNotice = () => {
  const [open, setOpen] = useState(() => (GA_ID ? !analyticsChoice() : !noticeSeen()));

  useEffect(() => {
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_COOKIE_SETTINGS, reopen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS, reopen);
  }, []);

  if (!open) return null;

  const close = () => {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      // Storage refused; hide for this visit.
    }
    setOpen(false);
  };
  const choose = (choice) => {
    setAnalyticsChoice(choice);
    setOpen(false);
  };

  return (
    <div
      role="region"
      aria-label="Cookies"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-xl flex-wrap items-center gap-3 rounded-2xl border border-ink/20 bg-paper p-4 text-sm shadow-lg"
    >
      {GA_ID ? (
        <>
          <p className="grow basis-64">
            We use one cookie to keep you signed in. With your permission, Google Analytics also sets cookies so we can
            see how the site is used. No advertising cookies.{' '}
            <Link to="/privacy" className="underline underline-offset-4">
              Privacy notice
            </Link>
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => choose('denied')}>
              No thanks
            </Button>
            <Button onClick={() => choose('granted')}>Allow</Button>
          </div>
        </>
      ) : (
        <>
          <p className="grow basis-64">
            We use one cookie, to keep you signed in. No tracking or advertising cookies.{' '}
            <Link to="/privacy" className="underline underline-offset-4">
              Privacy notice
            </Link>
          </p>
          <Button onClick={close}>OK</Button>
        </>
      )}
    </div>
  );
};

export default CookieNotice;
