import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SocialIconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
}

/**
 * Clean inline WhatsApp brand mark (matching lucide-react 24x24 viewBox & sizing).
 */
export function WhatsAppIcon({ className, ...props }: SocialIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('size-4 shrink-0', className)}
      {...props}
    >
      <path d="M3 21l1.65-3.8A9 9 0 1 1 8.05 20.1L3 21Z" />
      <path d="M9.4 8.9c.2-.4.4-.4.6-.4h.5c.2 0 .4.1.5.4l.7 1.7c.1.3.1.5-.1.7l-.5.6c-.1.1-.2.3-.1.5.3.6.9 1.3 1.5 1.8.6.5 1.2.8 1.8 1 .2.1.4 0 .5-.1l.6-.7c.2-.2.4-.2.7-.1l1.6.8c.3.1.4.3.4.5 0 .6-.2 1.3-.8 1.7-.6.4-1.4.5-2.3.3-1.4-.3-2.9-1.1-4.2-2.4-1.3-1.3-2.1-2.8-2.4-4.2-.2-.9 0-1.7.6-2.2Z" />
    </svg>
  );
}

/**
 * Clean inline Viber brand mark (matching lucide-react 24x24 viewBox & sizing).
 */
export function ViberIcon({ className, ...props }: SocialIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('size-4 shrink-0', className)}
      {...props}
    >
      <path d="M12 3C6.8 3 3.5 6 3.5 10.7c0 2.5 1 4.6 2.7 6v3.5l3.2-1.8c.8.2 1.7.3 2.6.3 5.2 0 8.5-3 8.5-8S17.2 3 12 3Z" />
      <path d="M12.4 7.5a3.7 3.7 0 0 1 3.7 3.7" />
      <path d="M12.4 9.7a1.5 1.5 0 0 1 1.5 1.5" />
      <path d="M9.1 8.4c-.3.2-.6.6-.6 1.1.1 1.3.8 2.8 1.9 3.9 1.1 1.1 2.6 1.8 3.9 1.9.5 0 .9-.3 1.1-.6l.5-.8c.1-.2.1-.5-.1-.6l-1.3-.8c-.2-.1-.5-.1-.7.1l-.4.4c-.1.1-.3.1-.5 0-.6-.3-1.2-.9-1.5-1.5-.1-.2-.1-.4 0-.5l.4-.4c.2-.2.2-.5.1-.7l-.8-1.3c-.1-.2-.4-.2-.6-.1l-.9.2Z" />
    </svg>
  );
}
