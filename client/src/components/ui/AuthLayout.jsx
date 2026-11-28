import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Star } from 'lucide-react';

import useFetch from '@/utils/useFetch';

const PHOTO = '/listings/githii-farm-house/01-garden.jpg';

// The newest guest review, for the photo side. Nothing shows until there is one.
const LatestReview = () => {
  const { data } = useFetch('/reviews');
  const review = data?.reviews?.find((r) => r.comment);
  if (!review) return null;
  return (
    <figure className="max-w-md rounded-[28px] border border-white/15 bg-white/10 p-6 backdrop-blur-md">
      <span className="flex gap-0.5" aria-label={`${review.rating} out of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            aria-hidden
            strokeWidth={1.5}
            className={n <= review.rating ? 'size-4 fill-gold text-gold' : 'size-4 text-white/40'}
          />
        ))}
      </span>
      <blockquote className="mt-3 line-clamp-4 text-[15px] leading-relaxed text-white/90">
        “{review.comment}”
      </blockquote>
      <figcaption className="mt-4 flex items-center gap-3 text-sm">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold font-semibold text-ink">
          {review.author_name.slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block font-semibold text-white">{review.author_name}</span>
          <span className="block truncate text-white/65">Stayed at {review.listing_title}</span>
        </span>
      </figcaption>
    </figure>
  );
};

// Shared frame for the sign-in, sign-up and password pages. On a laptop: a
// photo of the homes on the left, the form on the right. On a phone: just the
// form, with the logo above it. `footer` is the "New here? / Already have an
// account?" switch: top right on a laptop, under the form on a phone.
const AuthLayout = ({ title, intro, footer, children }) => (
  <div className="grid min-h-dvh text-ink lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <aside className="relative m-3 hidden overflow-hidden rounded-[28px] bg-teal text-white lg:sticky lg:top-3 lg:flex lg:h-[calc(100dvh-1.5rem)] lg:flex-col">
      <img src={PHOTO} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-teal/75 via-teal/55 to-teal/95" />

      <div className="relative flex min-h-0 grow flex-col p-8 xl:p-12">
        <Link to="/" aria-label="TG-Homes home" className="inline-flex min-h-11 w-fit items-center">
          <img data-site-logo src="/brand/tg-homes-horizontal-white.svg" alt="" width="179" height="40" className="h-10 w-auto" />
        </Link>

        <div className="mt-auto pt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Holiday homes in Kenya</p>
          <h2 className="mt-4 max-w-lg text-balance text-4xl font-light leading-[1.1] tracking-tight xl:text-5xl">
            Book straight with the owner.
          </h2>
          <p className="mt-4 max-w-md text-pretty text-base text-white/75">
            Pick your dates, pay securely with Paystack, and keep every booking, receipt and message in one place.
          </p>
          {/* Only when the screen is tall enough for it. */}
          <div className="mt-10 [@media(max-height:760px)]:hidden">
            <LatestReview />
          </div>
        </div>

        <p className="mt-8 text-xs uppercase tracking-[0.2em] text-white/55">© {new Date().getFullYear()} TG-Homes</p>
      </div>
    </aside>

    <div className="flex min-w-0 flex-col px-5 py-5 sm:px-10 lg:py-8">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <Link
          to="/"
          className="group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink/70 transition-colors hover:text-ink"
        >
          <ArrowLeft aria-hidden className="size-4 transition-transform group-hover:-translate-x-0.5" />
          Back to home
        </Link>
        {footer && <p className="hidden text-sm text-ink/65 sm:block">{footer}</p>}
      </div>

      <div className="mx-auto flex w-full max-w-[400px] grow flex-col justify-center py-10">
        <Link to="/" aria-label="TG-Homes home" className="mb-10 inline-flex w-fit lg:hidden">
          <img data-site-logo src="/brand/tg-homes-horizontal-light.svg" alt="" width="179" height="40" className="h-10 w-auto" />
        </Link>
        <h1 className="text-balance text-[2rem] font-semibold leading-tight tracking-tight text-ink">{title}</h1>
        {intro && <div className="mt-2 text-pretty text-base text-ink/65">{intro}</div>}
        <div className="mt-8">{children}</div>
        {footer && <p className="mt-8 text-center text-sm text-ink/65 sm:hidden">{footer}</p>}
      </div>

      <nav aria-label="Legal" className="flex justify-center gap-5 text-xs text-ink/55">
        <Link to="/terms" className="hover:text-ink">Terms</Link>
        <Link to="/privacy" className="hover:text-ink">Privacy</Link>
        <Link to="/contact" className="hover:text-ink">Contact</Link>
      </nav>
    </div>
  </div>
);

export const authLinkClass = 'font-semibold text-ink underline-offset-4 hover:underline';

// The form's main button: full width, with an arrow that nudges on hover.
export const AuthSubmit = ({ busy, busyText, children }) => (
  <button
    type="submit"
    disabled={busy}
    aria-busy={busy}
    className="group mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal px-5 text-[15px] font-semibold text-sand shadow-[0_10px_24px_-12px_rgb(14_60_70/0.6)] transition-colors hover:bg-teal/90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gold/40 disabled:opacity-60"
  >
    {busy ? busyText : children}
    {!busy && <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />}
  </button>
);

export const FormError = ({ children }) =>
  children ? (
    <p
      role="alert"
      className="mb-6 rounded-xl border border-red-700/30 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
    >
      {children}
    </p>
  ) : null;

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Same rule as the server: digits, spaces, brackets and dashes, optional leading +.
export const PHONE_FORMAT = /^\+?[0-9][0-9 ()-]{6,19}$/;

// Field checks run when a field loses focus and again on submit.
export const checkField = {
  name: (value) => (value.trim() ? '' : 'Enter your full name.'),
  email: (value) =>
    !value.trim()
      ? 'Enter your email.'
      : EMAIL_FORMAT.test(value.trim())
        ? ''
        : 'Enter an email like name@example.com.',
  password: (value) => (value ? '' : 'Enter your password.'),
  phone: (value) =>
    !value.trim()
      ? 'Enter your phone number.'
      : PHONE_FORMAT.test(value.trim())
        ? ''
        : 'Enter a phone number like +254 712 345 678.',
  newPassword: (value) =>
    value.length >= 8 ? '' : 'Use at least 8 characters.',
};

export default AuthLayout;
