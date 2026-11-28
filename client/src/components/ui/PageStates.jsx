import { Link } from 'react-router-dom';
import { AlertCircle, RotateCcw } from 'lucide-react';

import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const Skeleton = ({ className }) => (
  <div className={cn('animate-pulse rounded-lg bg-ink/[0.07] motion-reduce:animate-none', className)} />
);

export const ListSkeleton = ({ rows = 4 }) => (
  <div aria-busy="true" className="mx-4 grid gap-2">
    <span className="sr-only">Loading</span>
    {Array.from({ length: rows }, (_, i) => (
      <Skeleton key={i} className="h-16 w-full" />
    ))}
  </div>
);

// Something went wrong: the one look for every error box. A paper card with a
// red alert icon, and a "Try again" pill when the page can retry.
export const ErrorNote = ({ children, onRetry, className }) => (
  <div role="alert" className={cn('mx-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[28px] bg-paper p-3 pr-4 sm:p-4', className)}>
    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-red-100 text-red-700">
      <AlertCircle aria-hidden strokeWidth={1.75} className="size-5" />
    </span>
    <div className="min-w-0 grow basis-48 text-[15px] text-ink">{children}</div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-ink/15 bg-sand/60 px-4 text-sm font-medium text-ink transition-colors hover:bg-sand"
      >
        <RotateCcw aria-hidden className="size-4" />
        Try again
      </button>
    )}
  </div>
);

// An empty list: what goes here, and one way to fill it.
export const EmptyState = ({ title, children, action, to }) => (
  <div className="mx-4 rounded-[28px] bg-paper p-8 md:p-10">
    <h2 className="text-balance text-2xl font-light tracking-tight">{title}</h2>
    {children && <p className="mt-2 max-w-md text-pretty text-sm text-ink/55">{children}</p>}
    {action && to && (
      <Link to={to} className={cn(buttonVariants(), 'mt-6 !bg-gold !text-ink hover:!bg-gold/85')}>
        {action}
      </Link>
    )}
  </div>
);

// Tabs that are links (?view=), so the browser back button and shared links work.
export const ViewTabs = ({ tabs, current, onChange, label }) => (
  <div role="tablist" aria-label={label} className="mx-4 mb-6 flex w-fit max-w-[calc(100%-2rem)] gap-1 overflow-x-auto rounded-full bg-ink/[0.05] p-1 [scrollbar-width:none]">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        type="button"
        role="tab"
        aria-selected={current === tab.id}
        onClick={() => onChange(tab.id)}
        className={cn(
          'flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors',
          current === tab.id ? 'bg-paper text-ink shadow-[0_1px_2px_rgb(0_0_0/0.06)]' : 'text-ink/60 hover:text-ink',
        )}
      >
        {tab.label}
        {tab.count > 0 && (
          <span className={cn('tabular rounded-full px-1.5 text-xs', current === tab.id ? 'bg-gold text-ink' : 'bg-ink/10')}>
            {tab.count}
          </span>
        )}
      </button>
    ))}
  </div>
);
