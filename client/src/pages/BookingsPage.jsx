import { Link, useSearchParams } from 'react-router-dom';
import { ErrorNote, ViewTabs } from '@/components/ui/PageStates';

import AccountNav from '@/components/ui/AccountNav';
import PlaceImg from '@/components/ui/PlaceImg';
import BookingDates from '@/components/ui/BookingDates';
import Spinner from '@/components/ui/Spinner';
import Pagination, { pageProps } from '@/components/ui/Pagination';
import useFetch from '@/utils/useFetch';
import usePageParam from '@/utils/usePageParam';
import { formatPrice } from '@/utils/currency';
import { bookingStatusLabel } from '@/utils/bookingStatus';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// The guest's bookings, a tab and a page at a time: upcoming soonest first,
// past and cancelled latest first.
const BookingsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = ['upcoming', 'past', 'cancelled'].includes(searchParams.get('view')) ? searchParams.get('view') : 'upcoming';
  const [page, setPage] = usePageParam();
  const { data, error, loading, reload } = useFetch('/bookings', { view, page });

  if (loading && !data) return <Spinner />;
  if (error) {
    return (
      <div>
        <AccountNav />
        <ErrorNote onRetry={reload}>We couldn't load your bookings.</ErrorNote>
      </div>
    );
  }

  const shown = data.bookings;
  const emptyText = {
    upcoming: 'No bookings coming up.',
    past: 'No past stays yet.',
    cancelled: 'No cancelled bookings.',
  };

  return (
    <div>
      <AccountNav />
      <ViewTabs
        label="Bookings"
        current={view}
        onChange={(id) => setSearchParams(id === 'upcoming' ? {} : { view: id })}
        tabs={[
          { id: 'upcoming', label: 'Upcoming', count: data.counts.upcoming },
          { id: 'past', label: 'Past', count: data.counts.past },
          { id: 'cancelled', label: 'Cancelled' },
        ]}
      />
      <div className="mx-4 grid gap-4">
        {shown.length > 0 ? (
          shown.map((booking) => (
            <Link
              to={`/account/bookings/${booking.id}`}
              className="group flex flex-col gap-4 overflow-hidden rounded-[28px] bg-paper p-3 transition-colors hover:bg-paper/70 sm:flex-row sm:gap-5"
              key={booking.id}
            >
              <div className="h-40 w-full shrink-0 overflow-hidden rounded-[20px] bg-ink/10 sm:h-36 sm:w-52">
                {booking.listing.photos[0] && (
                  <PlaceImg place={booking.listing} className="h-full w-full object-cover" />
                )}
              </div>
              <div className="flex grow flex-col justify-between gap-3 px-1 pb-1 sm:py-1 sm:pr-2">
                <div>
                  <span className="inline-flex min-h-7 items-center rounded-full bg-ink/[0.05] px-3 text-xs font-medium text-ink/70">
                    {bookingStatusLabel(booking.status)}
                  </span>
                  <h2 className="mt-2 text-2xl font-light leading-tight tracking-tight">{booking.listing.title}</h2>
                  <BookingDates booking={booking} className="mt-2 text-sm text-ink/55" />
                </div>
                <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span>
                    Total <strong className="font-medium">{formatPrice(booking.total_cents, booking.currency)}</strong>
                  </span>
                  {booking.reviewable && <span className="inline-flex min-h-7 items-center rounded-full bg-gold px-3 text-xs font-medium text-ink">Write a review</span>}
                </span>
              </div>
            </Link>
          ))
        ) : (
          <div className="rounded-[28px] bg-paper p-8 md:p-12">
            <h2 className="text-2xl font-light tracking-tight">{emptyText[view]}</h2>
            <p className="mt-3 max-w-md text-sm text-ink/55">
              Pick a home and your dates. Your bookings will show up here.
            </p>
            <Link to="/homes" className={cn(buttonVariants(), 'mt-6 !bg-gold !text-ink hover:!bg-gold/85')}>
              Browse homes
            </Link>
          </div>
        )}
      </div>
      <Pagination {...pageProps(data)} onPage={setPage} label="bookings" className="mx-4 pb-8" />
    </div>
  );
};

export default BookingsPage;
