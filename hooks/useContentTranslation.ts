'use client';

import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { useCallback, useState } from 'react';

import { appConfigKeys, useAppConfig } from '@/hooks/useAppConfig';
import { useIsDemoRoute } from '@/hooks/useIsDemoRoute';
import type { Locale } from '@/i18n/config';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { AppConfigResponseDto, ContentTranslationDto } from '@/lib/api/types';
import { isTranslationUnavailableError, shouldOfferTranslation, textFingerprint } from '@/lib/translation';

export type TranslationKind = 'post' | 'comment';

export const translationKeys = {
    all: ['content-translation'] as const,
    // The fingerprint ties a cached translation to the text it translated, so an edit asks again.
    item: (kind: TranslationKind, id: string, lang: string, fingerprint: string) =>
        ['content-translation', kind, id, lang, fingerprint] as const,
};

// The backend said translation is no longer available: hide every other Translate button now instead of waiting
// for the next config fetch.
export function markTranslationUnavailable(queryClient: QueryClient): void {
    queryClient.setQueryData<AppConfigResponseDto>(appConfigKeys.all, (config) =>
        config?.contentTranslation ? { ...config, contentTranslation: { ...config.contentTranslation, available: false } } : config,
    );
}

function fetchTranslation(kind: TranslationKind, id: string, lang: string): Promise<ContentTranslationDto> {
    const path = kind === 'post' ? endpoints.posts.translation(id, lang) : endpoints.comments.translation(id, lang);
    return api.get<ContentTranslationDto>(path);
}

export interface ContentTranslationState {
    canTranslate: boolean;
    isShowingTranslation: boolean;
    translatedText: string | null;
    // What to render: the translation while it is shown, otherwise the original text.
    displayText: string;
    isPending: boolean;
    // A failure worth trying again (429, network, busy server).
    error: boolean;
    // Translation is off or out of budget: show the message instead of the button.
    isUnavailable: boolean;
    toggle: () => void;
}

export function useContentTranslation({ kind, id, text }: { kind: TranslationKind; id: string; text: string | null }): ContentTranslationState {
    const locale = useLocale() as Locale;
    const isDemoRoute = useIsDemoRoute();
    const queryClient = useQueryClient();
    const { data: appConfig } = useAppConfig();
    const [requested, setRequested] = useState(false);
    const [showing, setShowing] = useState(false);

    const config = appConfig?.contentTranslation;
    const offered = !isDemoRoute && Boolean(text) && (config?.languages.includes(locale) ?? false) && shouldOfferTranslation(text ?? '', locale);

    const query = useQuery({
        queryKey: translationKeys.item(kind, id, locale, textFingerprint(text ?? '')),
        queryFn: async () => {
            try {
                const translation = await fetchTranslation(kind, id, locale);
                if (!translation.available) markTranslationUnavailable(queryClient);
                return translation;
            } catch (error) {
                if (isTranslationUnavailableError(error)) markTranslationUnavailable(queryClient);
                throw error;
            }
        },
        // Only while the translation is shown, so an edit never fetches for someone reading the original.
        enabled: requested && showing && offered,
        staleTime: Infinity,
        retry: false,
    });

    const isUnavailable = isTranslationUnavailableError(query.error);
    const { refetch, isError } = query;

    const toggle = useCallback(() => {
        setRequested(true);
        if (requested && isError) {
            setShowing(true);
            void refetch();
            return;
        }
        setShowing((value) => !requested || !value);
    }, [isError, refetch, requested]);

    const isShowingTranslation = showing && query.data !== undefined;
    const translatedText = query.data?.text ?? null;

    return {
        // Once tapped, this item keeps its toggle so the original is always one tap away.
        canTranslate: offered && (config?.available === true || requested),
        isShowingTranslation,
        translatedText,
        displayText: isShowingTranslation && translatedText !== null ? translatedText : (text ?? ''),
        isPending: query.isFetching,
        // Another copy of the same post shares the cached failure; only the copy that was tapped shows it.
        error: requested && query.isError && !isUnavailable,
        isUnavailable,
        toggle,
    };
}
