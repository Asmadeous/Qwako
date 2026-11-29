import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { isValid, parseISO } from 'date-fns';
import { toast } from 'react-toastify';
import { Star } from 'lucide-react';

import { usePlaces } from '../../hooks';
import PlaceCard, { PlaceCardSkeleton } from '@/components/ui/PlaceCard';
import HomeShowcaseCard, { HomeShowcaseSkeleton } from '@/components/ui/HomeShowcaseCard';
import ComingSoonHomes from '@/components/ui/ComingSoonHomes';
import useFetch from '@/utils/useFetch';
import Filters from '@/components/ui/Filters';
import { BUDGETS, DEFAULT_FILTERS, applyFilters, areaLabel } from '@/utils/listingFilters';
import { Button } from '@/components/ui/button';
import { api } from '@/utils/axios';
import { formatDate, toISODate } from '@/utils/format';
import { usePageMeta } from '@/utils/seo';
import { listingPhotoProps } from '@/utils/images';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 12;
// Up to this many homes, each gets a large card and the dates sit beside the
// title; past it, the smaller grid cards return.
const FEW_HOMES = 4;


const datesFrom = (params) => {
  const from = parseISO(params.get('check_in') || '');
  const to = parseISO(params.get('check_out') || '');
  return isValid(from) && isValid(to) && to > from ? { from, to } : { from: undefined, to: undefined };
};

// Guests from the home page search (?guests=), 1 to 8; 0 means any.
const guestsFrom = (params) => {
  const n = Number(params.get('guests'));
  return Number.isInteger(n) && n >= 1 && n <= 8 ? n : 0;
};

// Price band from the home page search (?budget=), one of the shilling bands.
const budgetFrom = (params) => {
  const id = params.get('budget');
  return BUDGETS.KES.some((band) => band.id === id) ? id : 'any';
};

// Photos of the bookable homes beside the title (two on a small laptop, three
// on a wider screen; none on phones and tablets), each a
// link to its home. Takes each home's first photo, then their second ones.
const HeaderPhotos = ({ places, loading }) => {
  const picks = [];
  for (let i = 0; picks.length < 3 && i < 3; i += 1) {
    places.forEach((place) => {
      const photo = place.photos?.[i];
      if (photo && picks.length < 3) picks.push({ place, photo });
    });
  }
  if (!loading && picks.length === 0) return null;
  const offsets = ['mt-10', 'mt-0', 'mt-16'];

  return (
    <div aria-hidden={loading || undefined} className="hidden grid-cols-2 items-start gap-3 lg:grid xl:grid-cols-3">
      {(loading ? [null, null, null] : picks).map((pick, i) => (
        <div
          key={pick ? pick.photo : i}
          className={cn('aspect-[3/4] overflow-hidden rounded-[24px] bg-ink/10', offsets[i], i === 2 && 'hidden xl:block')}
        >
          {pick && (
            <Link to={`/place/${pick.place.id}`} className="group relative block size-full" aria-label={pick.place.title}>
              <img
                {...listingPhotoProps(pick.photo, { sizes: '(min-width: 1024px) 18vw, 0px', maxW: 800, eager: true })}
                alt=""
                className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
              />
              <span className="absolute inset-x-2 bottom-2 truncate rounded-full bg-sand/90 px-3 py-1 text-xs font-medium text-ink backdrop-blur">
                {pick.place.title.split(',')[0]}
              </span>
            </Link>
          )}
        </div>
      ))}
    </div>
  );
};

const IndexPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { places, loading, error } = usePlaces();
  usePageMeta({ title: 'Homes', description: `Holiday homes across ${areaLabel(places)}, booked directly with the owner.` });
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS, guests: guestsFrom(searchParams), budget: budgetFrom(searchParams) }));
  const [dates, setDates] = useState(() => datesFrom(searchParams));
  const [freeIds, setFreeIds] = useState(null);
  const [checking, setChecking] = useState(false);
  const [shown, setShown] = useState(PAGE_SIZE);
  const datesChosen = Boolean(dates.from && dates.to);
  const few = loading || places.length <= FEW_HOMES;
  const comingSoon = useFetch('/listings/coming_soon').data?.listings ?? [];
  // Average guest rating across every bookable home, weighted by review count.
  const reviewCount = places.reduce((n, p) => n + (p.review_count || 0), 0);
  const rating = reviewCount
    ? places.reduce((sum, p) => sum + (p.rating_average || 0) * (p.review_count || 0), 0) / reviewCount
    : null;

  // Dates and guests live in the address so a search can be shared and the
  // booking form starts with them; the server says which homes are free.
  const searchQuery = (withDates) => {
    const query = new URLSearchParams();
    if (withDates && datesChosen) {
      query.set('check_in', toISODate(dates.from));
      query.set('check_out', toISODate(dates.to));
    }
    if (filters.guests > 0) query.set('guests', String(filters.guests));
    if (filters.budget !== 'any') query.set('budget', filters.budget);
    return query;
  };

  useEffect(() => {
    setSearchParams(searchQuery(true), { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datesChosen, dates.from, dates.to, filters.guests, filters.budget]);

  useEffect(() => {
    if (!datesChosen) {
      setFreeIds(null);
      return;
    }
    const check_in = toISODate(dates.from);
    const check_out = toISODate(dates.to);
    setChecking(true);
    api
      .get('/listings', { params: { check_in, check_out } })
      .then(({ data }) => setFreeIds(new Set(data.listings.map((l) => l.id))))
      .catch(() => setFreeIds(null))
      .finally(() => setChecking(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datesChosen, dates.from, dates.to]);

  const results = useMemo(() => {
    const list = applyFilters(places, filters);
    return freeIds ? list.filter((p) => freeIds.has(p.id)) : list;
  }, [places, filters, freeIds]);

  useEffect(() => setShown(PAGE_SIZE), [filters, freeIds]);

  const clearDates = () => {
    setDates({ from: undefined, to: undefined });
  };

  // Shown once when an old listing link redirected here.
  useEffect(() => {
    const notice = location.state?.notice;
    if (!notice) return;
    toast.info(notice, { toastId: 'stay-notice' });
    navigate(location.pathname + location.search, { replace: true, state: null });
  }, [location, navigate]);

  return (
    <div className="px-4 pt-24 pb-24 md:pt-28">
      <div className="mb-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center">
        <header className="max-w-2xl">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink/60">
            <span aria-hidden className="size-1.5 rounded-full bg-gold" />
            Holiday homes in Kenya
          </p>
          <h1 className="mt-4 font-bold tracking-tight text-5xl leading-[1.05] md:text-7xl">Homes</h1>
          <p className="mt-4 max-w-lg text-lg text-ink/70">
            Holiday homes across {areaLabel(places)}, booked directly with the owner.
          </p>
          {!loading && !error && places.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
              <li>
                <span className="tabular block text-4xl font-semibold tracking-tight">{places.length}</span>
                <span className="text-sm text-ink/65">{places.length === 1 ? 'home to book' : 'homes to book'}</span>
              </li>
              {rating && (
                <li>
                  <span className="tabular flex items-center gap-1.5 text-4xl font-semibold tracking-tight">
                    <Star aria-hidden className="size-7 fill-gold text-gold" />
                    {rating.toFixed(1)}
                  </span>
                  <span className="text-sm text-ink/65">
                    from {reviewCount} guest {reviewCount === 1 ? 'review' : 'reviews'}
                  </span>
                </li>
              )}
            </ul>
          )}
        </header>
        <HeaderPhotos places={places} loading={loading} />
      </div>

      {error ? (
        <p role="alert" className="py-16 text-ink/80">
          {error}
        </p>
      ) : (
        <>
          <Filters
            places={places}
            filters={filters}
            setFilters={setFilters}
            resultCount={results.length}
            dates={dates}
            onDates={setDates}
            datesNote={
              datesChosen &&
              (checking ? 'Checking which homes are free...' : `Free from ${formatDate(dates.from)} to ${formatDate(dates.to)}`)
            }
          />
          {loading ? (
            few ? (
              <div className="mt-8 grid gap-8">
                <HomeShowcaseSkeleton />
                <HomeShowcaseSkeleton />
              </div>
            ) : (
              <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }, (_, i) => (
                  <PlaceCardSkeleton key={i} />
                ))}
              </div>
            )
          ) : results.length > 0 && few ? (
            <div className="mt-8 grid gap-8">
              {results.map((place, i) => (
                <HomeShowcaseCard
                  key={place.id}
                  place={place}
                  flip={i % 2 === 1}
                  eager={i === 0}
                  query={searchQuery(true).size ? `?${searchQuery(true)}` : ''}
                />
              ))}
            </div>
          ) : results.length > 0 ? (
            <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {results.slice(0, shown).map((place) => (
                <PlaceCard place={place} key={place.id} query={searchQuery(true).size ? `?${searchQuery(true)}` : ''} />
              ))}
            </div>
          ) : null}
          {!loading && results.length > shown && (
            <div className="mt-10 flex flex-col items-center gap-2">
              <p className="text-sm text-ink/65">
                Showing {shown} of {results.length} homes
              </p>
              <Button variant="outline" onClick={() => setShown((n) => n + PAGE_SIZE)}>
                Show more homes
              </Button>
            </div>
          )}
          {!loading && results.length === 0 && (
            <div className="mt-8 rounded-[28px] bg-paper px-6 py-14 text-center shadow-[0_1px_2px_rgb(0_0_0/0.05)]">
              <h2 className="text-balance text-3xl font-semibold tracking-tight">
                {datesChosen ? 'No homes free for those dates.' : 'No homes match those filters.'}
              </h2>
              <p className="mt-2 text-ink/70">
                {datesChosen ? 'Try other dates, or clear the dates to see every home.' : 'Remove a filter or widen your price range to see more.'}
              </p>
              <Button
                className="mt-6"
                onClick={() => {
                  setFilters(DEFAULT_FILTERS);
                  clearDates();
                }}
              >
                Clear search
              </Button>
            </div>
          )}
          <ComingSoonHomes homes={comingSoon} />
        </>
      )}
    </div>
  );
};

export default IndexPage;
