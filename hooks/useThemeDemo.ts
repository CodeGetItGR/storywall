'use client';

import { useMemo } from 'react';

import { usePreviewSessionLabels } from '@/hooks/usePreviewSessionLabels';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import type { EventTypeConvention } from '@/lib/api/types';
import type { InvitationThemePublicDto } from '@/lib/invitation/themePreview';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';
import { themeOnSampleEvent } from '@/lib/wizardThemePreview';

const DEMO_MODULES = [SAVE_MY_DATE_MODULE_KEY];

// A design on a sample event of its own type, for its live demo: the names and places are the samples'.
// startAt: when the sample event starts, as an ISO moment.
export function useThemeDemo(theme: InvitationThemePublicDto, startAt: string) {
    const eventType = theme.eventType as EventTypeConvention;
    const sectionCopy = useSectionCopy();
    const labels = usePreviewSessionLabels(eventType);
    return useMemo(
        () =>
            themeOnSampleEvent(theme, {
                moduleKeys: DEMO_MODULES,
                sectionCopy,
                event: { eventType, title: '', startAt: '', sampleStartAt: startAt, timezone: '', locationName: '', locationAddress: '', labels },
            }),
        [theme, eventType, sectionCopy, labels, startAt],
    );
}
