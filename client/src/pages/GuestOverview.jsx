import { Link } from 'react-router-dom';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { ArrowUpRight, ChevronRight, Star } from 'lucide-react';

import AccountNav from '@/components/ui/AccountNav';
import BookingDates from '@/components/ui/BookingDates';
import { Card } from '@/components/ui/DashCards';
import PlaceImg from '@/components/ui/PlaceImg';
import { ErrorNote, Skeleton } from '@/components/ui/PageStates';
import { buttonVariants } from '@/components/ui/button';
import { useAuth } from '../../hooks';
import { useNotifications } from '@/providers/NotificationsProvider';
import { useSaved } from '@/providers/SavedProvider';
import { bookingStatusLabel } from '@/utils/bookingStatus';
import { readViewed } from '@/utils/recentlyViewed';
import useFetch from '@/utils/useFetch';
import { cn } from '@/lib/utils';

const countdown = (iso) => {
  const days = differenceInCalendarDays(parseISO(iso), new Date());
  if (days <= 0) return 'Check-in is today';
  if (days === 1) return 'Check-in is tomorrow';
  return `Check-in in ${days} days`;
};

// The guest's home page: their next booking first, then what needs doing.
const GuestOverview = () => {
  const { user } = useAuth();
  const { savedIds } = useSaved();
  const notifications = useNotifications();
  const bookings = useFetch('/bookings');
  const conversations = useFetch('/conversations');
  const today = format(new Date(), 'yyyy-MM-dd');
  const list = bookings.data?.bookings ?? [];
  const live = ['confirmed', 'requested', 'pending_payment'];
  const upcoming = list.filter((b) => live.includes(b.status) && b.check_out >= today).sort((a, b) => a.check_in.localeCompare(b.check_in));
  const next = upcoming[0];
  const toReview = list.filter((b) => b.reviewable);
  const unread = conversations.data?.conversations.filter((c) => c.unread).length ?? 0;
  const viewed = readViewed();

  const both = toReview.length > 0 && viewed.length > 0;

  return (
    <div className="pb-16">
      <AccountNav description={`Welcome back, ${user.name.split(' ')[0]}.`} />
      {bookings.error && <ErrorNote onRetry={bookings.reload}>{bookings.error}</ErrorNote>}

      <div className="mx-4 grid gap-4 lg:grid-cols-12 [&>*]:min-w-0">
        <section aria-labelledby="next-booking" className="rounded-[28px] bg-paper p-3 sm:p-4 lg:col-span-12">
          <h2 id="next-booking" className="sr-only">
            Your next booking
          </h2>
          {bookings.loading ? (
            <Skeleton className="h-56 w-full rounded-[22px]" />
          ) : next ? (
            <Link to={`/account/bookings/${next.id}`} className="group grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-4">
              <div className="h-48 overflow-hidden rounded-[22px] bg-ink/10 md:h-64">
                <PlaceImg place={next.listing} className="size-full object-cover" />
              </div>
              <div className="flex flex-col justify-center gap-2 p-3 md:p-6">
                <p>
                  <span className="inline-flex min-h-7 items-center rounded-full bg-gold px-3 text-xs font-medium text-ink">
                    {countdown(next.check_in)}
                  </span>
                </p>
                <p className="mt-1 text-balance text-3xl font-light leading-tight tracking-tight md:text-4xl">{next.listing.title}</p>
                <BookingDates booking={next} className="text-sm text-ink/60" />
                <p className="text-sm text-ink/50">{bookingStatusLabel(next.status)}</p>
                <span className="mt-3 inline-flex min-h-8 w-fit items-center gap-1 rounded-full bg-ink/[0.05] px-3 text-xs font-medium text-ink/70 transition-colors group-hover:bg-ink/10 group-hover:text-ink">
                  Booking details, check-in and receipt <ChevronRight aria-hidden className="size-3.5" />
                </span>
              </div>
            </Link>
          ) : (
            <div className="p-3 sm:p-4">
              <p className="text-2xl font-light tracking-tight">No bookings coming up.</p>
              <p className="mt-2 text-sm text-ink/55">Pick a home and your dates; your next booking shows here.</p>
              <Link to="/homes" className={cn(buttonVariants(), 'mt-5 !bg-gold !text-ink hover:!bg-gold/85')}>
                Browse homes
              </Link>
            </div>
          )}
        </section>

        <section aria-label="Your account at a glance" className="grid grid-cols-2 gap-4 lg:col-span-12 lg:grid-cols-4">
          {[
            { label: 'Upcoming bookings', value: upcoming.length, to: '/account/bookings' },
            { label: 'Saved homes', value: savedIds.size, to: '/account/saved' },
            { label: 'Unread messages', value: unread, to: '/account/messages' },
            { label: 'Notifications', value: notifications.data?.unread ?? 0, to: '/account/notifications' },
          ].map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="group flex min-h-32 flex-col rounded-[28px] bg-paper p-5 transition-colors hover:bg-paper/70 sm:p-6"
            >
              <span className="flex items-start justify-between gap-2 text-xs text-ink/50">
                {item.label}
                <ArrowUpRight aria-hidden className="size-3.5 shrink-0 text-ink/30 transition-colors group-hover:text-ink" />
              </span>
              <span className="tabular mt-auto pt-4 text-4xl font-light tracking-tight">{item.value}</span>
            </Link>
          ))}
        </section>

        {toReview.length > 0 && (
          <Card
            title="Tell other guests how it was"
            kicker="Reviews"
            action={
              <span className="tabular grid size-8 place-items-center rounded-full bg-gold text-sm font-medium text-ink">
                {toReview.length}
              </span>
            }
            className={both ? 'lg:col-span-5' : 'lg:col-span-12'}
          >
            <ul className="grid gap-2">
              {toReview.map((b) => (
                <li key={b.id}>
                  <Link
                    to={`/account/bookings/${b.id}`}
                    className="flex min-h-12 items-center gap-3 rounded-2xl bg-sand/60 px-3.5 py-3 text-sm transition-colors hover:bg-sand"
                  >
                    <Star aria-hidden className="size-4 shrink-0 text-gold" />
                    <span className="grow">Review your stay at {b.listing.title}</span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-ink/40" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {viewed.length > 0 && (
          <Card title="Recently viewed" className={both ? 'lg:col-span-7' : 'lg:col-span-12'}>
            <ul className={cn('grid grid-cols-2 gap-4 md:grid-cols-3', !both && 'lg:grid-cols-6')}>
              {viewed.map((p) => (
                <li key={p.id}>
                  <Link to={`/place/${p.id}`} className="group block">
                    <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-ink/10">
                      {p.photo && <img src={p.photo} alt="" className="size-full object-cover" loading="lazy" />}
                    </div>
                    <p className="mt-2 truncate text-sm group-hover:underline">{p.title}</p>
                    <p className="truncate text-xs text-ink/50">{p.address}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
};

export default GuestOverview;
