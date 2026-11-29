import { Link } from 'react-router-dom';
import { ArrowRight, Bath, BedDouble, MapPin, Star, Users } from 'lucide-react';

import { cn } from '@/lib/utils';
import { formatPrice } from '@/utils/currency';
import { countyOf } from '@/utils/listingFilters';
import { listingPhotoProps } from '@/utils/images';
import SaveButton from './SaveButton';
import { buttonVariants } from './button';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// One home, large: three photos beside its details. Used on the Homes page
// while there are only a few homes, so each one gets the room a grid card
// can't give it. `flip` puts the photos on the right (laptop only).
const HomeShowcaseCard = ({ place, query = '', flip = false, eager = false }) => {
  const { id, title, photos = [], amenities = [] } = place;
  const town = place.address.split(',')[0].trim();
  const county = countyOf(place);
  const href = `/place/${id}${query}`;
  const [main, ...rest] = photos;
  const side = rest.slice(0, 2);
  // The opening paragraph only; later ones start with their own headings.
  const summary = place.description?.split(/\n\s*\n/)[0].trim();

  return (
    <article className="relative grid overflow-hidden rounded-[28px] bg-paper shadow-[0_1px_2px_rgb(0_0_0/0.04)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <Link
        to={href}
        tabIndex={-1}
        aria-hidden
        className={cn(
          'group grid gap-1.5 p-1.5 sm:h-[400px] lg:h-[480px]',
          side.length > 0 && 'sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]',
          flip && 'lg:order-2',
        )}
      >
        <div className={cn('aspect-[4/3] min-h-0 overflow-hidden rounded-[22px] bg-ink/10 sm:aspect-auto', side.length > 0 && 'sm:row-span-2')}>
          {main && (
            <img
              {...listingPhotoProps(main, { sizes: '(min-width: 1024px) 40vw, (min-width: 640px) 66vw, 100vw', maxW: 1600, eager })}
              alt=""
              className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
            />
          )}
        </div>
        {side.map((photo) => (
          <div
            key={photo}
            className={cn('hidden min-h-0 overflow-hidden rounded-[22px] bg-ink/10 sm:block', side.length === 1 && 'sm:row-span-2')}
          >
            <img
              {...listingPhotoProps(photo, { sizes: '(min-width: 1024px) 20vw, 33vw', maxW: 800 })}
              alt=""
              className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
            />
          </div>
        ))}
      </Link>

      <div className="flex flex-col p-6 sm:p-8 lg:p-10">
        {place.review_count > 0 && (
          <p className="flex items-center gap-1.5 text-sm">
            <Star aria-hidden className="size-4 fill-gold text-gold" />
            <span className="tabular font-semibold">{Number(place.rating_average).toFixed(1)}</span>
            <span className="text-ink/65">· {plural(place.review_count, 'review')}</span>
          </p>
        )}

        <h2 className="mt-3 text-balance text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
          <Link to={href} className="underline-offset-4 hover:underline">
            {title}
          </Link>
        </h2>
        <p className="mt-2 flex items-center gap-1.5 text-ink/70">
          <MapPin aria-hidden className="size-4 shrink-0" />
          {town}
          {county && county !== town ? `, ${county}` : ''}
        </p>
        {summary && (
          <p className="mt-5 line-clamp-3 text-[15px] leading-relaxed text-ink/75">{summary}</p>
        )}

        <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <li className="flex items-center gap-2">
            <Users aria-hidden className="size-4 text-ink/60" />
            Up to {plural(place.max_guests, 'guest')}
          </li>
          {place.bedrooms > 0 && (
            <li className="flex items-center gap-2">
              <BedDouble aria-hidden className="size-4 text-ink/60" />
              {plural(place.bedrooms, 'bedroom')}
            </li>
          )}
          {place.bathrooms > 0 && (
            <li className="flex items-center gap-2">
              <Bath aria-hidden className="size-4 text-ink/60" />
              {plural(place.bathrooms, 'bathroom')}
            </li>
          )}
        </ul>

        {amenities.length > 0 && (
          <ul aria-label="Some of what's included" className="mt-5 flex flex-wrap gap-2">
            {amenities.slice(0, 4).map((a) => (
              <li key={a.id} className="rounded-full bg-sand px-3 py-1.5 text-xs font-medium">
                {a.name}
              </li>
            ))}
            {amenities.length > 4 && (
              <li className="rounded-full px-1 py-1.5 text-xs text-ink/65">+{amenities.length - 4} more</li>
            )}
          </ul>
        )}

        <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-t border-ink/10 pt-6 lg:mt-auto">
          <p className="tabular">
            <span className="text-2xl font-semibold tracking-tight">{formatPrice(place.nightly_price_cents, place.currency)}</span>
            <span className="text-ink/65"> a night</span>
          </p>
          <Link
            to={href}
            className={cn(buttonVariants({ size: 'lg' }), 'group font-semibold')}
          >
            View and book
            <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>

      <SaveButton
        place={place}
        className={cn('absolute top-4 bg-sand/90 text-ink shadow-sm backdrop-blur hover:bg-sand', flip ? 'right-4 lg:left-auto' : 'right-4 lg:right-auto lg:left-4')}
      />
    </article>
  );
};

export const HomeShowcaseSkeleton = () => (
  <div aria-hidden className="grid animate-pulse gap-1.5 overflow-hidden rounded-[28px] bg-paper p-1.5 motion-reduce:animate-none lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
    <div className="aspect-[4/3] rounded-[22px] bg-ink/10 sm:aspect-auto sm:h-[400px] lg:h-[480px]" />
    <div className="space-y-4 p-6 sm:p-8 lg:p-10">
      <div className="h-9 w-3/4 rounded bg-ink/10" />
      <div className="h-4 w-1/2 rounded bg-ink/10" />
      <div className="h-4 w-2/3 rounded bg-ink/10" />
    </div>
  </div>
);

export default HomeShowcaseCard;
