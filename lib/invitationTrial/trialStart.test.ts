import { describe, expect, it } from 'vitest';

import { storyTheme } from '@/components/admin/saveMyDate/themes/invitationThemeStoryData';
import { defaultFeedLayout } from '@/lib/feedLayout';
import type { InvitationThemePublicDto } from '@/lib/invitation/themePreview';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { trialCopyStart } from '@/lib/invitationTrial/trialStart';
import type { InvitationTrialDto } from '@/lib/invitationTrial/types';

const { design, document } = storyTheme();
const theme: InvitationThemePublicDto = { slug: 'olive', name: 'Olive', eventType: 'WEDDING', design, document, assetUrls: { 'a-1': '/a-1.webp' } };
const start = { eventType: 'WEDDING' as const, modules: ['save_my_date'], plans: [] };

describe('trialCopyStart', () => {
    it("starts a new one on the design's own invitation, not stored", () => {
        const { layout, copy } = trialCopyStart({ ...start, modules: [], from: { theme } }, {});
        expect(copy).toMatchObject({ id: null, revision: 0, owned: false, content: { themeSlug: 'olive', details: EMPTY_TRIAL_DETAILS } });
        expect(copy.content.document).toBe(layout.document);
        expect(layout.document).not.toEqual(defaultFeedLayout({}));
        expect(layout.media('a-1')).toBe('/a-1.webp');
    });

    it('opens a stored one as it was left, with its cover photo', () => {
        const stored: InvitationTrialDto = {
            id: 't-1',
            token: null,
            eventId: null,
            eventType: 'WEDDING',
            revision: 4,
            expiresAt: '2099-01-01T00:00:00Z',
            owned: false,
            uploadsAccepted: true,
            themeSlug: 'olive',
            document: trialCopyStart({ ...start, modules: [], from: { theme } }, {}).layout.document,
            design,
            imageUrls: { 'm-1': '/m-1.jpg' },
            coverUrl: '/cover.jpg',
            details: { ...EMPTY_TRIAL_DETAILS, title: 'A', coverImageId: 'c-1' },
        };
        const { layout, copy } = trialCopyStart({ ...start, modules: [], from: { stored } }, {});
        expect(copy).toMatchObject({
            id: 't-1',
            revision: 4,
            uploadsAccepted: true,
            content: { themeSlug: 'olive', details: { title: 'A' } },
            imageUrls: { 'm-1': '/m-1.jpg', 'c-1': '/cover.jpg' },
        });
        expect(layout.themeSlug).toBe('olive');
    });
});
