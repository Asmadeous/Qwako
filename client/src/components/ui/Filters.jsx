import { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import DatePickerWithRange from '@/components/ui/DatePickerWithRange';
import { FilterButton, FilterChip, FilterSelect, SearchField, filterShell } from '@/components/ui/filter-controls';
import { cn } from '@/lib/utils';

import {
  DEFAULT_FILTERS,
  amenitiesIn,
  SORTS,
  activeFilterCount,
  budgetsFor,
  categoriesIn,
  countiesIn,
  countriesIn,
  moreFilterCount,
} from '@/utils/listingFilters';

const choices = (items) => items.map((c) => ({ value: c, label: c }));
const GUESTS = [
  { value: '0', label: 'Any guests' },
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
    value: String(n),
    label: `${n} ${n === 1 ? 'guest' : 'guests'}`,
  })),
];

// The Homes page's search: one row of pills on a laptop; on a phone, the search
// box and then a row of pills that scrolls sideways. `dates` and `onDates`
// are the stay dates; `datesNote` says which homes are free for them.
const Filters = ({ places, filters, setFilters, resultCount, dates, onDates, datesNote }) => {
  const [showMore, setShowMore] = useState(false);
  const set = (patch) => setFilters((f) => ({ ...f, ...patch }));
  const counties = countiesIn(places, filters.region);
  const categories = categoriesIn(places);
  const amenities = amenitiesIn(places);
  const countries = countriesIn(places);
  // With one country (Kenya at launch) the first choice is the county.
  const manyCountries = countries.length > 1;
  const budgets = budgetsFor(places, filters.region);
  const moreCount = moreFilterCount(filters, manyCountries);

  const toggleAmenity = (id) =>
    set({
      amenities: filters.amenities.includes(id)
        ? filters.amenities.filter((a) => a !== id)
        : [...filters.amenities, id],
    });

  return (
    <section aria-label="Search and filter homes" className="space-y-4">
      <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
        <SearchField
          label="Search by name or place"
          value={filters.query}
          onChange={(query) => set({ query })}
          placeholder="Search by name, town or county"
          className="xl:min-w-0 xl:flex-1"
        />

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] xl:mx-0 xl:overflow-visible xl:px-0">
          <div className="flex shrink-0 items-center">
            <DatePickerWithRange
              id="search-dates"
              value={dates}
              onChange={onDates}
              placeholder="Any dates"
              compact
              className={cn(filterShell, 'min-h-0 w-[11.5rem] shrink-0 whitespace-nowrap border-0 px-4 py-0 hover:border-0')}
            />
            {/* Always takes its space, so picking a date never moves the calendar. */}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Clear dates"
              aria-hidden={!dates.from}
              tabIndex={dates.from ? undefined : -1}
              className={cn(!dates.from && 'invisible')}
              onClick={() => onDates({ from: undefined, to: undefined })}
            >
              <X aria-hidden />
            </Button>
          </div>

          {manyCountries ? (
            <FilterSelect
              label="Country"
              value={filters.region}
              onChange={(v) => set({ region: v, county: 'all', budget: 'any' })}
              options={[{ value: 'all', label: 'Everywhere' }, ...choices(countries)]}
            />
          ) : (
            <FilterSelect
              label="County"
              value={filters.county}
              onChange={(v) => set({ county: v })}
              options={[{ value: 'all', label: `All of ${countries[0] ?? 'Kenya'}` }, ...choices(counties)]}
            />
          )}

          <FilterSelect
            label="Guests"
            value={String(filters.guests)}
            onChange={(v) => set({ guests: Number(v) })}
            options={GUESTS}
            className="min-w-[8.5rem]"
          />

          <FilterSelect
            label="Sort by"
            value={filters.sort}
            onChange={(v) => set({ sort: v })}
            options={SORTS.map((o) => ({ value: o.id, label: o.label }))}
          />

          <FilterButton
            active={showMore}
            count={moreCount}
            aria-expanded={showMore}
            aria-controls="more-filters"
            onClick={() => setShowMore((open) => !open)}
          >
            <SlidersHorizontal aria-hidden className="size-4" />
            More filters
          </FilterButton>
        </div>
      </div>

      {datesNote && (
        <p aria-live="polite" className="px-1 text-sm text-ink/70">
          {datesNote}
        </p>
      )}

      {showMore && (
        <div id="more-filters" className="grid gap-5 rounded-[28px] bg-paper p-5 shadow-[0_1px_2px_rgb(0_0_0/0.05)] sm:p-6 md:grid-cols-[auto_auto_1fr]">
          {manyCountries && counties.length > 1 && (
            <div className="grid content-start gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/60">County</span>
              <FilterSelect
                label="County"
                value={filters.county}
                onChange={(v) => set({ county: v })}
                options={[{ value: 'all', label: 'Any county' }, ...choices(counties)]}
                className="min-w-[12rem] bg-sand/50"
              />
            </div>
          )}
          {budgets && (
            <div className="grid content-start gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/60">Price per night</span>
              <FilterSelect
                label="Price per night"
                value={filters.budget}
                onChange={(v) => set({ budget: v })}
                options={budgets.map((b) => ({ value: b.id, label: b.label }))}
                className="min-w-[12rem] bg-sand/50"
              />
            </div>
          )}
          {amenities.length > 0 && (
            <fieldset className="grid gap-1.5">
              <legend className="mb-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink/60">Must have</legend>
              <div className="flex flex-wrap gap-2">
                {amenities.map((a) => (
                  <FilterChip key={a.key} selected={filters.amenities.includes(a.key)} onClick={() => toggleAmenity(a.key)}>
                    {a.name}
                  </FilterChip>
                ))}
              </div>
            </fieldset>
          )}
        </div>
      )}

      {categories.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group" aria-label="Home type">
          <FilterChip selected={filters.category === 'all'} onClick={() => set({ category: 'all' })}>
            All homes
          </FilterChip>
          {categories.map((c) => (
            <FilterChip
              key={c.slug}
              selected={filters.category === c.slug}
              onClick={() => set({ category: filters.category === c.slug ? 'all' : c.slug })}
            >
              {c.name}
            </FilterChip>
          ))}
        </div>
      )}

      <div className="flex min-h-9 items-center justify-between border-t border-ink/10 pt-4 text-sm">
        <p aria-live="polite" className="tabular text-ink/70">
          {resultCount} {resultCount === 1 ? 'home' : 'homes'}
        </p>
        {(activeFilterCount(filters) > 0 || dates.from) && (
          <Button
            variant="link"
            size="sm"
            onClick={() => {
              setFilters(DEFAULT_FILTERS);
              onDates({ from: undefined, to: undefined });
            }}
          >
            Clear all
          </Button>
        )}
      </div>
    </section>
  );
};

export default Filters;
