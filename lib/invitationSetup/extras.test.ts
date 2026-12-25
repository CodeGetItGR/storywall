import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { storyModules } from '@/.storybook/fixtures';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { EVERY_SECTION_SINCE, starterSections } from '@/lib/feedStarterSections';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import { type InvitationDocument, invitationDocumentSchema } from '@/lib/invitation/document';
import { createSection } from '@/lib/invitation/newSection';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';
import { setupConfig } from '@/lib/invitationSetup/config';
import {
    extraFormSection,
    extraSections,
    hideExtras,
    isExtraAvailable,
    isToggleOnly,
    setPartnerNames,
    type SetupContext,
    type SetupFacts,
    showExtra,
    tickedExtras,
} from '@/lib/invitationSetup/extras';

const copy = sectionCopy('el');
const extras = setupConfig('WEDDING')!.extras;
const context = (keys: string[] = ['save_my_date', 'rsvp', 'schedule']): SetupContext => ({
    eventType: 'WEDDING',
    modules: storyModules(keys as never),
    copy,
});
const NEW: SetupFacts = { finished: false, hasOwnStops: false, hasGiftAccount: false };
// What a new wedding's edit mode opens on.
const starter = (at = context()) =>
    defaultFeedLayout({ sections: starterSections({ eventType: 'WEDDING', modules: [...at.modules], createdAt: EVERY_SECTION_SINCE }, copy) });
const only = (document: InvitationDocument, type: SectionType, change: (section: InvitationSection) => void = () => {}) =>
    produce(document, (draft) => {
        const section = draft.sections.find((item) => item.type === type);
        if (section) change(section as InvitationSection);
    });

describe('which extras there are', () => {
    it('hides RSVP and the schedule without their tools', () => {
        const at = context(['save_my_date']);
        const shown = extras.filter((id) => isExtraAvailable(starter(at), id, at));
        expect(shown).not.toContain('rsvp');
        expect(shown).not.toContain('program');
        expect(shown).toHaveLength(extras.length - 2);
        expect(extras.every((id) => isExtraAvailable(starter(), id, context()))).toBe(true);
    });

    it('offers a schedule saved in the invitation without the tool', () => {
        const at = context(['save_my_date']);
        const document = produce(starter(at), (draft) => void draft.sections.push(createSection('program', 'WEDDING', undefined, copy) as never));
        expect(isExtraAvailable(document, 'program', at)).toBe(true);
    });

    it('takes the gift from the gift tool when the event has it', () => {
        const at = context(['save_my_date', 'wishlist']);
        expect(extraSections(starter(at), 'gift', at).map((section) => section.type)).toEqual(['feedModule']);
        expect(isToggleOnly(starter(at), 'gift', at)).toBe(false);
    });
});

describe('tickedExtras', () => {
    const ticked = (document: InvitationDocument, facts: Partial<SetupFacts> = {}, at = context()) =>
        tickedExtras(document, extras, at, { ...NEW, ...facts });

    it('starts a new wedding with RSVP only', () => {
        expect(ticked(starter())).toEqual(['rsvp']);
    });

    // Γάμος 005 comes with a drawing in its story and contact.
    it("doesn't tick a section that holds only the theme's drawing", () => {
        const drawn = (source: 'theme' | 'media') =>
            only(starter(), 'ourStoryProposal', (section) => {
                const image = source === 'theme' ? { source, assetId: 'olive' } : { source, mediaId: 'olive' };
                section.elements.push({ id: 'olive', kind: 'image', image, width: 380 });
            });
        expect(ticked(drawn('theme'))).toEqual(['rsvp']);
        expect(ticked(drawn('media'))).toEqual(['rsvp', 'story']);
    });

    it('ticks what guests already see', () => {
        const document = only(starter(), 'faq', (section) => {
            if (section.type === 'faq') section.data.items[0].question = 'Parking?';
        });
        expect(ticked(document)).toEqual(['rsvp', 'faq']);
        expect(ticked(document, { hasOwnStops: true })).toEqual(['rsvp', 'program', 'faq']);
        expect(ticked(only(document, 'faq', (section) => void (section.visible = false)))).toEqual(['rsvp']);
    });

    it('ticks a dress code only once its colours or note changed', () => {
        const document = only(starter(), 'dressCode', (section) => {
            if (section.type === 'dressCode') section.data.colors = ['#ffffff'];
        });
        expect(ticked(document)).toContain('dressCode');
        // An older event's starts with sample colours.
        const sample = only(starter(), 'dressCode', (section) => void (section.data = createSection('dressCode', 'WEDDING', undefined, copy).data));
        expect(ticked(sample)).not.toContain('dressCode');
    });

    it('ticks everything shown once the wizard was finished', () => {
        expect(ticked(starter(), { finished: true })).toEqual([...extras]);
    });

    it("reads the gift tool's account", () => {
        const at = context(['save_my_date', 'wishlist']);
        expect(ticked(starter(at), {}, at)).toEqual([]);
        expect(ticked(starter(at), { hasGiftAccount: true }, at)).toEqual(['gift']);
    });
});

describe('showExtra and hideExtras', () => {
    it('hides only the extras left out', () => {
        const document = produce(
            starter(),
            hideExtras(
                extras.filter((id) => id !== 'rsvp'),
                context(),
            ),
        );
        const shown = document.sections.filter((section) => section.visible).map((section) => section.type);
        expect(shown).toEqual(expect.arrayContaining(['feedCover', 'invitation', 'date', 'countdown', 'locations', 'feedRsvp']));
        expect(tickedExtras(document, extras, context(), { ...NEW, finished: true })).toEqual(['rsvp']);
    });

    it.each(extras)('shows %s again, or adds it when it was deleted, in a valid invitation', (id) => {
        const hidden = produce(starter(), hideExtras(extras, context()));
        const shown = produce(hidden, showExtra(id, context()));
        expect(shown.sections).toHaveLength(hidden.sections.length);
        expect(extraSections(shown, id, context())[0].visible).toBe(true);

        const gone = produce(starter(), (draft) => {
            const ids = extraSections(draft as InvitationDocument, id, context()).map((section) => section.id);
            draft.sections = draft.sections.filter((section) => !ids.includes(section.id));
        });
        const added = produce(gone, showExtra(id, context()));
        expect(added.sections).toHaveLength(gone.sections.length + 1);
        expect(invitationDocumentSchema.safeParse(added).success).toBe(true);
    });

    it("starts the dress code without the sample colours, keeping the host's own", () => {
        const fresh = produce(starter(), showExtra('dressCode', context()));
        expect(extraFormSection(fresh, 'dressCode')?.data.colors).toEqual([]);
        const own = only(starter(), 'dressCode', (section) => {
            if (section.type === 'dressCode') section.data.colors = ['#ffffff'];
        });
        expect(extraFormSection(produce(own, showExtra('dressCode', context())), 'dressCode')?.data.colors).toEqual(['#ffffff']);
    });

    it('only toggles an older kind of the section', () => {
        const document = produce(starter(), (draft) => {
            draft.sections = draft.sections.filter((section) => section.type !== 'coupleContact');
            draft.sections.push(createSection('contact', 'WEDDING', undefined, copy) as never);
        });
        expect(isToggleOnly(document, 'contact', context())).toBe(true);
        expect(isToggleOnly(starter(), 'contact', context())).toBe(false);
        expect(isToggleOnly(starter(), 'program', context())).toBe(true);
        const shown = produce(produce(document, hideExtras(['contact'], context())), showExtra('contact', context()));
        expect(extraFormSection(shown, 'contact')?.visible).toBe(true);
        expect(extraFormSection(shown, 'coupleContact')).toBeNull();
    });
});

describe('setPartnerNames', () => {
    const NONE = ['', ''] as const;
    const NAMES = ['Μαρία', 'Γιάννης'] as const;

    it('names the contacts and the parents of a new wedding, but not a couple without photos', () => {
        const document = produce(starter(), setPartnerNames(NONE, NAMES, context()));
        expect(extraFormSection(document, 'coupleContact')?.data).toMatchObject({ partnerA: { name: 'Μαρία' }, partnerB: { name: 'Γιάννης' } });
        expect(extraFormSection(document, 'parentsPhoto')?.data).toMatchObject({ parentA: { label: 'Μαρία' }, parentB: { label: 'Γιάννης' } });
        expect(extraFormSection(document, 'coupleProfiles')?.data.partnerA.name).toBe('');
    });

    it('follows a changed name and leaves what the host typed', () => {
        const named = produce(starter(), setPartnerNames(NONE, NAMES, context()));
        const own = only(named, 'coupleContact', (section) => {
            if (section.type === 'coupleContact') section.data.partnerB.name = 'Η κουμπάρα';
        });
        const renamed = produce(own, setPartnerNames(NAMES, ['Άννα', 'Νίκος'], context()));
        expect(extraFormSection(renamed, 'coupleContact')?.data).toMatchObject({ partnerA: { name: 'Άννα' }, partnerB: { name: 'Η κουμπάρα' } });
    });

    it('names a couple with a photo and drops the starting roles', () => {
        const withPhoto = only(starter(), 'coupleProfiles', (section) => {
            if (section.type === 'coupleProfiles') section.data.partnerA.photo = { mediaId: 'm-1' } as never;
        });
        const document = produce(withPhoto, setPartnerNames(NONE, NAMES, context()));
        expect(extraFormSection(document, 'coupleProfiles')?.data).toMatchObject({
            partnerA: { name: 'Μαρία', role: '', familyLabel: '' },
            partnerB: { name: 'Γιάννης', role: '', familyLabel: '' },
        });
    });

    it('keeps the starting words when a name is empty', () => {
        const document = produce(starter(), setPartnerNames(NONE, ['Μαρία', ''], context()));
        expect(extraFormSection(document, 'coupleContact')?.data.partnerB.name).toBe(copy('coupleContactGroom'));
    });
});

describe('an event that is not a wedding', () => {
    const at: SetupContext = { ...context(), eventType: 'BAPTISM' };
    const empty = defaultFeedLayout({ sections: [] });
    const added = (id: 'contact' | 'godparents' | 'parents') => produce(empty, showExtra(id, at)).sections.map((section) => section.type);

    it('has one contact, and a baptism its parents and godparents', () => {
        expect(added('contact')).toContain('contact');
        expect(added('contact')).not.toContain('coupleContact');
        expect(added('godparents')).toContain('godparents');
        expect(added('parents')).toContain('parentsPhoto');
    });

    it('puts no name on the parents', () => {
        const document = produce(empty, showExtra('parents', at));
        expect(produce(document, setPartnerNames(['', ''], ['Άννα', ''], at))).toBe(document);
    });
});
