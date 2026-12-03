import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-semibold whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        outline: 'border border-input bg-card hover:bg-accent hover:text-accent-foreground',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/70',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        link: 'h-auto px-0 font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline',
        destructive: 'h-auto px-0 font-medium text-muted-foreground underline-offset-4 hover:text-destructive hover:underline',
      },
      size: { default: 'h-9 px-4', sm: 'h-8 px-3 text-[0.8125rem]', lg: 'h-11 px-5 text-[0.9375rem]', icon: 'size-9' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

function Button({ className, variant, size, asChild = false, ...props }: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button';
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size }), (variant === 'link' || variant === 'destructive') && 'h-auto px-0', className)} {...(asChild ? {} : { type: 'button' })} {...props} />;
}

export { Button, buttonVariants };
