'use client';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-center"
      toastOptions={{ classNames: { toast: '!bg-foreground !text-background !border-0 !shadow-lg !rounded-lg !font-medium', icon: '!text-background' } }}
      {...props}
    />
  );
}

export { Toaster };
