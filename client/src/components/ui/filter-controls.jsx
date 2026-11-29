import { Search } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Select } from './select';

// One look for every filter bar on the site and in the dashboards: soft paper
// pills with a faint edge, all the same height, a teal ring when in use.
export const filterShell =
  'h-11 rounded-full bg-paper text-sm text-ink shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 ring-inset ring-ink/[0.08] transition-shadow hover:ring-ink/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/45';

// The search box. The site-wide input styles are overridden with !.
export const SearchField = ({ label, value, onChange, placeholder, className, id, autoFocus }) => (
  <label className={cn('relative block min-w-0', className)}>
    <span className="sr-only">{label}</span>
    <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink/50" />
    <input
      id={id}
      type="search"
      autoFocus={autoFocus}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={cn(
        filterShell,
        '!my-0 !min-h-0 w-full !rounded-full !border-0 !bg-paper !py-0 !pl-11 !pr-4 placeholder:text-ink/45 focus:!ring-2 focus:!ring-ink/45',
      )}
    />
  </label>
);

// Radix Select can't hold an empty value, so "" (meaning any) travels as this.
const ANY = '__any';

// A dropdown filter. `options` is [{ value, label }]; a value of "" is allowed.
export const FilterSelect = ({ label, value, onChange, options, className, id }) => (
  <Select
    id={id}
    aria-label={label}
    value={value === '' ? ANY : value}
    onValueChange={(v) => onChange(v === ANY ? '' : v)}
    options={options.map((o) => (o.value === '' ? { ...o, value: ANY } : o))}
    className={cn(
      filterShell,
      'w-auto min-w-[9.5rem] shrink-0 gap-3 border-0 px-4 hover:border-0 data-[state=open]:ring-2 data-[state=open]:ring-ink/45',
      className,
    )}
  />
);

// A button in a filter bar, such as "More filters". `active` rings it while
// its panel is open; `count` shows how many of its filters are set.
export const FilterButton = ({ active, count = 0, children, className, ...props }) => (
  <button
    type="button"
    className={cn(filterShell, 'inline-flex shrink-0 items-center gap-2 px-4 font-medium', active && 'ring-2 ring-ink/45', className)}
    {...props}
  >
    {children}
    {count > 0 && (
      <span className="tabular grid size-5 place-items-center rounded-full bg-ink text-[11px] text-sand">{count}</span>
    )}
  </button>
);

// A date in a filter bar, with its name inside the pill ("From 1 Nov").
export const FilterDate = ({ label, value, onChange, min, max, id }) => (
  <label htmlFor={id} className={cn(filterShell, 'inline-flex shrink-0 cursor-pointer items-center gap-2 px-4 focus-within:ring-2 focus-within:ring-ink/45')}>
    <span className="text-ink/55">{label}</span>
    <input
      id={id}
      type="date"
      value={value}
      min={min}
      max={max}
      onChange={(e) => onChange(e.target.value)}
      className="min-w-0 cursor-pointer bg-transparent text-sm text-ink focus:outline-none"
    />
  </label>
);

// An on/off choice, such as a home type or an amenity.
export const FilterChip = ({ selected, children, className, ...props }) => (
  <button
    type="button"
    aria-pressed={selected}
    className={cn(
      'inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors active:scale-[0.98]',
      selected
        ? 'bg-ink text-sand'
        : 'bg-paper/70 text-ink/75 ring-1 ring-inset ring-ink/[0.08] hover:bg-paper hover:text-ink',
      className,
    )}
    {...props}
  >
    {children}
  </button>
);
