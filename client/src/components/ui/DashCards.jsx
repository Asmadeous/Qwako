import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

import { cn } from '@/lib/utils';

// Building blocks for the dashboard overview: cards with a small grey kicker
// over the title, small pill links and toggles, and simple SVG charts.

export const Card = ({ title, kicker, action, className, children, ...props }) => (
  <section className={cn('flex flex-col rounded-[28px] bg-paper p-5 sm:p-6', className)} {...props}>
    {(title || action) && (
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col-reverse">
          {title && <h2 className="text-lg font-normal leading-tight">{title}</h2>}
          {kicker && <p className="mb-1 text-xs text-ink/50">{kicker}</p>}
        </div>
        {action}
      </header>
    )}
    {children}
  </section>
);

export const PillLink = ({ to, children, className }) => (
  <Link
    to={to}
    className={cn(
      'inline-flex min-h-8 items-center gap-1 rounded-full bg-ink/[0.05] px-3 text-xs font-medium text-ink/70 transition-colors hover:bg-ink/10 hover:text-ink',
      className,
    )}
  >
    {children}
    <ArrowUpRight aria-hidden className="size-3.5" />
  </Link>
);

// Segmented control, like Day / Week / Month.
export const Toggle = ({ options, value, onChange, label }) => (
  <div role="radiogroup" aria-label={label} className="inline-flex rounded-full bg-ink/[0.05] p-1">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        role="radio"
        aria-checked={option.value === value}
        onClick={() => onChange(option.value)}
        className={cn(
          'min-h-8 rounded-full px-3 text-xs font-medium transition-colors',
          option.value === value ? 'bg-paper text-ink shadow-sm' : 'text-ink/55 hover:text-ink',
        )}
      >
        {option.label}
      </button>
    ))}
  </div>
);

// A half-circle gauge for a percentage, with the figure in the middle.
export const Gauge = ({ value, label }) => {
  const v = Math.min(100, Math.max(0, value));
  const r = 80;
  const arc = Math.PI * r;
  return (
    <div className="relative mx-auto w-full max-w-[200px]">
      <svg viewBox="0 0 200 110" className="h-auto w-full" aria-hidden>
        <path d="M20,100 A80,80 0 0 1 180,100" fill="none" stroke="rgb(var(--ink) / 0.08)" strokeWidth="6" strokeLinecap="round" />
        <path
          d="M20,100 A80,80 0 0 1 180,100"
          fill="none"
          stroke="rgb(var(--gold))"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${(v / 100) * arc} ${arc}`}
        />
      </svg>
      <p className="absolute inset-x-0 bottom-1 text-center">
        <span className="tabular block text-4xl font-light tracking-tight">{v}%</span>
        {label && <span className="block text-xs text-ink/50">{label}</span>}
      </p>
    </div>
  );
};

// Thin bars, one per label: `up` above the line, `down` mirrored below it (for
// example money in and refunds out). `highlight` is drawn in the accent colour.
// Hover or focus a column for its figures.
export const MirrorBars = ({ labels, titles = labels, up, down, upLabel, downLabel, highlight, format, ariaLabel }) => {
  const [hover, setHover] = useState(null);
  const width = 640;
  const pad = { top: 16, right: 76, bottom: 26, left: 8 };
  const innerW = width - pad.left - pad.right;
  const topUp = Math.max(0, ...up);
  const topDown = Math.max(0, ...down);
  // One scale for both sides, so a refund bar is as long as the same amount received.
  const scale = 150 / Math.max(1, topUp, topDown);
  const upH = topUp ? topUp * scale : 150;
  const base = pad.top + upH;
  const height = base + (topDown ? topDown * scale + 4 : 0) + pad.bottom;
  const step = innerW / labels.length;
  const x = (i) => pad.left + step * (i + 0.5);
  const lit = hover ?? highlight;
  const ticks = topUp ? [topUp, topUp / 2] : [];

  // On a phone the chart keeps a readable size and scrolls sideways.
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <div className="relative min-w-[520px]">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={base - t * scale}
                y2={base - t * scale}
                stroke="rgb(var(--ink) / 0.06)"
                strokeDasharray="2 4"
              />
              <text x={width - pad.right + 8} y={base - t * scale + 4} fontSize="11" fill="rgb(var(--ink) / 0.4)">
                {format(t)}
              </text>
            </g>
          ))}
          <line x1={pad.left} x2={width - pad.right} y1={base} y2={base} stroke="rgb(var(--ink) / 0.12)" />
          <text x={width - pad.right + 8} y={base + 4} fontSize="11" fill="rgb(var(--ink) / 0.4)">
            0
          </text>
          {labels.map((label, i) => {
            const h = up[i] * scale;
            const d = down[i] * scale;
            const on = lit === i;
            return (
              <g key={label}>
                <rect
                  x={x(i) - 3}
                  y={base - Math.max(2, h)}
                  width="6"
                  height={Math.max(2, h)}
                  rx="3"
                  fill={on ? 'rgb(var(--gold))' : 'rgb(var(--ink) / 0.22)'}
                />
                {d > 0 && (
                  <rect
                    x={x(i) - 3}
                    y={base + 4}
                    width="6"
                    height={Math.max(2, d)}
                    rx="3"
                    fill={on ? 'rgb(var(--ink) / 0.55)' : 'rgb(var(--ink) / 0.12)'}
                  />
                )}
                <text x={x(i)} y={height - 6} textAnchor="middle" fontSize="11" fill={on ? 'rgb(var(--ink))' : 'rgb(var(--ink) / 0.45)'}>
                  {label}
                </text>
              </g>
            );
          })}
          {labels.map((label, i) => (
            <rect
              key={`hit-${label}`}
              x={x(i) - step / 2}
              y={0}
              width={step}
              height={height}
              fill="transparent"
              tabIndex={0}
              aria-label={`${titles[i]}: ${upLabel} ${format(up[i])}, ${downLabel} ${format(down[i])}`}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              className="outline-none"
            />
          ))}
        </svg>
        {lit != null && (
          <div
            className={cn(
              'pointer-events-none absolute top-0 rounded-2xl bg-paper/90 px-3 py-2 text-xs shadow-[0_6px_20px_rgb(0_0_0/0.08)] backdrop-blur',
              lit > labels.length / 2 ? '-translate-x-full' : '',
            )}
            style={{
              left: `${(x(lit) / width) * 100}%`,
              marginLeft: lit > labels.length / 2 ? -10 : 10,
            }}
          >
            <p className="mb-1 font-medium">{titles[lit]}</p>
            <p className="tabular text-ink/70">
              {format(up[lit])} <span className="text-ink/45">{upLabel.toLowerCase()}</span>
            </p>
            <p className="tabular text-ink/70">
              {format(down[lit])} <span className="text-ink/45">{downLabel.toLowerCase()}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
