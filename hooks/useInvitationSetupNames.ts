'use client';

import { useTranslations } from 'next-intl';

import type { SetupExtraId, SetupStepId } from '@/lib/invitationSetup/config';

// The setup wizard's names for its steps and extras, in the app's own words where it has them.
export function useInvitationSetupNames() {
    const t = useTranslations('InvitationSetup');
    const tSections = useTranslations('InvitationEditor.sectionNames');
    const tFeed = useTranslations('FeedPage');
    const tAlt = useTranslations('ImageAlt');
    const tWizard = useTranslations('CreateEventPage.wizard.theme');
    const extras: Record<SetupExtraId, string> = {
        rsvp: tSections('feedRsvp'),
        program: tFeed('scheduleBadge'),
        contact: tSections('contact'),
        couple: tSections('coupleProfiles'),
        parents: tSections('parentsPhoto'),
        sponsors: tSections('weddingSponsors'),
        stay: tSections('accommodation'),
        gift: tAlt('gift'),
        dressCode: tSections('dressCode'),
        story: t('ourStory'),
        gallery: tSections('gallery'),
        faq: tSections('faq'),
    };
    const lines: Partial<Record<SetupStepId, string>> = { photo: t('photoLine'), extras: tWizard('line') };

    return {
        step: (id: SetupStepId) => t(`steps.${id}`),
        extra: (id: SetupExtraId) => extras[id],
        // The short line under a step's title, if it has one.
        line: (id: SetupStepId) => lines[id] ?? null,
    };
}
