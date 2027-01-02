import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { AppLink } from '@/components/ui/AppLink';

type VisitorStatusScreenProps = { icon: LucideIcon; title: string; text?: ReactNode; action: { href: string; label: string } };

// In place of an invitation or a design that can't be opened.
export function VisitorStatusScreen({ icon: Icon, title, text, action }: VisitorStatusScreenProps) {
    return (
        <div className="flex min-h-full flex-col items-center justify-center bg-background px-6 py-16 text-center">
            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-brand">
                <Icon className="h-7 w-7 text-white" aria-hidden="true" />
            </div>
            <h1 className="mb-3 text-2xl font-bold text-balance text-ink lg:text-3xl">{title}</h1>
            {text}
            <AppLink
                href={action.href}
                className="mt-5 inline-flex items-center rounded-full px-6 py-3 text-sm font-semibold text-white transition-opacity bg-gradient-brand hover:opacity-90"
            >
                {action.label}
            </AppLink>
        </div>
    );
}
