import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { BedDouble, Bath, ChevronLeft, Clock, DoorOpen, MessageSquare, Play, Users } from 'lucide-react';

import { api } from '@/utils/axios';
import { formatPrice } from '@/utils/currency';
import AddressLink from '@/components/ui/AddressLink';
import { AreaMap } from '@/components/ui/HomeMap';
import BookingWidget from '@/components/ui/BookingWidget';
import PlaceGallery from '@/components/ui/PlaceGallery';
import PerksWidget from '@/components/ui/PerksWidget';
import { Button } from '@/components/ui/button';
import SaveButton from '@/components/ui/SaveButton';
import StartConversationDialog from '@/components/ui/StartConversationDialog';
import { Stars } from '@/components/ui/StarRating';
import { useAuth } from '../../hooks';
import { formatDate, plural, PROPERTY_TYPES, POLICIES } from '@/utils/format';
import { rememberViewed } from '@/utils/recentlyViewed';
import { absoluteUrl, usePageMeta } from '@/utils/seo';

const PlaceSkeleton = () => (
  <div aria-busy="true" className="animate-pulse px-4 pt-24 motion-reduce:animate-none md:pt-28">
    <span className="sr-only">Loading home</span>
    <div className="h-4 w-20 rounded bg-ink/10" />
    <div className="mt-4 h-14 w-2/3 rounded bg-ink/10" />
    <div className="mt-3 h-4 w-1/3 rounded bg-ink/10" />
    <div className="mt-6 aspect-[4/3] rounded-2xl bg-ink/10 md:aspect-auto md:h-[min(62dvh,540px)]" />
  </div>
);

// What search engines read about a home (schema.org). Guest reviews are left
// out: Google does not show a business's reviews of itself from its own site.
const lodgingData = (place) => ({
  '@context': 'https://schema.org',
  '@type': 'LodgingBusiness',
  name: place.title,
  description: place.description,
  url: absoluteUrl(window.location.pathname),
  image: (place.photos ?? []).slice(0, 6).map(absoluteUrl),
  address: place.address,
  priceRange: `${formatPrice(place.nightly_price_cents, place.currency)} a night`,
  ...(place.bedrooms > 0 ? { numberOfRooms: place.bedrooms } : {}),
  ...(place.check_in_time ? { checkinTime: place.check_in_time } : {}),
  ...(place.check_out_time ? { checkoutTime: place.check_out_time } : {}),
  amenityFeature: (place.amenities ?? []).map((a) => ({
    '@type': 'LocationFeatureSpecification',
    name: a.name,
    value: true,
  })),
});

const PlacePage = () => {
  const { id } = useParams();
  const [place, setPlace] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [bookingInView, setBookingInView] = useState(false);
  const [asking, setAsking] = useState(false);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewsError, setReviewsError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let current = true;
    setPlace(null);
    setNotFound(false);
    api
      .get(`/listings/${id}`)
      .then(({ data }) => current && setPlace(data.listing))
      .catch(() => current && setNotFound(true));
    return () => {
      current = false;
    };
  }, [id]);

  useEffect(() => {
    if (place) rememberViewed(place);
  }, [place]);

  usePageMeta({
    title: place?.title,
    description: place?.description,
    image: place?.photos?.[0],
    structuredData: place && lodgingData(place),
  });

  // The phone booking bar steps aside while the booking box itself is on screen.
  useEffect(() => {
    const box = place && document.getElementById('booking');
    if (!box) return undefined;
    const observer = new IntersectionObserver(([entry]) => setBookingInView(entry.isIntersecting));
    observer.observe(box);
    return () => observer.disconnect();
  }, [place]);

  // Old or removed listing links go back to the homes list.
  if (notFound) {
    return <Navigate to="/homes" replace state={{ notice: 'That home is no longer listed.' }} />;
  }

  if (!place) return <PlaceSkeleton />;

  const askOwner = () => {
    if (!user) return navigate('/login', { state: { from: location.pathname } });
    setAsking(true);
  };

  // The page brings the newest 20 reviews; older ones load 20 at a time.
  const showMoreReviews = async () => {
    setLoadingReviews(true);
    setReviewsError('');
    try {
      const { data } = await api.get(`/listings/${place.id}/reviews`, { params: { page: place.reviews_next_page } });
      setPlace({ ...place, reviews: [...place.reviews, ...data.reviews], reviews_next_page: data.next_page });
    } catch {
      setReviewsError('We could not load more reviews. Please try again.');
    } finally {
      setLoadingReviews(false);
    }
  };

  const scrollToBooking = () =>
    document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <article className="px-4 pt-24 pb-28 md:pt-28 md:pb-24">
      <Link
        to="/homes"
        className="-ml-1 inline-flex min-h-11 items-center gap-1 text-sm text-ink/70 transition-colors hover:text-ink"
      >
        <ChevronLeft aria-hidden className="size-4" />
        All homes
      </Link>

      <header className="mb-6 mt-1">
        <div className="flex items-start justify-between gap-4">
          <h1 className="font-bold tracking-tight text-5xl leading-[1.05] md:text-6xl">{place.title}</h1>
          <SaveButton place={place} withLabel className="mt-2 border border-ink/20 px-4 hover:border-ink/50" />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          {place.review_count > 0 && (
            <a href="#reviews" className="inline-flex items-center gap-1.5 underline decoration-ink/25 underline-offset-4">
              <Stars value={place.rating_average} />
              {Number(place.rating_average).toFixed(1)} ({plural(place.review_count, 'review')})
            </a>
          )}
          <AddressLink placeAddress={place.address} />
          <span className="inline-flex items-center gap-1.5 text-ink/75">
            <Users aria-hidden strokeWidth={1.5} className="size-4" />
            Sleeps {place.max_guests}
          </span>
          {place.videos?.length > 0 && (
            <a
              href="#videos"
              className="inline-flex items-center gap-1.5 text-ink/75 underline decoration-ink/25 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
            >
              <Play aria-hidden strokeWidth={1.5} className="size-4" />
              {place.videos.length === 1 ? 'Video tour' : `${place.videos.length} videos`}
            </a>
          )}
        </div>
      </header>

      <PlaceGallery place={place} />

      <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,1fr)_360px] lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16">
        <div>
          <ul aria-label="The home" className="mb-8 flex flex-wrap gap-x-6 gap-y-3 border-b border-ink/15 pb-6 text-sm">
            <li className="flex items-center gap-2">
              <DoorOpen aria-hidden strokeWidth={1.5} className="size-5" />
              {PROPERTY_TYPES[place.property_type] ?? 'Home'}
            </li>
            <li className="flex items-center gap-2">
              <BedDouble aria-hidden strokeWidth={1.5} className="size-5" />
              {place.bedrooms === 0 ? 'Studio' : plural(place.bedrooms, 'bedroom')}
            </li>
            <li className="flex items-center gap-2">
              <Bath aria-hidden strokeWidth={1.5} className="size-5" />
              {plural(place.bathrooms, 'bathroom')}
            </li>
            <li className="flex items-center gap-2">
              <Clock aria-hidden strokeWidth={1.5} className="size-5" />
              Check-in from {place.check_in_time}, check-out by {place.check_out_time}
            </li>
          </ul>
          <section className="pb-8">
            <h2 className="font-bold tracking-tight text-3xl">About this home</h2>
            <p className="mt-4 max-w-[65ch] whitespace-pre-line text-lg leading-relaxed text-ink/85">
              {place.description}
            </p>
          </section>

          {place.videos?.length > 0 && (
            <section id="videos" className="scroll-mt-24 border-t border-ink/15 py-8">
              <h2 className="font-bold tracking-tight text-3xl">{place.videos.length === 1 ? 'Video tour' : 'Videos'}</h2>
              <div className="mt-5 grid gap-4">
                {place.videos.map((src, i) => (
                  <video
                    key={src}
                    src={src}
                    controls
                    preload="metadata"
                    playsInline
                    aria-label={`${place.title}, video ${i + 1} of ${place.videos.length}`}
                    className="aspect-video w-full rounded-2xl bg-ink"
                  />
                ))}
              </div>
            </section>
          )}

          <PerksWidget perks={place.amenities} />

          {place.house_rules && (
            <section className="border-t border-ink/15 py-8">
              <h2 className="font-bold tracking-tight text-3xl">House rules</h2>
              <p className="mt-4 max-w-[65ch] whitespace-pre-line leading-relaxed text-ink/85">
                {place.house_rules}
              </p>
            </section>
          )}
          {place.map_area && (
            <section id="location" className="scroll-mt-24 border-t border-ink/15 py-8">
              <h2 className="font-bold tracking-tight text-3xl">Where you'll be</h2>
              <p className="mt-2 text-ink/75">{place.address}</p>
              <div className="mt-4">
                <AreaMap area={place.map_area} />
              </div>
            </section>
          )}
          <section className="border-t border-ink/15 py-8">
            <h2 className="font-bold tracking-tight text-3xl">Cancellation</h2>
            <p className="mt-4 max-w-[65ch] leading-relaxed text-ink/85">
              <strong className="font-semibold">{POLICIES[place.cancellation_policy]?.label ?? 'Flexible'}.</strong>{' '}
              {place.cancellation_policy_text} If the owner cancels, you get all your money back.
              {place.booking_type === 'request' && ' This home takes requests: the owner replies within 24 hours, and you are refunded in full if they decline.'}
            </p>
            {place.licence_number && <p className="mt-3 text-sm text-ink/60">Licence {place.licence_number}</p>}
          </section>

          <section id="reviews" className="scroll-mt-24 border-t border-ink/15 py-8">
            <h2 className="font-bold tracking-tight text-3xl">
              {place.review_count > 0 ? `${Number(place.rating_average).toFixed(1)} from ${plural(place.review_count, 'review')}` : 'Reviews'}
            </h2>
            {place.reviews?.length ? (
              <ul className="mt-5 grid gap-6 md:grid-cols-2">
                {place.reviews.map((review) => (
                  <li key={review.id}>
                    <p className="flex items-center gap-2 text-sm">
                      <span className="font-semibold">{review.author_name}</span>
                      <span className="text-ink/55">{formatDate(review.created_at)}</span>
                    </p>
                    <Stars value={review.rating} className="mt-1" />
                    {review.comment && <p className="mt-2 text-pretty leading-relaxed text-ink/85">{review.comment}</p>}
                    {review.owner_reply && (
                      <p className="mt-2 border-l-2 border-ink/20 pl-3 text-sm text-ink/70">Owner: {review.owner_reply}</p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-ink/70">No reviews yet. Guests can review after their stay.</p>
            )}
            {place.reviews_next_page && (
              <Button variant="outline" className="mt-6" onClick={showMoreReviews} disabled={loadingReviews}>
                {loadingReviews ? 'Loading...' : 'Show more reviews'}
              </Button>
            )}
            {reviewsError && (
              <p role="alert" className="mt-3 text-sm font-semibold text-red-800">
                {reviewsError}
              </p>
            )}
          </section>
        </div>

        <aside id="booking" className="scroll-mt-24 self-start md:sticky md:top-24">
          <BookingWidget place={place} />
          <Button variant="outline" className="mt-3 w-full" onClick={askOwner}>
            <MessageSquare aria-hidden className="size-4" />
            Message the owner
          </Button>
        </aside>
      </div>

      <StartConversationDialog
        open={asking}
        onOpenChange={setAsking}
        params={{ listing_id: place.id }}
        title={`Ask about ${place.title}`}
        onSent={(conversationId) => navigate(`/account/messages/${conversationId}`)}
      />

      {/* Phones: keep the price and a way to book in reach. */}
      <div
        className={`right-scroll-bar-position fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-ink/15 bg-sand px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-[transform,opacity] duration-200 md:hidden ${
          bookingInView ? 'pointer-events-none translate-y-full opacity-0' : ''
        }`}
        aria-hidden={bookingInView || undefined}
      >
        <p className="flex items-baseline gap-1.5">
          <span className="tabular font-bold tracking-tight text-2xl leading-none">{formatPrice(place.nightly_price_cents, place.currency)}</span>
          <span className="text-sm text-ink/70">a night</span>
        </p>
        <Button onClick={scrollToBooking}>Check dates</Button>
      </div>
    </article>
  );
};

export default PlacePage;
