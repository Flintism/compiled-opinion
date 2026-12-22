import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/** Reference only, not imported: callers inline its output to keep the class-merge engine out of client JS, so paste any edit into those strings. */
const variants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] border border-transparent text-sm font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/85',
        outline: 'border-input bg-card text-foreground hover:bg-muted',
        ghost: 'text-foreground hover:bg-muted',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: { default: 'min-h-11 px-4', sm: 'min-h-9 px-3', icon: 'size-10' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export const buttonVariants = ({ className, ...o }: VariantProps<typeof variants> & { className?: string } = {}) => cn(variants(o), className);
