import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { fn, screen, spyOn, userEvent, waitFor, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { storyUser } from '@/.storybook/fixtures';
import { goToSetupStep, SLOW, themeAnswer } from '@/.storybook/invitationSetup';
import { LIGHT_THEME, THEME_FONTS } from '@/.storybook/readyInvitation';
import { waitForAssets } from '@/.storybook/waitForAssets';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { VisitorInvitation } from '@/components/feed/visitor/VisitorInvitation';
import { COMBINATION_PLANS, eventPlan } from '@/lib/__fixtures__/eventPlans';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { EVERY_SECTION_SINCE, starterSections } from '@/lib/feedStarterSections';
import { AUTOSAVE_SAFETY_MS } from '@/lib/invitation/draftAutosave';
import type { SectionTextKey } from '@/lib/invitation/newSection';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { forgetTrialKey, saveTrialKey } from '@/lib/invitationTrial/keys';
import { standInEvent } from '@/lib/invitationTrial/standInEvent';
import type { InvitationTrialDto, TrialDetails } from '@/lib/invitationTrial/types';
import { wizardPreviewLayout } from '@/lib/wizardThemePreview';

type Globals = Parameters<typeof copyFor>[0];

const EXPIRES_AT = '2099-01-01T00:00:00Z';
const TRIAL_ID = 'trial-1';
const MODULES = ['save_my_date', 'rsvp', 'schedule', 'wishlist'];
const theme = themeAnswer(LIGHT_THEME);
// What the guide asked for: without a date and places, their sections are empty.
const details: TrialDetails = {
    ...EMPTY_TRIAL_DETAILS,
    title: 'Μαρία & Γιάννης',
    startAt: '2026-09-12T15:00:00Z',
    locationName: 'Ιερός Ναός Αγίου Νικολάου',
    locationAddress: 'Καλλιθέα',
    setupMark: 'done',
};

// A new event's sections on the theme, as the visitor's first save keeps them. The theme's own file is not that: it has
// its framed photo as a section of its own, beside the cover.
function startedDocument(globals: Globals) {
    const words = copyFor(globals).SectionStart.text;
    const text = Object.assign((key: SectionTextKey) => words[key], { dateLanguage: globals.locale === 'en' ? ('en' as const) : ('el' as const) });
    const event = standInEvent({ eventType: 'WEDDING', details, coverUrl: null, modules: MODULES, createdAt: EVERY_SECTION_SINCE });
    return wizardPreviewLayout(theme, defaultFeedLayout({ sections: starterSections(event, text) })).document;
}

// An invitation a visitor went on with after the guide.
const storedTrial = (globals: Globals): InvitationTrialDto => ({
    id: TRIAL_ID,
    token: null,
    eventId: null,
    eventType: 'WEDDING',
    revision: 3,
    expiresAt: EXPIRES_AT,
    owned: false,
    uploadsAccepted: false,
    themeSlug: 'story',
    document: startedDocument(globals),
    design: LIGHT_THEME.theme,
    imageUrls: LIGHT_THEME.imageUrls,
    coverUrl: null,
    pageTone: LIGHT_THEME.pageTone,
    slotTones: LIGHT_THEME.slotTones,
    details,
});

// The visitor's whole screen, on staging's Γάμος 001 theme. Every story is captured on a phone and on a computer.
const meta = {
    title: 'Feed/Visitor/VisitorInvitation',
    component: VisitorInvitation,
    decorators: [
        (Story) => (
            <>
                {/* The theme's fonts */}
                <style>{THEME_FONTS}</style>
                <Story />
            </>
        ),
        withAppContext,
    ],
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null } },
    args: { id: TRIAL_ID, design: null, onStored: fn(), onPublish: fn() },
    beforeEach({ msw, args, globals }) {
        // A kept key would open its invitation from the same design, in place of a new one.
        if (args.id === TRIAL_ID) saveTrialKey(TRIAL_ID, { token: 'story', themeSlug: 'story', expiresAt: EXPIRES_AT });
        else forgetTrialKey(TRIAL_ID);
        msw.use(
            http.get('*/api/invitation-trials/:id', ({ params }) =>
                params.id === TRIAL_ID ? HttpResponse.json(storedTrial(globals)) : HttpResponse.json({ status: 404 }, { status: 404 }),
            ),
            // Refused, not failing: a failing server is tried again, and "not saved" comes and goes.
            http.put('*/api/invitation-trials/:id', () => HttpResponse.json({ status: 400 }, { status: 400 })),
            http.get('*/api/invitation-themes', () => HttpResponse.json([])),
            http.get('*/api/invitation-typography-presets', () => HttpResponse.json([])),
            http.get('*/api/invitation-themes/:slug', () => HttpResponse.json(theme)),
            http.get('*/api/invitation-fonts/files', () => HttpResponse.json([])),
            http.get('*/api/invitation-texts', () => HttpResponse.json([])),
            http.get('*/api/plan-tiers', () => HttpResponse.json([eventPlan('INV', MODULES)])),
            http.get('*/api/legal/*', () => HttpResponse.json({ version: '1' })),
        );
    },
} satisfies Meta<typeof VisitorInvitation>;

export default meta;
type Story = StoryObj<typeof meta>;

const NEW = { id: null, design: 'story' };
const findPublish = (globals: Globals) => screen.findByRole('button', { name: copyFor(globals).InvitationEditor.publish }, SLOW);

// Opened from a design: the guide asks for the names.
export const GuideFirstStep: Story = {
    args: NEW,
    play: async () => {
        await waitForOpen('dialog');
    },
};

// The page moves while the design and its fonts arrive, and as a click adds to it. Scrolling last, once all that is over,
// leaves it in the same place every time. Even with motion reduced a new size is a transition, which takes the next frame,
// and a busy computer draws that one late: each is ended here.
async function endAt(element: HTMLElement, block: ScrollLogicalPosition) {
    await waitForAssets();
    for (const animation of document.getAnimations()) if (animation instanceof CSSTransition) animation.finish();
    element.scrollIntoView({ block });
}

// The invitation sold alone and with each of its extras.
const PRICED = COMBINATION_PLANS.map((plan) => ({ ...plan, moduleKeys: [...plan.moduleKeys, 'schedule', 'rsvp'] }));

// Ticks one of the extras that cost more, in the guide's last step.
async function pickPriced(globals: Globals, product: 'QR' | 'FEED') {
    await goToSetupStep(globals, 4);
    const { PricedExtras, PlanNames } = copyFor(globals);
    const premium = await screen.findByRole('region', { name: PricedExtras.heading }, SLOW);
    await userEvent.click(within(premium).getByRole('checkbox', { name: new RegExp(`^${PlanNames.products[product]}`) }));
    await endAt(premium, 'end');
}

// The guide's last step, down at the extras that cost more, with one picked.
export const GuidePricedExtras: Story = {
    args: NEW,
    beforeEach({ msw }) {
        msw.use(http.get('*/api/plan-tiers', () => HttpResponse.json(PRICED)));
    },
    play: ({ globals }) => pickPriced(globals, 'QR'),
};

// Social Feed brings the other two.
export const GuidePricedIncluded: Story = {
    ...GuidePricedExtras,
    play: ({ globals }) => pickPriced(globals, 'FEED'),
};

// The end of the guide: publish, see it, or keep it on an account.
export const GuideEnd: Story = {
    args: NEW,
    play: async ({ globals }) => {
        await goToSetupStep(globals, 5);
        await findPublish(globals);
    },
};

// After the guide: edit mode with Publish, and how long it is kept.
export const EditorWithPublish: Story = {
    play: async ({ globals }) => {
        await findPublish(globals);
    },
};

// On an account: how long it is kept there.
export const EditorOnAccount: Story = {
    parameters: { app: { user: storyUser } },
    beforeEach({ msw, globals }) {
        msw.use(http.get('*/api/invitation-trials/:id', () => HttpResponse.json({ ...storedTrial(globals), owned: true })));
    },
    play: async ({ globals }) => {
        await findPublish(globals);
    },
};

// An admin can't publish.
export const EditorForAdmin: Story = {
    ...EditorOnAccount,
    parameters: { app: { user: { ...storyUser, role: 'ADMIN' } } },
    play: async ({ globals }) => {
        await screen.findByText(copyFor(globals).InvitationTrial.adminNote, {}, SLOW);
    },
};

// The server didn't take the last change. It is tried again every few seconds, and the row says it is saving meanwhile: not here.
export const NotSaved: Story = {
    beforeEach() {
        const every = setInterval;
        spyOn(window, 'setInterval').mockImplementation((run, ms, ...rest) => every(ms === AUTOSAVE_SAFETY_MS ? () => {} : run, ms, ...rest));
    },
    play: async ({ globals }) => {
        const copy = copyFor(globals).InvitationEditor;
        const publish = await findPublish(globals);
        // A section's tools show once it is picked.
        const section = document.querySelectorAll<HTMLElement>('[data-editor-section]')[2];
        await userEvent.click(section);
        await userEvent.click(await within(section).findByRole('button', { name: copy.sections.hide }, SLOW));
        await userEvent.click(publish);
        await screen.findByRole('button', { name: copy.retry }, SLOW);
        await waitForAssets();
        // The buttons stay at the top of the screen, which picking the section moved down the page.
        window.scrollTo(0, 0);
    },
};

// Expired, another browser's, or never there.
export const CannotBeOpened: Story = {
    args: { id: 'trial-gone' },
    play: async ({ globals }) => {
        await screen.findByText(copyFor(globals).InvitationTrial.gone.title, {}, SLOW);
    },
};

// Before the first photo: the box a new account ticks.
export const PhotoCheckbox: Story = {
    args: NEW,
    play: async ({ globals }) => {
        await goToSetupStep(globals, 2);
        const picker = await waitFor(() => {
            const input = document.querySelector<HTMLInputElement>('[role="dialog"] input[type="file"]');
            if (!input) throw new Error('No photo button yet');
            return input;
        }, SLOW);
        await userEvent.click(picker);
        await screen.findByRole('checkbox', {}, SLOW);
    },
};
