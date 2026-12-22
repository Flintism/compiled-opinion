import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const variants = cva('inline-flex w-fit shrink-0 items-center gap-1 rounded-full border border-transparent px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', {
  variants: {
    variant: {
      default: 'bg-primary text-primary-foreground',
      secondary: 'bg-secondary text-secondary-foreground',
      outline: 'border-border text-foreground',
      good: 'bg-good-soft text-good',
      bad: 'bg-bad-soft text-bad',
      warn: 'bg-warn-soft text-warn',
      neutral: 'bg-muted text-muted-foreground',
    },
  },
  defaultVariants: { variant: 'default' },
});

export const badgeVariants = ({ className, ...o }: VariantProps<typeof variants> & { className?: string } = {}) => cn(variants(o), className);
