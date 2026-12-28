'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';

import { useAdminDesignVersion, useAdminDesignVersions, usePublishDesignVersion } from '@/hooks/useAdminDesign';
import { useAdminInvitationTheme, useInvitationFonts } from '@/hooks/useAdminInvitationThemes';
import { isFirstPublish } from '@/lib/adminDesigns';
import { adminErrorMessageKey } from '@/lib/adminUtils';
import { readFeedDesign } from '@/lib/designs/feedDesign';

// An uploaded design's page: its versions, the one shown in the preview, publishing one and uploading the next.
export function useDesignPage(designId: string) {
    const t = useTranslations('AdminPage.invitationThemes.designs');
    const tAdmin = useTranslations('AdminPage');
    const errorText = useCallback((error: unknown) => (error ? tAdmin(`errors.${adminErrorMessageKey(error)}`) : null), [tAdmin]);

    const designQuery = useAdminInvitationTheme(designId);
    const versionsQuery = useAdminDesignVersions(designId);
    const fontsQuery = useInvitationFonts(true);
    const design = designQuery.data;
    const versions = versionsQuery.data?.versions;

    // The newest is shown until another is picked.
    const [picked, setPicked] = useState<number | null>(null);
    const shownNumber = picked ?? versions?.[0]?.number ?? null;
    const shownQuery = useAdminDesignVersion(designId, shownNumber);
    const shown = useMemo(
        () => (design && shownQuery.data ? readFeedDesign(design.slug, shownQuery.data.pack, shownQuery.data.pictureUrls) : null),
        [design, shownQuery.data],
    );
    // A version whose drawing broke. It must not reach an event.
    const [broken, setBroken] = useState<number | null>(null);
    const handleBroken = useCallback(() => setBroken(shownNumber), [shownNumber]);
    const cannotShow = (broken !== null && broken === shownNumber) || Boolean(shownQuery.data && design && !shown);

    const publish = usePublishDesignVersion(designId);
    // Kept while the question fades out, which must not change its words on the way.
    const [question, setQuestion] = useState<{ number: number; isFirst: boolean } | null>(null);
    const [isAsking, setIsAsking] = useState(false);
    const publishing = question?.number ?? null;
    // The version goes behind the question, so nobody publishes one they haven't seen drawn.
    const { reset } = publish;
    const askPublish = useCallback(
        (number: number) => {
            setPicked(number);
            reset();
            setQuestion({ number, isFirst: design !== undefined && isFirstPublish(design) });
            setIsAsking(true);
        },
        [design, reset],
    );
    const closePublish = useCallback(() => setIsAsking(false), []);
    const isDrawn = shown !== null && !cannotShow && !fontsQuery.isLoading;
    const canPublish = isDrawn && shownNumber === publishing && !designQuery.isFetching;
    const confirmPublish = useCallback(() => {
        if (publishing === null || !design || !canPublish) return;
        publish.mutate({ number: publishing, revision: design.revision }, { onSuccess: closePublish });
    }, [canPublish, closePublish, design, publish, publishing]);

    const [isUploading, setIsUploading] = useState(false);
    const openUpload = useCallback(() => setIsUploading(true), []);
    const closeUpload = useCallback(() => setIsUploading(false), []);
    const handleUploaded = useCallback((_: string, number: number) => {
        setIsUploading(false);
        setPicked(number);
    }, []);

    return {
        design,
        versions,
        isLoading: designQuery.isLoading || versionsQuery.isLoading,
        error: errorText((!design && designQuery.error) || (!versions && versionsQuery.error)),
        shownNumber,
        pickVersion: setPicked,
        preview: {
            design: isDrawn ? shown : null,
            fonts: fontsQuery.data ?? [],
            isLoading: shownNumber !== null && (shownQuery.isLoading || fontsQuery.isLoading),
            error: cannotShow ? tAdmin('invitationThemes.previewOverlay.failed') : errorText(shownQuery.error),
            handleBroken,
        },
        publishing: {
            isOpen: isAsking,
            number: publishing,
            body: question && (question.isFirst ? t('publishFirst') : t('publishEvents', { count: versionsQuery.data?.events ?? 0 })),
            error: errorText(publish.error),
            isPending: publish.isPending,
            canConfirm: canPublish,
            ask: askPublish,
            close: closePublish,
            confirm: confirmPublish,
        },
        isUploading,
        openUpload,
        closeUpload,
        handleUploaded,
    };
}
