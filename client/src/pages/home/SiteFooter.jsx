import { Link } from 'react-router-dom';
import { ArrowRight, Phone } from 'lucide-react';

import { useAuth } from '../../../hooks';
import NewsletterSignup from '@/components/ui/NewsletterSignup';
import { buttonVariants } from '@/components/ui/button';
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from '@/components/ui/SocialIcons';
import { cn } from '@/lib/utils';
import { GA_ID, OPEN_COOKIE_SETTINGS } from '@/utils/analytics';
import { CONTACT, dialable } from '@/utils/contact';

const linkClass =
  'rounded-sm text-sand/75 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand';

const Column = ({ title, children }) => (
  <div>
    <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">{title}</h2>
    <ul className="mt-5 space-y-3 text-[15px]">{children}</ul>
  </div>
);

// Only the accounts that are filled in on utils/contact.js are shown.
const SOCIALS = [
  { name: 'WhatsApp', href: CONTACT.whatsapp && `https://wa.me/${dialable(CONTACT.whatsapp).replace('+', '')}`, Icon: WhatsAppIcon },
  { name: 'Instagram', href: CONTACT.instagram, Icon: InstagramIcon },
  { name: 'Facebook', href: CONTACT.facebook, Icon: FacebookIcon },
  { name: 'TikTok', href: CONTACT.tiktok, Icon: TikTokIcon },
].filter((s) => s.href);

// The foot of every public page: a rounded teal panel with a call to book,
// the newsletter, contact details and links, and the name in large faint type.
const SiteFooter = () => {
  const { user } = useAuth();
  return (
    <footer className="px-3 pb-3 sm:px-4 sm:pb-4">
      <div className="relative overflow-hidden rounded-[32px] bg-ink text-sand">
        <div className="relative mx-auto max-w-screen-xl px-6 pt-14 md:px-10 md:pt-16">
          <div className="grid gap-8 border-b border-sand/15 pb-12 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                <span aria-hidden className="size-1.5 rounded-full bg-gold" />
                Book direct
              </p>
              <p className="mt-4 max-w-xl text-balance text-4xl font-semibold leading-[1.1] tracking-tight text-white md:text-5xl">
                Your next stay in Kenya starts here.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/homes" className={cn(buttonVariants({ variant: 'accent', size: 'lg' }), 'group font-semibold')}>
                Browse homes
                <ArrowRight aria-hidden className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/contact"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'lg' }),
                  'border-sand/30 text-sand hover:border-sand/70 hover:bg-sand/[0.06] focus-visible:ring-sand focus-visible:ring-offset-ink',
                )}
              >
                Contact us
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))] md:gap-12">
            <div className="col-span-2 md:col-span-1">
              <Link to="/" className="inline-flex rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand">
                <img src="/brand/tg-homes-horizontal-white.svg" alt="TG-Homes" width="215" height="48" className="h-11 w-auto" />
              </Link>
              <p className="mt-4 max-w-sm text-sand/70">Holiday homes in Kenya, booked directly with the owner.</p>
              {SOCIALS.length > 0 && (
                <ul aria-label="TG-Homes elsewhere" className="mt-6 flex gap-2">
                  {SOCIALS.map(({ name, href, Icon }) => (
                    <li key={name}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`TG-Homes on ${name}`}
                        className="grid size-10 place-items-center rounded-full text-sand ring-1 ring-inset ring-sand/20 transition-colors hover:bg-sand hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand"
                      >
                        <Icon className="size-[18px]" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <NewsletterSignup dark />
            </div>

            <Column title="Explore">
              <li><Link to="/homes" className={linkClass}>All homes</Link></li>
              <li><Link to="/blog" className={linkClass}>Blog</Link></li>
            </Column>

            <Column title="Account">
              {user ? (
                <>
                  <li><Link to="/account" className={linkClass}>Your account</Link></li>
                  <li><Link to="/account/bookings" className={linkClass}>Your bookings</Link></li>
                  <li><Link to="/account/saved" className={linkClass}>Saved homes</Link></li>
                </>
              ) : (
                <>
                  <li><Link to="/login" className={linkClass}>Sign in</Link></li>
                  <li><Link to="/register" className={linkClass}>Create account</Link></li>
                </>
              )}
            </Column>

            <Column title="Help">
              {CONTACT.phone && (
                <li>
                  <a href={`tel:${dialable(CONTACT.phone)}`} className={cn(linkClass, 'inline-flex items-center gap-2 font-medium text-white')}>
                    <Phone aria-hidden className="size-4 text-gold" />
                    {CONTACT.phone}
                  </a>
                </li>
              )}
              <li><Link to="/contact" className={linkClass}>Contact us</Link></li>
              <li><Link to="/terms" className={linkClass}>Terms and cancellations</Link></li>
              <li><Link to="/privacy" className={linkClass}>Privacy notice</Link></li>
            </Column>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-sand/15 py-6 text-sm text-sand/60">
            <span>© TG-Homes {new Date().getFullYear()}</span>
            <div className="flex flex-wrap gap-6">
              {GA_ID && (
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS))}
                  className={linkClass}
                >
                  Cookie settings
                </button>
              )}
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className={linkClass}
              >
                Back to top
              </button>
            </div>
          </div>
        </div>

        <p
          aria-hidden
          className="pointer-events-none -mb-[0.22em] select-none whitespace-nowrap text-center text-[19vw] font-bold leading-none tracking-tighter text-sand/[0.06] xl:text-[15rem]"
        >
          TG-Homes
        </p>
      </div>
    </footer>
  );
};

export default SiteFooter;
