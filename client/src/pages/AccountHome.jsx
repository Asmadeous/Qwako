import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { ChevronRight, Plus } from 'lucide-react';

import { buttonVariants } from '@/components/ui/button';
import { useAuth } from '../../hooks';
import { api, errorMessageFrom } from '@/utils/axios';
import { formatPrice, formatPriceCompact } from '@/utils/currency';
import { Card, Gauge, MirrorBars, PillLink, Toggle } from '@/components/ui/DashCards';
import { cn } from '@/lib/utils';
import { isOwner, isTeam } from '@/utils/roles';
import GuestOverview from './GuestOverview';

const whenLabel = (iso) => {
  const days = differenceInCalendarDays(parseISO(iso), new Date());
  if (days <= 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 7) return `In ${days} days`;
  return format(parseISO(iso), 'd MMM');
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const Skeleton = ({ className }) => <div className={`animate-pulse rounded-lg bg-ink/[0.07] ${className}`} />;

// A big figure with a note under it, at the foot of a card.
const Figure = ({ value, note }) => (
  <p className="mt-auto flex flex-wrap items-baseline gap-x-3">
    <span className="tabular text-3xl font-light tracking-tight">{value}</span>
    {note && <span className="text-xs text-ink/50">{note}</span>}
  </p>
);

const occupancyWord = (percent) => (percent >= 70 ? 'Busy' : percent >= 40 ? 'Steady' : 'Quiet');

// Staff get today's work; money and homes are for the owner.
const OwnerOverview = ({ owner }) => {
  const [finances, setFinances] = useState(null);
  const [year, setYear] = useState(null);
  const [arrivals, setArrivals] = useState(null);
  const [homes, setHomes] = useState(null);
  const [today, setToday] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const empty = Promise.resolve({ data: null });
    Promise.all([
      api.get('/admin/bookings', { params: { view: 'upcoming' } }),
      owner ? api.get('/admin/listings') : empty,
      api.get('/admin/overview'),
    ])
      .then(([b, l, o]) => {
        setArrivals(b.data.bookings.slice(0, 6));
        setHomes(l.data?.listings ?? []);
        setToday(o.data);
      })
      .catch((err) => setError(errorMessageFrom(err)));
  }, [owner]);

  // Money for the chosen year (this year to begin with).
  useEffect(() => {
    if (!owner) return;
    api
      .get('/admin/finances', { params: { year: year ?? undefined } })
      .then(({ data }) => setFinances(data))
      .catch((err) => setError(errorMessageFrom(err)));
  }, [owner, year]);

  const main = finances?.currencies?.[0];
  const currency = main?.currency ?? 'KES';
  const money = (cents) => formatPrice(cents, currency);
  const refundsDue = finances?.currencies?.reduce((n, c) => n + c.refunds_due_count, 0) ?? 0;
  const noPhotos = homes?.filter((h) => h.photos.length === 0) ?? [];
  const noCategory = homes?.filter((h) => !h.category) ?? [];
  const live = homes?.filter((h) => h.status === 'published').length ?? 0;
  const months = main?.months ?? MONTHS.map((_, i) => ({ month: i + 1, received_cents: 0, refunded_cents: 0, net_cents: 0 }));
  const byHome = (main?.homes ?? []).filter((h) => h.net_cents > 0).slice(0, 4);
  const todos = [
    ...(today?.requests ?? []).map((r) => ({
      to: `/account/reservations/${r.id}`,
      text: `${r.guest_name} asks to book ${r.listing_title}. Answer by ${format(parseISO(r.requested_until), 'd MMM, HH:mm')}`,
    })),
    today?.unread_messages > 0 && {
      to: '/account/inbox?view=unread',
      text: `${today.unread_messages} unread ${today.unread_messages === 1 ? 'conversation' : 'conversations'}`,
    },
    today?.new_contact_messages > 0 && {
      to: '/account/inbox?view=contact',
      text: `${today.new_contact_messages} contact form ${today.new_contact_messages === 1 ? 'message' : 'messages'} to answer`,
    },
    refundsDue > 0 && {
      to: '/account/reservations?view=refunds',
      text: `${refundsDue} ${refundsDue === 1 ? 'refund is' : 'refunds are'} due to guests`,
    },
    noPhotos.length > 0 && {
      to: `/account/places/${noPhotos[0].id}`,
      text: `${noPhotos.length} ${noPhotos.length === 1 ? 'home has' : 'homes have'} no photos`,
    },
    noCategory.length > 0 && {
      to: '/account/places',
      text: `${noCategory.length} ${noCategory.length === 1 ? 'home has' : 'homes have'} no category`,
    },
  ].filter(Boolean);

  const thisYear = new Date().getFullYear();
  const shownYear = finances?.year ?? thisYear;
  const loading = <span className="text-ink/30">…</span>;
  const homesTotal = byHome.reduce((n, h) => n + h.net_cents, 0) || 1;

  return (
    <div className="pb-16">
      <header className="mx-4 mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-normal tracking-[-0.035em] md:text-[2.75rem] md:leading-[1.1]">Overview</h1>
        {owner && (
          <div className="flex flex-wrap gap-2">
            <Link to="/account/reservations/new" className={buttonVariants({ variant: 'outline' })}>
              <Plus aria-hidden className="size-4" />
              New booking
            </Link>
            <Link to="/account/places/new" className={cn(buttonVariants(), '!bg-gold !text-ink hover:!bg-gold/85')}>
              <Plus aria-hidden className="size-4" />
              Add a home
            </Link>
          </div>
        )}
      </header>

      {error && (
        <p role="alert" className="mx-4 mb-6 rounded-2xl border border-red-700/30 bg-red-50 p-4 text-sm text-red-900">
          {error}
        </p>
      )}

      <div className="mx-4 grid gap-4 lg:grid-cols-12">
        {owner && (
          <section className="grid gap-8 rounded-[28px] bg-paper p-5 sm:p-8 lg:col-span-12 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
            <div className="flex flex-col">
              <h2 className="text-lg font-normal leading-tight">Received this year</h2>
              <p className="mt-1 text-sm text-ink/50">Payments in, refunds out, in {shownYear}.</p>
              {!finances ? (
                <Skeleton className="mt-8 h-16 w-48" />
              ) : (
                <p className="tabular mt-8 text-5xl font-extralight tracking-[-0.04em] sm:text-6xl">
                  {formatPriceCompact(main?.net_cents ?? 0, currency)}
                </p>
              )}
              <dl className="mt-auto grid gap-2.5 pt-8 text-sm">
                {[
                  {
                    label: 'Received',
                    value: main?.received_cents,
                    dot: 'bg-gold',
                  },
                  {
                    label: 'Refunded',
                    value: main?.refunded_cents,
                    dot: 'bg-ink/25',
                  },
                  {
                    label: 'Booked ahead',
                    value: main?.booked_ahead_cents,
                    dot: 'border border-ink/30',
                  },
                ].map((row) => (
                  <div key={row.label} className="flex items-center gap-3">
                    <span aria-hidden className={cn('size-2 shrink-0 rounded-full', row.dot)} />
                    <dt className="grow text-ink/60">{row.label}</dt>
                    <dd className="tabular">{finances ? money(row.value ?? 0) : loading}</dd>
                  </div>
                ))}
                <div className="flex items-center gap-3 border-t border-ink/[0.08] pt-2.5">
                  <span aria-hidden className="size-2 shrink-0" />
                  <dt className="grow text-ink/60">Payments</dt>
                  <dd className="tabular">{finances ? main?.payments_count ?? 0 : loading}</dd>
                </div>
              </dl>
            </div>

            <div className="flex min-w-0 flex-col">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-ink/50">By month</p>
                {finances?.years?.length > 1 && (
                  <Toggle
                    label="Year"
                    value={finances.year}
                    onChange={setYear}
                    options={finances.years.slice(0, 3).map((y) => ({ value: y, label: String(y) }))}
                  />
                )}
              </div>
              {!finances ? (
                <Skeleton className="h-56 w-full" />
              ) : (
                <MirrorBars
                  ariaLabel={`Money received and refunded each month of ${finances.year}`}
                  labels={MONTHS}
                  titles={MONTHS.map((m) => `${m} ${finances.year}`)}
                  up={months.map((m) => m.received_cents)}
                  down={months.map((m) => m.refunded_cents)}
                  upLabel="Received"
                  downLabel="Refunded"
                  highlight={finances.year === thisYear ? new Date().getMonth() : undefined}
                  format={(v) => formatPriceCompact(v, currency)}
                />
              )}
            </div>
          </section>
        )}

        <Card
          title="Occupancy"
          kicker="Nights booked"
          action={<PillLink to="/account/calendar">Calendar</PillLink>}
          className={owner ? 'lg:col-span-4' : 'lg:col-span-6'}
        >
          {!today ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <>
              <Gauge value={today.occupancy_this_month} label={`this month · ${occupancyWord(today.occupancy_this_month)}`} />
              <p className="mt-auto flex justify-between border-t border-ink/[0.08] pt-3 text-sm">
                <span className="text-ink/60">Next 30 days</span>
                <span className="tabular">
                  {today.occupancy_next_30_days}% · {occupancyWord(today.occupancy_next_30_days)}
                </span>
              </p>
            </>
          )}
        </Card>

        <Card title="Today" kicker={format(new Date(), 'EEEE d MMMM')} className={owner ? 'lg:col-span-4' : 'lg:col-span-6'}>
          {!today ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <dl className="mt-auto grid">
              {[
                {
                  label: 'Arriving',
                  value: today.arrivals_today.length,
                  names: today.arrivals_today,
                },
                {
                  label: 'Leaving',
                  value: today.departures_today.length,
                  names: today.departures_today,
                },
                { label: 'Staying now', value: today.in_house },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-3 border-b border-ink/[0.08] py-2.5 first:pt-0 last:border-0 last:pb-0"
                >
                  <dt className="min-w-0 grow text-sm text-ink/60">
                    {item.label}
                    {item.names?.length > 0 && (
                      <span className="block truncate text-xs text-ink/45">{item.names.map((a) => a.guest_name).join(', ')}</span>
                    )}
                  </dt>
                  <dd className="tabular text-2xl font-light tracking-tight">{item.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </Card>

        {owner && (
          <div className="grid gap-4 lg:col-span-4">
            <Card title="Booked ahead" kicker="Confirmed stays to come" action={<PillLink to="/account/reservations">Bookings</PillLink>}>
              <Figure
                value={finances ? money(main?.booked_ahead_cents ?? 0) : loading}
                note={finances && `${main?.booked_ahead_count ?? 0} confirmed ${main?.booked_ahead_count === 1 ? 'stay' : 'stays'}`}
              />
            </Card>
            <Card title="Refunds due" kicker="Owed to guests" action={<PillLink to="/account/reservations?view=refunds">Refunds</PillLink>}>
              <Figure
                value={finances ? money(main?.refunds_due_cents ?? 0) : loading}
                note={finances && (refundsDue ? `${refundsDue} to pay back` : 'Nothing owed')}
              />
            </Card>
          </div>
        )}

        <Card
          title="Next arrivals"
          kicker="Upcoming stays"
          action={<PillLink to="/account/reservations">All bookings</PillLink>}
          className={owner ? 'lg:col-span-5' : 'lg:col-span-8'}
        >
          {!arrivals && !error ? (
            <div className="grid gap-2">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : arrivals?.length ? (
            <table className="w-full table-fixed text-sm">
              <colgroup>
                <col />
                <col className="w-20" />
                <col className="w-28" />
              </colgroup>
              <thead>
                <tr className="border-b border-ink/[0.08] text-left text-xs text-ink/50">
                  <th className="pb-2 font-normal">Guest</th>
                  <th className="pb-2 font-normal">Arrives</th>
                  <th className="pb-2 text-right font-normal">{owner ? 'Total' : 'Guests'}</th>
                </tr>
              </thead>
              <tbody>
                {arrivals.map((b) => (
                  <tr key={b.id} className="group border-b border-ink/[0.05] last:border-0">
                    <td className="py-2.5 pr-3">
                      <Link to={`/account/reservations/${b.id}`} className="flex items-center gap-3">
                        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-sand text-xs font-medium">
                          {b.guest.name.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate group-hover:underline">{b.guest.name}</span>
                          <span className="block truncate text-xs text-ink/50">
                            {b.listing.title}, {b.nights} {b.nights === 1 ? 'night' : 'nights'}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-3 text-ink/70">{whenLabel(b.check_in)}</td>
                    <td className="tabular whitespace-nowrap py-2.5 text-right">
                      {owner ? formatPrice(b.total_cents, b.currency) : `${b.guests_count} ${b.guests_count === 1 ? 'guest' : 'guests'}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-ink/55">No upcoming stays. New bookings show up here as soon as guests book.</p>
          )}
        </Card>

        {owner && (
          <Card
            title="Money by home"
            kicker={`Received in ${shownYear}, after refunds`}
            action={<PillLink to="/account/transactions">Transactions</PillLink>}
            className="lg:col-span-4"
          >
            {!finances ? (
              <Skeleton className="h-32 w-full" />
            ) : byHome.length ? (
              <ul className="grid gap-4">
                {byHome.map((h) => {
                  const share = Math.round((h.net_cents / homesTotal) * 100);
                  return (
                    <li key={h.listing_id}>
                      <p className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="truncate" title={h.title}>
                          {h.title}
                        </span>
                        <span className="tabular shrink-0">{money(h.net_cents)}</span>
                      </p>
                      <div className="mt-1.5 flex items-center gap-3">
                        <span aria-hidden className="h-1.5 grow overflow-hidden rounded-full bg-ink/[0.07]">
                          <span className="block h-full rounded-full bg-gold" style={{ width: `${share}%` }} />
                        </span>
                        <span className="tabular w-9 text-right text-xs text-ink/50">{share}%</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-ink/55">No payments yet this year. Each home's share shows here once guests pay.</p>
            )}
            <p className="mt-auto pt-5 text-xs text-ink/50">
              {homes ? `${homes.length} ${homes.length === 1 ? 'home' : 'homes'}, ${live} listed for guests` : ''}
            </p>
          </Card>
        )}

        <Card
          title="Needs your attention"
          kicker="To do"
          action={
            todos.length > 0 && (
              <span className="tabular grid size-8 place-items-center rounded-full bg-gold text-sm font-medium text-ink">
                {todos.length}
              </span>
            )
          }
          className={owner ? 'lg:col-span-3' : 'lg:col-span-4'}
        >
          {today && (homes || !owner) && todos.length === 0 && (
            <p className="text-sm text-ink/55">
              {owner
                ? 'Nothing right now. Requests, unread messages, refunds owed and homes missing photos show up here.'
                : 'Nothing right now. Requests and unread messages show up here.'}
            </p>
          )}
          {todos.length > 0 && (
            <ul className="grid gap-2">
              {todos.map((todo) => (
                <li key={todo.text}>
                  <Link
                    to={todo.to}
                    className="flex min-h-12 items-center gap-3 rounded-2xl bg-sand/60 px-3.5 py-3 text-sm transition-colors hover:bg-sand"
                  >
                    <span className="grow">{todo.text}</span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-ink/40" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
};

// /account: the owner's overview, or the guest's.
const AccountHome = () => {
  const { user } = useAuth();
  return isTeam(user) ? <OwnerOverview owner={isOwner(user)} /> : <GuestOverview />;
};

export default AccountHome;
