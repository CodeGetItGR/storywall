import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { storyModules } from '@/.storybook/fixtures';
import { feedAddList } from '@/lib/feedAddList';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { feedModuleSection, moduleOfBlock } from '@/lib/feedModuleBlocks';
import { premiumTiles } from '@/lib/feedModuleTiles';
import { EVERY_SECTION_SINCE, everySection, starterSections } from '@/lib/feedStarterSections';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import { type InvitationDocument, invitationDocumentSchema } from '@/lib/invitation/document';
import { createSection } from '@/lib/invitation/newSection';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';
import { setupConfig } from '@/lib/invitationSetup/config';
import {
    dropExtras,
    extraFormSection,
    extraSections,
    holdsHostWork,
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
const context = (
    keys: string[] = ['save_my_date', 'rsvp', 'schedule', 'wishbook', 'playlist', 'quiz_polls'],
    eventType = 'WEDDING',
): SetupContext => ({
    eventType,
    modules: storyModules(keys as never),
    copy,
});
const NEW: SetupFacts = { finished: false, hasOwnStops: false, hasGiftAccount: false };
const newEvent = (at: SetupContext) => ({ eventType: at.eventType, modules: [...at.modules], createdAt: EVERY_SECTION_SINCE }) as never;
// What a new event starts with, and an invitation with every section it can have.
const fresh = (at = context()) => defaultFeedLayout({ sections: starterSections(newEvent(at), copy) });
const starter = (at = context()) => defaultFeedLayout({ sections: everySection(newEvent(at), copy) });
const only = (document: InvitationDocument, type: SectionType, change: (section: InvitationSection) => void = () => {}) =>
    produce(document, (draft) => {
        const section = draft.sections.find((item) => item.type === type);
        if (section) change(section as InvitationSection);
    });

describe('what the host left out', () => {
    // Owner, 2026-12-27: it isn't in the invitation at all, and can be added later with +.
    it.each(['WEDDING', 'BAPTISM', 'BIRTHDAY', 'BABY_SHOWER', 'GENDER_REVEAL', 'GRADUATION'])('can all be added later with + on a %s', (type) => {
        for (const tools of [[], ['rsvp', 'schedule', 'wishbook', 'playlist', 'wishlist', 'quiz_polls', 'he_or_she']]) {
            const at = context(['save_my_date', ...tools], type);
            const offered = setupConfig(type)!.extras.filter((id) => isExtraAvailable(fresh(at), id, at));
            const all = offered.reduce((document, id) => produce(document, showExtra(id, at)), fresh(at));
            const without = produce(
                all,
                dropExtras(offered, at, () => false),
            );
            const list: readonly string[] = [
                ...feedAddList(without, type, at.modules),
                ...premiumTiles({ document: without, modules: at.modules, offers: [], canAdd: true }).map((tile) => tile.module),
            ];
            const lost = offered.filter((id) =>
                extraSections(all, id, at).some(
                    (section) => !list.includes(moduleOfBlock(section) ?? section.type) && !(section.type === 'feedRsvp' && list.includes('rsvp')),
                ),
            );
            expect(lost).toEqual([]);
        }
    });
});

describe('which extras there are', () => {
    it('hides the ones that need a tool the event has not got', () => {
        const at = context(['save_my_date']);
        const shown = extras.filter((id) => isExtraAvailable(fresh(at), id, at));
        expect(extras.filter((id) => !shown.includes(id))).toEqual(['rsvp', 'program', 'wishbook', 'quizPolls']);
        expect(extras.every((id) => isExtraAvailable(fresh(), id, context()))).toBe(true);
    });

    it('follows the sections an admin gave the type', () => {
        const at = (type: string, offered: string[] | null) => ({ ...context(['save_my_date'], type), offered });
        const has = (id: 'dressCode' | 'faq', where: SetupContext) => isExtraAvailable(defaultFeedLayout(), id, where);
        expect(has('dressCode', at('BIRTHDAY', null))).toBe(false);
        expect(has('dressCode', at('BIRTHDAY', ['dressCode']))).toBe(true);
        expect(has('faq', at('BIRTHDAY', ['dressCode']))).toBe(false);
    });

    it('gives a couple the one contact when each having their own is switched off', () => {
        const at = { ...context(), offered: ['invitation', 'contact'] };
        const document = produce(defaultFeedLayout(), showExtra('contact', at));
        expect(document.sections.map(({ type }) => type)).toContain('contact');
        expect(document.sections.map(({ type }) => type)).not.toContain('coupleContact');
        expect(tickedExtras(document, ['contact'], at, { ...NEW, finished: true })).toEqual(['contact']);
    });

    // A birthday's invitation has no Gift section of its own.
    it('offers a birthday the gift with the gift tool only, and a gender reveal its game', () => {
        const offered = (keys: string[], type: string) => {
            const at = context(['save_my_date', ...keys], type);
            return setupConfig(type)!.extras.filter((id) => isExtraAvailable(fresh(at), id, at));
        };
        expect(offered([], 'BIRTHDAY')).not.toContain('gift');
        expect(offered(['wishlist'], 'BIRTHDAY')).toContain('gift');
        expect(offered([], 'BABY_SHOWER')).toContain('gift');
        expect(offered([], 'GENDER_REVEAL')).not.toContain('heOrShe');
        expect(offered(['he_or_she'], 'GENDER_REVEAL')).toContain('heOrShe');
    });

    // What has no tile can't be picked, so a new event would never show it.
    it.each(['WEDDING', 'BAPTISM', 'BIRTHDAY', 'BABY_SHOWER', 'GENDER_REVEAL', 'GRADUATION'])(
        'has a tile for everything a new %s starts without',
        (type) => {
            const tools = ['save_my_date', 'rsvp', 'schedule', 'wishbook', 'playlist'];
            if (type !== 'GRADUATION') tools.push('wishlist');
            if (type === 'GENDER_REVEAL') tools.push('he_or_she');
            if (type === 'WEDDING' || type === 'BAPTISM') tools.push('quiz_polls');
            const at = context(tools, type);
            const start = fresh(at).sections.map((section) => section.id);
            const missing = starter(at).sections.filter((section) => !start.includes(section.id));
            const offered = setupConfig(type)!.extras.filter((id) => isExtraAvailable(fresh(at), id, at));
            const withTile = offered.flatMap((id) => extraSections(starter(at), id, at).map((section) => section.id));
            expect(missing.length).toBeGreaterThan(0);
            expect(missing.filter((section) => !withTile.includes(section.id)).map((section) => moduleOfBlock(section) ?? section.type)).toEqual([]);
        },
    );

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
        expect(ticked(fresh())).toEqual(['rsvp']);
    });

    it("ticks a tool's section that guests already see", () => {
        const document = produce(fresh(), (draft) => void draft.sections.push(feedModuleSection('wishbook') as never));
        expect(ticked(document)).toEqual(['rsvp', 'wishbook']);
    });

    // Γάμος 005 comes with a drawing in its story and contact.
    it("doesn't tick a section that holds only the theme's drawing", () => {
        const drawn = (source: 'theme' | 'media') =>
            only(starter(), 'ourStoryProposal', (section) => {
                const image = source === 'theme' ? { source, assetId: 'olive' } : { source, mediaId: 'olive' };
                section.elements.push({ id: 'olive', kind: 'image', image, width: 380 });
            });
        expect(ticked(drawn('theme'))).not.toContain('story');
        expect(ticked(drawn('media'))).toContain('story');
    });

    it('ticks what guests already see', () => {
        const at = context(['save_my_date', 'rsvp', 'schedule']);
        const document = only(starter(at), 'faq', (section) => {
            if (section.type === 'faq') section.data.items[0].question = 'Parking?';
        });
        expect(ticked(document, {}, at)).toEqual(['rsvp', 'faq']);
        expect(ticked(document, { hasOwnStops: true }, at)).toEqual(['rsvp', 'program', 'faq']);
        expect(
            ticked(
                only(document, 'faq', (section) => void (section.visible = false)),
                {},
                at,
            ),
        ).toEqual(['rsvp']);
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

describe('showExtra and dropExtras', () => {
    const never = () => false;

    it('takes the extras left out of the invitation, and nothing else', () => {
        const left = extras.filter((id) => id !== 'rsvp');
        const document = produce(starter(), dropExtras(left, context(), never));
        expect(document.sections.map((section) => section.id)).toEqual(fresh().sections.map((section) => section.id));
        expect(document.sections.every((section) => section.visible)).toBe(true);
        expect(produce(document, dropExtras(['rsvp'], context(), never)).sections.map((section) => section.type)).not.toContain('feedRsvp');
    });

    it('only hides one it is told to keep, and leaves a locked one alone', () => {
        const document = produce(
            starter(),
            dropExtras(['faq', 'stay'], context(), (section) => section.type === 'faq'),
        );
        expect(extraFormSection(document, 'faq')?.visible).toBe(false);
        expect(extraFormSection(document, 'accommodation')).toBeNull();
        const locked = only(starter(), 'faq', (section) => void (section.locked = true));
        expect(produce(locked, dropExtras(['faq'], context(), never))).toEqual(locked);
    });

    it.each(extras)('adds %s in its place, or shows it again, in a valid invitation', (id) => {
        const without = produce(starter(), dropExtras([id], context(), never));
        const added = produce(without, showExtra(id, context()));
        const kinds = (document: InvitationDocument) => document.sections.map((section) => moduleOfBlock(section) ?? section.type);
        expect(kinds(added)).toEqual(kinds(starter()));
        expect(invitationDocumentSchema.safeParse(added).success).toBe(true);

        const hidden = produce(
            starter(),
            dropExtras([id], context(), () => true),
        );
        expect(produce(hidden, showExtra(id, context()))).toEqual(starter());
    });

    it('knows what the host wrote from what the guide or a tool fills in', () => {
        const names = ['Μαρία', 'Γιάννης'] as const;
        const written = (type: SectionType, change: (section: InvitationSection) => void) =>
            holdsHostWork(extraFormSection(only(starter(), type, change), type)!, context(), names);
        const profile = (patch: object) =>
            written('coupleProfiles', (section) => void Object.assign((section.data as { partnerA: object }).partnerA, patch));
        expect(profile({})).toBe(false);
        expect(profile({ name: 'Μαρία' })).toBe(false);
        expect(profile({ name: 'Μαρία Παππά' })).toBe(true);
        expect(profile({ name: 'Μαρία', familyNames: 'Νίκος & Άννα' })).toBe(true);
        expect(profile({ name: 'Μαρία', photo: { source: 'media', mediaId: 'm-1' } })).toBe(true);
        expect(written('faq', () => {})).toBe(false);
        expect(written('faq', (section) => void ((section.data as { items: { question: string }[] }).items[0].question = 'Parking?'))).toBe(true);
        expect(written('feedRsvp', () => {})).toBe(false);
        expect(holdsHostWork(feedModuleSection('wishbook'), context(), names)).toBe(false);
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
        expect(isToggleOnly(fresh(), 'wishbook', context())).toBe(true);
        const shown = produce(
            produce(
                document,
                dropExtras(['contact'], context(), () => true),
            ),
            showExtra('contact', context()),
        );
        expect(extraFormSection(shown, 'contact')?.visible).toBe(true);
        expect(extraFormSection(shown, 'coupleContact')).toBeNull();
    });
});

describe('setPartnerNames', () => {
    const NONE = ['', ''] as const;
    const NAMES = ['Μαρία', 'Γιάννης'] as const;

    it("names the contacts and an older wedding's parents, but not a couple without photos", () => {
        const older = produce(starter(), (draft) => void draft.sections.push(createSection('parentsPhoto', 'WEDDING', undefined, copy) as never));
        const document = produce(older, setPartnerNames(NONE, NAMES, context()));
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

    // Owner, 2026-12-27: the couple's section says who the bride and the groom are, and names their parents.
    it('names a couple with a photo and keeps who is who', () => {
        const withPhoto = only(starter(), 'coupleProfiles', (section) => {
            if (section.type === 'coupleProfiles') section.data.partnerA.photo = { mediaId: 'm-1' } as never;
        });
        const document = produce(withPhoto, setPartnerNames(NONE, NAMES, context()));
        expect(extraFormSection(document, 'coupleProfiles')?.data).toMatchObject({
            partnerA: { name: 'Μαρία', role: copy('bride'), familyLabel: copy('family') },
            partnerB: { name: 'Γιάννης', role: copy('groom'), familyLabel: copy('family') },
        });
    });

    it('names a couple without photos once it is picked, and follows a changed name from then on', () => {
        const picked = produce(fresh(), showExtra('couple', context()));
        const named = produce(picked, setPartnerNames(NONE, NAMES, context(), { couple: true }));
        expect(extraFormSection(named, 'coupleProfiles')?.data).toMatchObject({ partnerA: { name: 'Μαρία' }, partnerB: { name: 'Γιάννης' } });
        const renamed = produce(named, setPartnerNames(NAMES, ['Άννα', 'Νίκος'], context()));
        expect(extraFormSection(renamed, 'coupleProfiles')?.data).toMatchObject({ partnerA: { name: 'Άννα' }, partnerB: { name: 'Νίκος' } });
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
