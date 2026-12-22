import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

import { cardClasses } from './card-classes';

export { cardClasses };

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn(cardClasses, 'p-5', className)} {...props} />;
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('px-5', className)} {...props} />;
}
