'use client';

import { useTranslations } from 'next-intl';

import { useModuleCopy } from '@/hooks/useModuleCopy';
import type { EventTypeConvention } from '@/lib/api/types';
import type { SetupExtraId, SetupStepId } from '@/lib/invitationSetup/config';

// The setup wizard's names for its steps and extras, in the app's own words where it has them. partner: who the partner step
// asks about.
export function useInvitationSetupNames(eventType: string, partner = '') {
    const t = useTranslations('InvitationSetup');
    const tSections = useTranslations('InvitationEditor.sectionNames');
    const tFeed = useTranslations('FeedPage');
    const tAlt = useTranslations('ImageAlt');
    const tWizard = useTranslations('CreateEventPage.wizard.theme');
    const tEvent = useTranslations('CreateEventPage');
    const tCeremony = useTranslations('ManagePage.sessionManagement.ceremony');
    const tIcons = useTranslations('InvitationEditor.sectionSettings.programIcons');
    const tPartner = useTranslations('PartnerBrandingPrompt');
    const tool = useModuleCopy(eventType as EventTypeConvention);
    const extras: Record<SetupExtraId, string> = {
        rsvp: tSections('feedRsvp'),
        program: tFeed('scheduleBadge'),
        contact: tSections('contact'),
        couple: tSections('coupleProfiles'),
        parents: tSections('parentsPhoto'),
        sponsors: tSections('weddingSponsors'),
        godparents: tSections('godparents'),
        stay: tSections('accommodation'),
        gift: tAlt('gift'),
        dressCode: tSections('dressCode'),
        story: t('ourStory'),
        gallery: tSections('gallery'),
        faq: tSections('faq'),
        wishbook: tool('wishbook').name,
        playlist: tool('playlist').name,
        heOrShe: tool('he_or_she').name,
        quizPolls: tool('quiz_polls').name,
    };
    const titles: Record<string, string> = {
        WEDDING: t('steps.names'),
        BAPTISM: t('baptism.names'),
        BIRTHDAY: tEvent('fieldLabels.BIRTHDAY.title'),
        GRADUATION: tEvent('fieldLabels.GRADUATION.title'),
    };
    const steps: Record<SetupStepId, string> = {
        role: t('steps.role'),
        names: titles[eventType] ?? tEvent('fields.title'),
        place: t('steps.place'),
        photo: eventType === 'BAPTISM' ? t('baptism.photo') : t('steps.photo'),
        graduates: tSections('graduates'),
        text: t('steps.text'),
        extras: t('steps.extras'),
        partner: tPartner('title', { partner }),
    };
    const places: Record<string, string> = {
        WEDDING: tCeremony('title'),
        BAPTISM: tIcons('church'),
        GRADUATION: tEvent('fieldLabels.GRADUATION.locationName'),
    };
    const lines: Partial<Record<SetupStepId, string>> = { photo: t('photoLine'), graduates: t('graduatesLine'), extras: tWizard('line') };

    return {
        step: (id: SetupStepId) => steps[id],
        extra: (id: SetupExtraId) => extras[id],
        // The short line under a step's title, if it has one.
        line: (id: SetupStepId) => lines[id] ?? null,
        // Where the event itself is.
        place: places[eventType] ?? tEvent('fields.locationName'),
    };
}
