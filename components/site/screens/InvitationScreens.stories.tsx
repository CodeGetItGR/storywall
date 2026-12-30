import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { useLocale } from 'next-intl';

import { storyModules, storySession } from '@/.storybook/fixtures';
import { BAPTISM_THEME, DARK_THEME, LIGHT_THEME, ReadyPage, type ReadyTheme } from '@/.storybook/readyInvitation';
import { asGuest, asHost, photo, sampleWedding } from '@/.storybook/siteScreens/sampleEvent';
import { SAMPLE_TEXT } from '@/.storybook/siteScreens/sampleText';
import { markScrollStop, SiteScreen, withLocalizedApp } from '@/.storybook/siteScreens/screen';
import type { Locale } from '@/i18n/config';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';

// The invitation screens of the landing pages, on real designs from staging (.storybook/readyThemes). Every text is the
// app's own: an invitation shows a general text until its host writes one.

const MODULES = storyModules(['posts', 'stories', 'save_my_date', 'rsvp', 'schedule']);
// Not the feed's cover: the frames are tall, and that photo has both faces at its edges.
const invited = (locale: Locale, overrides: Partial<EventDetailResponseDto> = {}) =>
    sampleWedding(locale, { coverMedia: photo('couple', 572, 420), createdAt: EVERY_SECTION_SINCE, modules: MODULES, ...overrides });

const baptism = (locale: Locale) => {
    const text = SAMPLE_TEXT[locale];
    return invited(locale, {
        eventType: 'BAPTISM',
        title: text.child,
        coverMedia: null,
        sessions: [
            storySession({ title: text.ceremony, startAt: '2027-08-07T16:00:00Z', locationName: text.church }),
            storySession({
                id: 'ses-party',
                title: text.reception,
                isMain: false,
                isSecondary: true,
                displayOrder: 1,
                startAt: '2027-08-07T18:00:00Z',
                locationName: text.estate,
            }),
        ],
    });
};

type InvitationProps = { theme: ReadyTheme; eventFor?: (locale: Locale) => EventDetailResponseDto; editing?: boolean; phone?: boolean };

function Invitation({ theme, eventFor = invited, editing = false, phone = false }: InvitationProps) {
    const event = eventFor(useLocale() as Locale);
    return (
        <SiteScreen phone={phone}>
            <ReadyPage theme={theme} event={event} editing={editing} closingLine={!editing} />
        </SiteScreen>
    );
}

// A pause at the top of each section the guest scrolls through.
const markSections: Story['play'] = ({ canvasElement }) => {
    const sections = [...canvasElement.querySelectorAll('[data-section-id]')].filter(
        (section) => !section.parentElement?.closest('[data-section-id]'),
    );
    sections.forEach((section, index) => markScrollStop(section, `section-${index + 1}`));
};

const meta = {
    title: 'Site/Screens/Invitation',
    component: Invitation,
    globals: { viewport: { value: 'mobile' } },
    parameters: { layout: 'fullscreen' },
    decorators: [withLocalizedApp((locale) => ({ ...asGuest(locale), event: invited(locale) }))],
    beforeEach({ msw }) {
        msw.use(
            http.get('*/api/invitation-*', () => HttpResponse.json([])),
            http.get('*/gift-account', () => new HttpResponse(null, { status: 404 })),
        );
    },
} satisfies Meta<typeof Invitation>;

export default meta;
type Story = StoryObj<typeof meta>;

// Γάμος 001, as a guest gets it.
export const Wedding: Story = { tags: ['visual-mobile-only'], args: { theme: LIGHT_THEME }, play: markSections };

// Γάμος 005.
export const WeddingDark: Story = { tags: ['visual-mobile-only'], args: { theme: DARK_THEME }, play: markSections };

// Κύκνος.
export const Baptism: Story = {
    tags: ['visual-mobile-only'],
    args: { theme: BAPTISM_THEME, eventFor: baptism },
    play: markSections,
    decorators: [withLocalizedApp((locale) => ({ ...asGuest(locale), event: baptism(locale) }))],
};

// The couple changing their invitation.
export const Editor: Story = {
    tags: ['visual-mobile-only'],
    args: { theme: LIGHT_THEME, editing: true, phone: true },
    decorators: [withLocalizedApp((locale) => ({ ...asHost(locale), event: invited(locale) }))],
};
