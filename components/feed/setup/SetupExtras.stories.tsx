import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { storyAppConfig, storyHostMember, storyModules } from '@/.storybook/fixtures';
import { goToSetupStep, mockSetup, pressSetup, SavedInvitation, setupEvent, SLOW } from '@/.storybook/invitationSetup';
import { LIGHT_THEME } from '@/.storybook/readyInvitation';
import { InvitationSetup } from '@/components/feed/setup/InvitationSetup';
import { COMBINATION_PLANS } from '@/lib/__fixtures__/eventPlans';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

const EVENT = setupEvent();
const WITH_GIFTS = setupEvent({ modules: storyModules(['save_my_date', 'rsvp', 'posts', 'wishlist']) });
const WITH_SCHEDULE = setupEvent({ modules: storyModules(['save_my_date', 'rsvp', 'posts', 'schedule']) });
const WITH_TOOLS = setupEvent({ modules: storyModules(['save_my_date', 'rsvp', 'posts', 'schedule', 'wishbook', 'playlist', 'quiz_polls']) });

type StoryProps = { event: EventDetailResponseDto; sections?: InvitationSection[]; onClose: () => void };

function SetupExtrasStory({ event, sections, onClose }: StoryProps) {
    return (
        <SavedInvitation event={event} sections={sections}>
            <InvitationSetup event={event} hasSwitch onClose={onClose} />
        </SavedInvitation>
    );
}

// The setup wizard's last step with one extra's form open, on a new wedding.
const meta = {
    title: 'Feed/Setup/Extras',
    component: SetupExtrasStory,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen', app: { event: EVENT, member: storyHostMember } },
    args: { event: EVENT, onClose: fn() },
    beforeEach({ msw, args }) {
        mockSetup(msw, args.event, args.event.sessions);
    },
} satisfies Meta<typeof SetupExtrasStory>;

export default meta;
type Story = StoryObj<typeof meta>;

type Copy = ReturnType<typeof copyFor>;

type Globals = Parameters<typeof copyFor>[0];
type Tile = (copy: Copy) => string;

// Opens an extra's form from its tile.
async function openExtra(globals: Globals, tile: Tile) {
    await goToSetupStep(globals, 4);
    await pressSetup(tile(copyFor(globals)), 'checkbox');
}

const open =
    (tile: Tile): Story['play'] =>
    ({ globals }) =>
        openExtra(globals, tile);

const sectionNames = (copy: Copy) => copy.InvitationEditor.sectionNames;

export const Rsvp: Story = { play: open((copy) => sectionNames(copy).feedRsvp) };

// Its tile only adds it: there is nothing to fill in.
export const Program: Story = {
    args: { event: WITH_SCHEDULE },
    parameters: { app: { event: WITH_SCHEDULE, member: storyHostMember } },
    play: open((copy) => copy.FeedPage.scheduleBadge),
};

// Every tile a wedding can have. The tools guests fill in are only added too.
export const Tools: Story = {
    args: { event: WITH_TOOLS },
    parameters: { app: { event: WITH_TOOLS, member: storyHostMember } },
    play: open((copy) => copy.Modules.wishbook.name),
};

const offer = (planTierCode: string, payableAmountMinor: number) => ({
    planTierCode,
    currency: 'EUR',
    options: [{ coverageOptionId: `${planTierCode}-12`, months: 12, payableAmountMinor }],
});

// A paid invitation, down at the extras its host can still pay for.
export const PaidInvitation: Story = {
    parameters: { app: { event: EVENT, member: storyHostMember, appConfig: { ...storyAppConfig, planTiers: COMBINATION_PLANS } } },
    beforeEach({ msw }) {
        msw.use(
            http.get('*/api/events/:id/billing', () => HttpResponse.json({ planTierCode: 'WEDDING_INVITATION', orders: [] })),
            http.get('*/api/events/:id/upgrade-options', () =>
                HttpResponse.json([offer('WEDDING_INVITATION_QR', 4400), offer('WEDDING_INVITATION_BOOK', 3400), offer('WEDDING_ALL_100', 6400)]),
            ),
        );
    },
    play: async ({ globals }) => {
        await goToSetupStep(globals, 4);
        const premium = await within(document.body).findByRole('region', { name: copyFor(globals).PricedExtras.heading }, SLOW);
        premium.scrollIntoView({ block: 'end' });
    },
};

export const Contact: Story = { play: open((copy) => sectionNames(copy).contact) };

export const Couple: Story = { play: open((copy) => sectionNames(copy).coupleProfiles) };

// With the parents of each.
export const CoupleFilled: Story = {
    play: async ({ globals }) => {
        await openExtra(globals, (copy) => sectionNames(copy).coupleProfiles);
        const { dad, mom } = copyFor(globals).SectionStart.text;
        const fields = (name: string) => within(document.body).findAllByRole('textbox', { name }, SLOW);
        const names = [...(await fields(dad)), ...(await fields(mom))];
        for (const [index, name] of ['Νίκος', 'Πέτρος', 'Ελένη', 'Σοφία'].entries()) await userEvent.type(names[index], name);
    },
};

// With a photo of each: they move and zoom in the picture, and nothing else in it can be pressed.
const themeCouple = LIGHT_THEME.document.sections.find((section) => section.type === 'coupleProfiles');
const withPhotos = ({ type, data }: InvitationSection, frameId?: string): InvitationSection[] => {
    if (type !== 'coupleProfiles') return [];
    const [partnerA, partnerB] = [data.partnerA, data.partnerB].map((partner, index) => ({
        ...partner,
        photo: { source: 'media' as const, mediaId: `m-${index + 1}` },
        ...(frameId && { frame: { frameId, boxScale: 1, animation: 'none' as const } }),
    }));
    return [{ ...SAMPLE_SECTIONS.coupleProfiles, data: { ...data, partnerA, partnerB } } as InvitationSection];
};
export const CoupleWithPhotos: Story = {
    args: { sections: withPhotos(themeCouple ?? SAMPLE_SECTIONS.coupleProfiles) },
    play: async ({ globals }) => {
        await openExtra(globals, (copy) => sectionNames(copy).coupleProfiles);
        const copy = copyFor(globals).InvitationEditor.photos;
        const zoomIn = await within(document.body).findAllByRole('button', { name: copy.zoomIn }, SLOW);
        await expect(zoomIn).toHaveLength(2);
        await userEvent.click(zoomIn[0]);
        await expect(within(document.body).getAllByRole('button', { name: copy.zoomOut })[0]).toBeEnabled();
    },
};

export const CoupleInFrames: Story = {
    ...CoupleWithPhotos,
    args: { sections: withPhotos(themeCouple ?? SAMPLE_SECTIONS.coupleProfiles, LIGHT_THEME.theme.frames[0]?.id) },
};

// Types each sponsor's name, with a new field for every one after the first.
const typeSponsors =
    (...names: string[]): Story['play'] =>
    async ({ globals }) => {
        await openExtra(globals, (copy) => sectionNames(copy).weddingSponsors);
        const copy = copyFor(globals);
        const body = within(document.body);
        for (const [index, name] of names.entries()) {
            if (index > 0) await pressSetup(copy.InvitationEditor.sectionSettings.addSponsor);
            const fields = await body.findAllByLabelText(copy.SectionStart.hints.fullName, {}, SLOW);
            expect(fields).toHaveLength(index + 1);
            await userEvent.type(fields[index], name);
        }
    };

// Nobody yet: one empty field.
export const Sponsors: Story = { play: open((copy) => sectionNames(copy).weddingSponsors) };

// One person: no bin.
export const SponsorsOne: Story = { play: typeSponsors('Άννα Παπαδοπούλου') };

// Several, each with a bin.
export const SponsorsSeveral: Story = { play: typeSponsors('Άννα Παπαδοπούλου', 'Πέτρος Νικολάου', 'Κώστας Δημητρίου') };

export const PlacesToStay: Story = { play: open((copy) => sectionNames(copy).accommodation) };

// One with everything filled in, its phone, email and website in the picture.
export const PlacesToStayFilled: Story = {
    play: async ({ globals }) => {
        await openExtra(globals, (names) => sectionNames(names).accommodation);
        const copy = copyFor(globals);
        const { sectionSettings } = copy.InvitationEditor;
        const body = within(document.body);
        await userEvent.type(await body.findByLabelText(copy.SectionStart.hints.placeName, {}, SLOW), 'Ξενοδοχείο Αίγλη');
        await userEvent.type(body.getByLabelText(copy.SectionStart.hints.address), 'Λεωφόρος Μαραθώνος 40');
        await userEvent.type(body.getByLabelText(sectionSettings.contactLinks.phone), '2101234567');
        await userEvent.type(body.getByLabelText(sectionSettings.contactLinks.email), 'info@example.gr');
        await userEvent.type(body.getByLabelText(sectionSettings.website), 'example.gr');
    },
};

// The bank account on the invitation itself.
export const Gift: Story = { play: open((copy) => copy.ImageAlt.gift) };

// The IBAN keeps to its line in the picture as it is typed.
export const GiftFilled: Story = {
    play: async ({ globals }) => {
        await openExtra(globals, (names) => names.ImageAlt.gift);
        const copy = copyFor(globals);
        const body = within(document.body);
        await userEvent.type(await body.findByLabelText(copy.GiftsPage.fields.bankName, {}, SLOW), 'Εθνική Τράπεζα');
        await userEvent.type(body.getByLabelText(copy.GiftsPage.fields.iban), 'GR1601101250000000012300695');
        await waitFor(() => {
            const line = document.querySelector<HTMLElement>('.iban');
            if (!line) throw new Error('The IBAN is missing');
            expect(line.textContent).toContain('0695');
            expect(line.scrollWidth).toBeLessThanOrEqual(line.clientWidth);
        }, SLOW);
    },
};

// The event's own gift account, already filled in.
export const GiftAccount: Story = {
    args: { event: WITH_GIFTS },
    parameters: { app: { event: WITH_GIFTS, member: storyHostMember } },
    beforeEach({ msw }) {
        mockSetup(msw, WITH_GIFTS);
        msw.use(
            http.get('*/api/events/:id/gift-account', () =>
                HttpResponse.json({ accountHolder: 'Μαρία Γεωργίου', bankName: 'Εθνική Τράπεζα', iban: 'GR1601101250000000012300695', note: null }),
            ),
        );
    },
    play: open((copy) => copy.ImageAlt.gift),
};

export const DressCode: Story = { play: open((copy) => sectionNames(copy).dressCode) };

// "+" mixes any other colour: it opens on the last one picked.
export const DressCodeMixer: Story = {
    play: async ({ globals }) => {
        const copy = copyFor(globals);
        await openExtra(globals, (words) => sectionNames(words).dressCode);
        await pressSetup('#8fa6bf', 'checkbox');
        await pressSetup(copy.InvitationEditor.moreColors);
        await expect(await within(document.body).findByRole('dialog', { name: copy.InvitationEditor.moreColors }, SLOW)).toBeVisible();
    },
};

export const OurStory: Story = { play: open((copy) => copy.InvitationSetup.ourStory) };

export const Gallery: Story = { play: open((copy) => sectionNames(copy).gallery) };

export const Faq: Story = { play: open((copy) => sectionNames(copy).faq) };

// Several questions: one open at a time.
export const FaqWithQuestions: Story = {
    args: {
        sections: [
            {
                ...SAMPLE_SECTIONS.faq,
                id: 'sec-faq',
                visible: true,
                data: {
                    ...SAMPLE_SECTIONS.faq.data,
                    items: [
                        { id: 'q1', question: 'Θα υπάρχει χώρος στάθμευσης;', answer: 'Ναι, δίπλα στο κτήμα.' },
                        { id: 'q2', question: 'Μπορώ να φέρω τα παιδιά μου;', answer: 'Φυσικά, θα υπάρχει χώρος για παιχνίδι.' },
                    ],
                },
            },
        ],
    },
    play: async ({ globals }) => {
        await goToSetupStep(globals, 4);
        await pressSetup(sectionNames(copyFor(globals)).faq, 'checkbox');
        await pressSetup(/Θα υπάρχει χώρος στάθμευσης; ?Ναι/);
    },
};
