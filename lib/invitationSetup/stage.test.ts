import { describe, expect, it } from 'vitest';

import { storyModules } from '@/.storybook/fixtures';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import { INVITATION_SCHEMA_VERSION, type InvitationDocument } from '@/lib/invitation/document';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { SetupExtraId, SetupStepId } from '@/lib/invitationSetup/config';
import type { SetupEventValues } from '@/lib/invitationSetup/eventValues';
import type { SectionOf } from '@/lib/invitationSetup/sectionEdits';
import { fitStage, namedPlaces, stageContent, stageDocument, stageEdges } from '@/lib/invitationSetup/stage';

const context = { eventType: 'WEDDING', modules: storyModules(['save_my_date', 'rsvp']), copy: sectionCopy('en') };
const faq = { ...SAMPLE_SECTIONS.faq, id: 'faq', visible: true } as InvitationSection;
const text = { ...SAMPLE_SECTIONS.invitation, id: 'text', visible: false } as InvitationSection;

const layout = (sections: InvitationSection[]): InvitationDocument => ({
    schemaVersion: INVITATION_SCHEMA_VERSION,
    themeId: 'wall',
    overrides: {},
    sections,
});

const show = (over: {
    step?: SetupStepId;
    current?: SetupExtraId | null;
    ticked?: SetupExtraId[];
    whole?: boolean;
    sections?: InvitationSection[];
}) => {
    const step = over.step ?? 'extras';
    const document = stageDocument(layout(over.sections ?? [faq, text]), step, ['Maria', 'Giannis'], context);
    return stageContent({
        sections: document.sections,
        document,
        step,
        current: over.current ?? null,
        ticked: over.ticked ?? [],
        whole: over.whole ?? false,
        context,
    });
};

describe('stageContent', () => {
    it('shows the cover for the names and the photo', () => {
        expect(show({ step: 'names' }).kind).toBe('cover');
        expect(show({ step: 'photo' }).kind).toBe('cover');
    });

    it('shows the date and the places, from new sections when the invitation has none', () => {
        const content = show({ step: 'place' });
        expect(content.kind === 'sections' && content.sections.map((section) => section.type)).toEqual(['date', 'locations']);
    });

    it('shows the invitation text even while it is hidden', () => {
        const content = show({ step: 'text' });
        expect(content.kind === 'sections' && content.sections[0].id).toBe('text');
    });

    it('shows the extra the host is on, and the cover before one or after it is taken off', () => {
        const content = show({ current: 'faq', ticked: ['faq'] });
        expect(content.kind === 'sections' && content.sections[0].id).toBe('faq');
        expect(show({}).kind).toBe('cover');
        expect(show({ current: 'faq' }).kind).toBe('cover');
    });

    it('names the couple in their picture before they have a photo', () => {
        const couple = { ...SAMPLE_SECTIONS.coupleProfiles, id: 'couple', visible: true } as SectionOf<'coupleProfiles'>;
        couple.data = { ...couple.data, partnerA: { ...couple.data.partnerA, name: '', photo: undefined } };
        const content = show({ sections: [couple], current: 'couple', ticked: ['couple'] });
        expect(content.kind === 'sections' && (content.sections[0] as SectionOf<'coupleProfiles'>).data.partnerA.name).toBe('Maria');
    });

    it('shows everything in the preview, whatever the step', () => {
        expect(show({ step: 'text', whole: true }).kind).toBe('whole');
    });
});

describe('namedPlaces', () => {
    const values: SetupEventValues = {
        names: ['', ''],
        date: '',
        time: '',
        ceremony: { name: ' ', address: '' },
        reception: { time: '21:00', name: '', address: 'Main street' },
    };

    it('names an empty place after what happens there, and leaves one with an address', () => {
        const named = namedPlaces(values, 'Ceremony', 'Reception');
        expect(named.ceremony.name).toBe('Ceremony');
        expect(named.reception).toEqual(values.reception);
        expect(namedPlaces({ ...values, reception: null }, 'Ceremony', 'Reception').reception).toBeNull();
    });
});

describe('fitStage', () => {
    it('keeps a piece that fits at its size, in the middle', () => {
        expect(fitStage(200, 300)).toEqual({ scale: 1, top: 50, scroll: 0 });
    });

    it('makes a tall one smaller', () => {
        expect(fitStage(600, 450)).toEqual({ scale: 0.75, top: 0, scroll: 0 });
    });

    it('stops at the smallest size and scrolls from the top', () => {
        expect(fitStage(3000, 300)).toEqual({ scale: 0.75, top: 0, scroll: 0 });
    });

    it('starts from the part the host is on when it does not fit, and never past the end', () => {
        expect(fitStage(1000, 300, 200).scroll).toBe(150);
        expect(fitStage(1000, 300, 'end').scroll).toBe(450);
        expect(fitStage(1000, 300, 900).scroll).toBe(450);
    });

    it('does nothing before anything is measured', () => {
        expect(fitStage(0, 0)).toEqual({ scale: 1, top: 0, scroll: 0 });
    });
});

describe('stageEdges', () => {
    it('fills the picture around a piece that fits', () => {
        const sizes = { content: 375, width: 400, room: 364, roomWidth: 400 };
        expect(stageEdges(sizes, fitStage(375, 300))).toEqual({ height: 364, above: 40, below: 40, side: 50 });
    });

    it('leaves the margins around one that scrolls', () => {
        const sizes = { content: 1000, width: 390, room: 364, roomWidth: 390 };
        expect(stageEdges(sizes, { scale: 1, top: 0 })).toEqual({ height: 1064, above: 32, below: 32, side: 0 });
    });
});
