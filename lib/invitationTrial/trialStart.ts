import type { EventTypeConvention, PlanTierResponseDto } from '@/lib/api/types';
import { defaultFeedLayout, type FeedLayoutView, type FeedStart, readFeedLayout } from '@/lib/feedLayout';
import type { InvitationThemePublicDto } from '@/lib/invitation/themePreview';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import type { InvitationTrialDto } from '@/lib/invitationTrial/types';
import { type TrialCopyStart, trialWork } from '@/lib/invitationTrial/workingCopy';
import { wizardPreviewLayout } from '@/lib/wizardThemePreview';

// What a visitor's screens open on, all of it loaded: nothing is read again when signing in empties the query cache.
export type TrialStart = {
    eventType: EventTypeConvention;
    // What the visitor may use (standInEvent's trialModules).
    modules: string[];
    // Every plan of the event type on sale, for the extras' prices.
    plans: PlanTierResponseDto[];
    from: { stored: InvitationTrialDto } | { theme: InvitationThemePublicDto };
};

// Image id to address, the cover's too. None once it became an event.
export function trialImageUrls({ details, imageUrls, coverUrl }: Pick<InvitationTrialDto, 'details' | 'imageUrls' | 'coverUrl'>): Record<string, string> {
    const coverImageId = details?.coverImageId;
    return { ...imageUrls, ...(coverImageId && coverUrl && { [coverImageId]: coverUrl }) };
}

// The invitation as it opens, and the copy it is changed in. A new one starts as a new event's feed does on that design.
export function trialCopyStart({ from }: TrialStart, feedStart: FeedStart): { layout: FeedLayoutView; copy: TrialCopyStart } {
    if ('stored' in from) {
        const { stored } = from;
        const layout = readFeedLayout({ ...stored, updatedAt: '' }, null, feedStart);
        return {
            layout,
            copy: {
                id: stored.id,
                owned: stored.owned,
                uploadsAccepted: stored.uploadsAccepted,
                revision: stored.revision,
                content: trialWork(stored, layout.document),
                imageUrls: trialImageUrls(stored),
            },
        };
    }
    const layout = wizardPreviewLayout(from.theme, defaultFeedLayout(feedStart));
    return {
        layout,
        copy: {
            id: null,
            owned: false,
            uploadsAccepted: false,
            revision: 0,
            content: { themeSlug: from.theme.slug, document: layout.document, details: EMPTY_TRIAL_DETAILS },
            imageUrls: {},
        },
    };
}
