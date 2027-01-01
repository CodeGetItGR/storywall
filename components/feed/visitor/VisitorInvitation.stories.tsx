import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { fn, screen, userEvent, waitFor, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { goToSetupStep, SLOW, themeAnswer } from '@/.storybook/invitationSetup';
import { LIGHT_THEME, THEME_FONTS } from '@/.storybook/readyInvitation';
import { waitForAssets } from '@/.storybook/waitForAssets';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { VisitorInvitation } from '@/components/feed/visitor/VisitorInvitation';
import { COMBINATION_PLANS, eventPlan } from '@/lib/__fixtures__/eventPlans';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { forgetTrialKey, saveTrialKey } from '@/lib/invitationTrial/keys';
import type { InvitationTrialDto } from '@/lib/invitationTrial/types';

const EXPIRES_AT = '2099-01-01T00:00:00Z';
const theme = themeAnswer(LIGHT_THEME);

// An invitation a visitor went on with after the guide.
const stored: InvitationTrialDto = {
    id: 'trial-1',
    token: null,
    eventId: null,
    eventType: 'WEDDING',
    revision: 3,
    expiresAt: EXPIRES_AT,
    owned: false,
    uploadsAccepted: false,
    themeSlug: 'story',
    document: LIGHT_THEME.document,
    design: LIGHT_THEME.theme,
    imageUrls: LIGHT_THEME.imageUrls,
    coverUrl: null,
    pageTone: LIGHT_THEME.pageTone,
    slotTones: LIGHT_THEME.slotTones,
    details: { ...EMPTY_TRIAL_DETAILS, title: 'Μαρία & Γιάννης', setupMark: 'done' },
};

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
    args: { id: stored.id, design: null, onStored: fn(), onPublish: fn() },
    beforeEach({ msw, args }) {
        // A kept key would open its invitation from the same design, in place of a new one.
        if (args.id === stored.id) saveTrialKey(stored.id, { token: 'story', themeSlug: 'story', expiresAt: EXPIRES_AT });
        else forgetTrialKey(stored.id);
        msw.use(
            http.get('*/api/invitation-trials/:id', ({ params }) =>
                params.id === stored.id ? HttpResponse.json(stored) : HttpResponse.json({ status: 404 }, { status: 404 }),
            ),
            // Refused, not failing: a failing server is tried again, and "not saved" comes and goes.
            http.put('*/api/invitation-trials/:id', () => HttpResponse.json({ status: 400 }, { status: 400 })),
            http.get('*/api/invitation-themes', () => HttpResponse.json([])),
            http.get('*/api/invitation-typography-presets', () => HttpResponse.json([])),
            http.get('*/api/invitation-themes/:slug', () => HttpResponse.json(theme)),
            http.get('*/api/invitation-fonts/files', () => HttpResponse.json([])),
            http.get('*/api/invitation-texts', () => HttpResponse.json([])),
            http.get('*/api/plan-tiers', () => HttpResponse.json([eventPlan('INV', ['save_my_date', 'rsvp', 'schedule', 'wishlist'])])),
            http.get('*/api/legal/*', () => HttpResponse.json({ version: '1' })),
        );
    },
} satisfies Meta<typeof VisitorInvitation>;

export default meta;
type Story = StoryObj<typeof meta>;
type Globals = Parameters<typeof copyFor>[0];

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
// leaves it in the same place every time.
async function endAt(element: HTMLElement, block: ScrollLogicalPosition) {
    await waitForAssets();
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

// After the guide: edit mode with Publish, and how long it is kept.
export const EditorWithPublish: Story = {
    play: async ({ globals }) => {
        await findPublish(globals);
    },
};

// The server didn't take the last change.
export const NotSaved: Story = {
    play: async ({ globals }) => {
        const copy = copyFor(globals).InvitationEditor;
        const publish = await findPublish(globals);
        // A section's tools show once it is picked.
        const section = document.querySelectorAll<HTMLElement>('[data-editor-section]')[2];
        await userEvent.click(section);
        await userEvent.click(await within(section).findByRole('button', { name: copy.sections.hide }, SLOW));
        await userEvent.click(publish);
        await screen.findByRole('button', { name: copy.retry }, SLOW);
        await endAt(section, 'center');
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
