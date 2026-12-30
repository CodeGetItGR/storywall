'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useTransition } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { type Locale, localeCookieMaxAge, localeCookieName } from '@/i18n/config';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { MeUpdateRequestDto } from '@/lib/api/types';

// Moves a public page to its twin in another language, and remembers the choice.
export function usePublicLanguageSwitch() {
    const router = useRouter();
    const { isAuthenticated } = useAuth();
    const [isPending, startTransition] = useTransition();

    const switchTo = useCallback(
        (next: Locale, path: string) => {
            // Public pages (the landing, partner and occasion pages) have one URL per language and share
            // the same root layout, so a plain router.push leaves the layout (and its
            // NextIntlClientProvider messages) mounted with the old locale. router.refresh()
            // forces the server components, including the layout, to re-render with the new locale.
            document.cookie = `${localeCookieName}=${encodeURIComponent(next)}; path=/; max-age=${localeCookieMaxAge}; samesite=lax`;

            startTransition(() => {
                router.push(path);
                router.refresh();
            });

            if (isAuthenticated) {
                void api.patch<unknown>(endpoints.me.profile, { locale: next } satisfies MeUpdateRequestDto).catch(() => {});
            }
        },
        [isAuthenticated, router, startTransition],
    );

    return { isPending, switchTo };
}
