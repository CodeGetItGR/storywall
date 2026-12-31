'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import type { PhotoProblem } from '@/lib/invitation/photoUpload';
import { isTrialRefusalKey } from '@/lib/invitationTrial/refusals';

// Why a photo isn't on the page, in words.
export function usePhotoProblemText(): (problem: PhotoProblem) => string {
    const t = useTranslations('InvitationEditor.photos.errors');
    const tErrors = useTranslations('ApiErrors');
    return useCallback((problem) => (isTrialRefusalKey(problem) ? tErrors(problem) : t(problem)), [t, tErrors]);
}
