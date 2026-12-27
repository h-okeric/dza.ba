import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export type SelectProps = React.ComponentProps<'select'>;

function Select({ className, children, ...props }: SelectProps) {
  return (
    <div className="relative w-full">
      <select
        data-slot="select"
        className={cn(
          'flex min-h-11 w-full appearance-none rounded-[4px] border border-input bg-card py-2 pr-10 pl-3 text-base text-foreground transition-colors duration-150 ease-out sm:min-h-10 sm:text-sm',
          'hover:border-outline-hover',
          'focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30',
          'aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive',
          'disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </div>
  );
}

export { Select };
