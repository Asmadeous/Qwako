import { listingPhotoProps } from '@/utils/images';

const capitalise = (word) => word.charAt(0).toUpperCase() + word.slice(1);

// Homes on their way: a photo, the place and a "Coming soon" tag. They have
// no page and no price, so there is nothing to click through to or book.
const ComingSoonHomes = ({ homes }) => {
  if (!homes?.length) return null;
  const towns = homes.map((home) => home.address.split(',')[0].trim());

  return (
    <section
      aria-labelledby="coming-soon-title"
      className="mt-16 overflow-hidden rounded-[32px] bg-teal p-5 text-sand sm:p-8 lg:p-10"
    >
      <div className="max-w-xl">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          <span aria-hidden className="size-1.5 rounded-full bg-gold" />
          Coming soon
        </p>
        <h2 id="coming-soon-title" className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-white md:text-4xl">
          New homes on the way
        </h2>
        <p className="mt-3 text-pretty text-sand/75">
          {new Intl.ListFormat('en-GB').format(towns)} {towns.length === 1 ? 'is' : 'are'} joining TG-Homes. They
          can't be booked yet.
        </p>
      </div>

      <ul className="mt-8 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {homes.map((home) => {
          const county = home.address.split(',')[1]?.trim();
          return (
            <li key={home.id} className="relative aspect-[3/4] overflow-hidden rounded-[22px] bg-white/10">
              {home.photo && (
                <img
                  {...listingPhotoProps(home.photo, { sizes: '(min-width: 1024px) 25vw, 50vw', maxW: 900 })}
                  alt=""
                  className="absolute inset-0 size-full object-cover"
                />
              )}
              <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-teal/0 via-teal/20 to-teal/95" />
              <span className="absolute left-3 top-3 rounded-full bg-sand/90 px-2.5 py-1 text-xs font-semibold text-ink backdrop-blur">
                Coming soon
              </span>
              <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-sand/80 sm:text-xs">
                  {capitalise(home.property_type)}
                  {county && <span className="hidden sm:inline"> · {county}</span>}
                </p>
                <h3 className="mt-1 text-base font-semibold leading-snug text-white sm:text-lg">{home.title}</h3>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default ComingSoonHomes;
