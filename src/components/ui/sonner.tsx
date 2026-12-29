'use client';

import { Toaster as Sonner } from 'sonner';

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ theme = 'system', ...props }: ToasterProps) => {
  return (
    <Sonner
      theme={theme}
      position="top-right"
      offset={20}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            'group toast glass-popover !rounded-[14px] !border !border-[#7272AB]/35 !border-l-[4px] !border-l-[#7272AB] !text-[var(--ws-text)] !text-[14.5px] !font-medium !shadow-lg',
          title: '!text-[var(--ws-text)] !font-semibold',
          description: '!text-[var(--ws-text-secondary)]',
          icon: '!text-[#7272AB]',
          actionButton: '!bg-[#7272AB] !text-[#FCFCFC] !rounded-[8px]',
          cancelButton: '!bg-[var(--control-bg)] !text-[var(--ws-text)] !rounded-[8px]',
          closeButton: '!bg-[var(--ws-surface)] !border-[var(--ws-border)] !text-[var(--ws-text-secondary)]',
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
