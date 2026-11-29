import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { api, errorMessageFrom } from '@/utils/axios';

// Footer sign-up. A confirmation email is sent before anything else.
// One pill with the button inside its right end. `dark` is for the dark
// footer: a see-through field, a gold button and light text.
const NewsletterSignup = ({ dark = false }) => {
  const [email, setEmail] = useState('');
  const [state, setState] = useState({ status: 'idle', message: '' });

  const submit = async (e) => {
    e.preventDefault();
    setState({ status: 'sending', message: '' });
    try {
      await api.post('/newsletter_subscription', { email });
      setState({ status: 'sent', message: `Check ${email.trim()} for a link to confirm.` });
      setEmail('');
    } catch (err) {
      setState({ status: 'error', message: errorMessageFrom(err) });
    }
  };

  return (
    <form onSubmit={submit} className="mt-6 grid max-w-md gap-2">
      <label htmlFor="newsletter-email" className="text-sm font-medium">
        News and offers by email
      </label>
      <div className="relative">
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          className={cn(
            '!my-0 !h-12 !min-h-0 w-full !rounded-full !border-0 !py-0 !pl-5 !pr-32 text-sm focus:!ring-2',
            dark
              ? '!bg-sand/[0.08] !text-sand ring-1 ring-inset ring-sand/20 placeholder:!text-sand/45 focus:!ring-gold/70'
              : '!bg-paper text-ink placeholder:text-ink/45 focus:!ring-ink/45',
          )}
        />
        <Button
          type="submit"
          size="sm"
          variant={dark ? 'accent' : 'default'}
          disabled={state.status === 'sending'}
          aria-busy={state.status === 'sending'}
          className="absolute right-1.5 top-1.5"
        >
          {state.status === 'sending' ? 'Signing up...' : 'Sign up'}
        </Button>
      </div>
      <p
        aria-live="polite"
        className={
          state.status === 'error'
            ? cn('text-sm font-semibold', dark ? 'text-red-300' : 'text-red-800')
            : cn('text-sm', dark ? 'text-sand/60' : 'text-ink/70')
        }
      >
        {state.message || 'A few emails a year. Unsubscribe any time.'}
      </p>
    </form>
  );
};

export default NewsletterSignup;
