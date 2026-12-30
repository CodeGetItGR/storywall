import type { ButtonHTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

const BASE =
    'inline-flex min-h-10 items-center justify-center rounded-md px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50';

// Coral: the one thing the screen is for.
export function MainButton({ className, type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
    return <button type={type} className={cn(BASE, 'bg-primary text-white shadow-sm hover:bg-primary-dark', className)} {...props} />;
}

export function QuietButton({ className, type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
    return <button type={type} className={cn(BASE, 'border border-border bg-card text-ink-muted hover:text-ink', className)} {...props} />;
}
