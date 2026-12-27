import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[4px] text-sm font-semibold transition-colors duration-150 ease-out disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*="size-"])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'border border-primary bg-primary text-primary-foreground hover:border-primary-hover hover:bg-primary-hover',
        destructive:
          'border border-destructive bg-destructive text-destructive-foreground hover:bg-destructive/90',
        outline:
          'border border-border bg-card text-foreground hover:border-outline-hover hover:bg-secondary',
        secondary:
          'border border-border bg-secondary text-secondary-foreground hover:border-outline-hover hover:bg-accent',
        ghost: 'text-foreground hover:bg-secondary hover:text-foreground',
        link: 'text-foreground underline decoration-primary underline-offset-4 hover:text-primary',
      },
      size: {
        default: 'min-h-11 px-4 py-2 sm:min-h-10',
        sm: 'min-h-9 rounded-[4px] px-3 text-xs',
        lg: 'min-h-12 rounded-[4px] px-6 text-sm',
        icon: 'size-11 sm:size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button';

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export { Button, buttonVariants };
