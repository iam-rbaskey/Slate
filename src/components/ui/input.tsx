import * as React from 'react';

import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        'flex h-9 w-full rounded-[10px] border border-[var(--ws-border-strong)] bg-[var(--ws-surface-subtle)] px-3 py-1 text-base text-[var(--ws-text)] shadow-sm transition-colors duration-150 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-[var(--ws-text-muted)] focus-visible:border-[#7272AB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7272AB]/25 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export { Input };
