import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';

import { cn } from '@/lib/utils';

// The paper surface with a faint edge shared by soft buttons and every filter
// control (search boxes, dropdowns), so they all read as one family.
export const softSurface =
  'bg-paper text-ink shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 ring-inset ring-ink/[0.08] hover:ring-ink/25';

// The site's buttons, after shadcn/ui's: pills in the site's font, icons sized
// for you. Use Button for every button, and asChild or buttonVariants() for
// links that look like buttons.
//   default        teal, the usual action
//   accent         gold, the one action a page is for (book, save, browse)
//   secondary      paper with a faint edge, for quieter actions and filters
//   outline        transparent with a border
//   ghost          no surface until hovered, for toolbars and icon buttons
//   link           text with an underline on hover
//   danger         red, for deleting or cancelling
//   danger-outline red border, for the step before a danger confirm
// Sizes: sm, default, lg (the main action that ends a form), icon, icon-sm.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-[background-color,border-color,box-shadow,color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-sand disabled:pointer-events-none disabled:opacity-60 motion-reduce:active:scale-100 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Ink with sand text (--btn and --btn-fg in index.css).
        default: 'bg-[rgb(var(--btn))] text-[rgb(var(--btn-fg))] shadow-[0_6px_16px_-8px_rgb(var(--btn)/0.6)] hover:bg-[rgb(var(--btn)/0.9)]',
        accent: 'bg-gold text-ink shadow-[0_6px_16px_-8px_rgb(var(--gold)/0.9)] hover:bg-gold/85',
        secondary: softSurface,
        outline: 'border border-ink/25 bg-transparent text-ink hover:border-ink/60 hover:bg-ink/[0.03]',
        ghost: 'bg-transparent text-ink hover:bg-ink/[0.06]',
        link: 'h-auto px-0 text-ink underline-offset-4 hover:underline active:scale-100',
        danger: 'bg-red-800 text-white hover:bg-red-900',
        'danger-outline': 'border border-red-800/40 bg-transparent text-red-800 hover:border-red-800 hover:bg-red-800/[0.04]',
      },
      size: {
        sm: 'h-9 gap-1.5 px-4 has-[>svg]:px-3.5',
        default: 'h-11 px-6 has-[>svg]:px-5',
        lg: 'h-12 px-8 text-[15px] has-[>svg]:px-7',
        icon: 'size-11',
        'icon-sm': 'size-9',
      },
    },
    compoundVariants: [{ variant: 'link', className: 'h-auto px-0 has-[>svg]:px-0' }],
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

const Button = React.forwardRef(({ className, variant, size, asChild = false, type, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      ref={ref}
      type={asChild ? undefined : type ?? 'button'}
      {...props}
    />
  );
});
Button.displayName = 'Button';

export { Button, buttonVariants };
