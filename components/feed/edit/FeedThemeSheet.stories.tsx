import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import { STORY_TYPOGRAPHY_PRESETS } from '@/.storybook/editor';
import { FeedThemeSheet } from '@/components/feed/edit/FeedThemeSheet';
import type { ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
import type { FontPairings } from '@/components/saveMyDate/editor/typography/FontPairingList';
import { useNoThemeCard } from '@/hooks/useWallThemeOptions';
import type { EventThemeDto } from '@/lib/api/types';

// The event's own wall look, a preset picked before the event lost the theme module.
const OLIVE: EventThemeDto = {
    presetKey: 'olive',
    backgroundColor: '#EEF1E4',
    illustrationUrl: '/icons/church.svg',
    titleColor: '#4D5A2C',
    headingFont: null,
};

// Save my date themes after "No theme", each portrait picture on the same light neutral; names come from the server.
type StoryTheme = { id: string; label: string; titleColor: string; titleFontFamily: string; art: string };

const THEMES: StoryTheme[] = [
    {
        id: 'invitation:rose',
        label: 'Rose garden',
        titleColor: '#9C4A5A',
        titleFontFamily: 'Georgia, serif',
        art: '/landing/qr-wedding/table-card-pampas-en.webp',
    },
    {
        id: 'invitation:olive',
        label: 'Olive branch',
        titleColor: '#4D5A2C',
        titleFontFamily: '"Courier New", monospace',
        art: '/landing/qr-wedding/table-card-olive-branch-en.webp',
    },
];

// A long catalogue (KAN-338): the fonts have their own tab, so the designs stay together.
const MANY_THEMES = [
    ...THEMES,
    {
        id: 'invitation:blue',
        label: 'Blue flowers',
        titleColor: '#3C5A8C',
        titleFontFamily: 'Georgia, serif',
        art: '/landing/qr-wedding/table-card-blue-flowers-en.webp',
    },
    {
        id: 'invitation:gold',
        label: 'Gold frame',
        titleColor: '#8C6A2C',
        titleFontFamily: 'Georgia, serif',
        art: '/landing/qr-wedding/table-card-gold-frame-en.webp',
    },
    {
        id: 'invitation:roses',
        label: 'Gold roses',
        titleColor: '#8C4A3C',
        titleFontFamily: '"Courier New", monospace',
        art: '/landing/qr-wedding/table-card-gold-roses-en.webp',
    },
    {
        id: 'invitation:pampas',
        label: 'Pampas',
        titleColor: '#7A5A3C',
        titleFontFamily: 'Georgia, serif',
        art: '/landing/qr-wedding/table-card-pampas-en.webp',
    },
    {
        id: 'invitation:branch',
        label: 'Olive grove',
        titleColor: '#4D5A2C',
        titleFontFamily: 'Georgia, serif',
        art: '/landing/qr-wedding/table-card-olive-branch-en.webp',
    },
].map(asCard);

function asCard({ art, ...theme }: StoryTheme): ThemeRadioOption {
    return {
        ...theme,
        presetId: theme.id,
        // The catalogue's card colour (every staging theme has this mint); the card leaves it out for one light neutral.
        backgroundColor: '#B8DFD3',
        illustrationUrl: art,
        neutralSwatch: true,
        headingFont: null,
        selected: false,
    };
}

const INVITATION_THEMES = THEMES.map(asCard);

type ThemeSheetProps = {
    look: EventThemeDto | null;
    onWall: boolean;
    isDesktop: boolean;
    solidColor?: string;
    withPairings?: boolean;
    // Seven Save my date designs, the picked one at this index, in place of the two.
    pickedInMany?: number;
};

// The font pairings on their tab (KAN-338), on the event's title and date; a pick marks the one picked.
function useStoryPairings(shown: boolean): FontPairings | null {
    const [selectedId, choose] = useState<string | null>(null);
    if (!shown) return null;
    const preview = { title: 'Anna & Nikos', body: 'Saturday, 12 June 2027' };
    return { presets: STORY_TYPOGRAPHY_PRESETS, selectedId, isLoading: false, preview, fontFaces: '', choose };
}

// The Theme sheet of an event without the theme module: "No theme" in the event's current wall look,
// then the Save my date themes. `onWall`: the feed is on the wall look, so "No theme" is the current card.
function ThemeSheet({ look, onWall, isDesktop, solidColor, withPairings = false, pickedInMany }: ThemeSheetProps) {
    const none = useNoThemeCard(look, onWall);
    const pairings = useStoryPairings(withPairings && !onWall);
    const options = [
        { ...none, selected: none.selected && solidColor === undefined },
        ...(pickedInMany === undefined ? INVITATION_THEMES : MANY_THEMES).map((theme, index) => ({
            ...theme,
            selected: !onWall && index === (pickedInMany ?? 0),
        })),
    ];
    return (
        <FeedThemeSheet
            open
            isDesktop={isDesktop}
            options={options}
            fontFaces=""
            hasInvitationThemes={false}
            disabled={false}
            solidDisabled={false}
            previewTitle="Anna & Nikos"
            solidColor={solidColor ?? (onWall && look === null ? '#FFFFFF' : undefined)}
            pairings={pairings}
            onSelect={fn()}
            onSolidColor={fn()}
            onClose={fn()}
        />
    );
}

const meta = {
    title: 'Feed/Edit/FeedThemeSheet',
    component: ThemeSheet,
    parameters: { layout: 'fullscreen' },
    args: { look: OLIVE, onWall: true, isDesktop: true },
} satisfies Meta<typeof ThemeSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

const openFonts = async (canvasElement: HTMLElement) => {
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(await page.findByRole('tab', { name: /^(Fonts|Γραμματοσειρές)$/ }));
    return page;
};

// On the wall: "No theme" is selected, drawn in the event's own wall look.
export const NoThemeSelected: Story = {};

// On a Save my date theme: "No theme" takes the feed back to the event's own wall look.
export const NoThemeUnselected: Story = { args: { onWall: false } };

// An event with no wall theme at all: "No theme" is the plain look, so white is picked with it.
export const NoThemePlain: Story = { args: { look: null } };

// The feed in one colour: no card is the current one.
export const SolidColor: Story = { args: { solidColor: '#AC9FC7' } };
// A dark mixed colour, drawn as picked.
export const SolidColorMobile: Story = { args: { solidColor: '#7A3B2E', isDesktop: false }, globals: { viewport: { value: 'mobile' } } };

// A mixed colour on the desktop panel: white, the four, the mixed one and "+" on one row.
export const SolidColorMixed: Story = { args: { solidColor: '#7A3B2E' } };

// White and "No theme" picked, on a phone.
export const NoThemePlainMobile: Story = { args: { look: null, isDesktop: false }, globals: { viewport: { value: 'mobile' } } };

// The phone sheet.
export const NoThemeSelectedMobile: Story = { args: { isDesktop: false }, globals: { viewport: { value: 'mobile' } } };

// On a Save my date design: the font pairings on their own tab (KAN-338). Picking one marks it.
export const FontPairingsPicked: Story = {
    args: { onWall: false, withPairings: true },
    play: async ({ canvasElement }) => {
        const page = await openFonts(canvasElement);
        const modern = await page.findByRole('radio', { name: 'Modern' });
        await userEvent.click(modern);
        await expect(modern).toHaveAttribute('aria-checked', 'true');
    },
};

// The font pairings on the phone sheet.
export const FontPairingsMobile: Story = {
    args: { onWall: false, withPairings: true, isDesktop: false },
    globals: { viewport: { value: 'mobile' } },
    play: async ({ canvasElement }) => {
        const page = await openFonts(canvasElement);
        await expect(page.getByRole('radio', { name: 'Classic' })).toBeVisible();
    },
};

// Many designs, the picked one in the middle: the themes tab keeps them all together.
export const FontPairingsManyDesigns: Story = {
    args: { onWall: false, withPairings: true, pickedInMany: 3 },
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        await expect(await page.findByRole('tab', { selected: true })).toHaveAccessibleName(/^(Theme|Θέμα)$/);
        await expect(page.getAllByRole('radio')).toHaveLength(MANY_THEMES.length + 1);
    },
};

// The same on the phone sheet.
export const FontPairingsManyDesignsMobile: Story = {
    args: { onWall: false, withPairings: true, pickedInMany: 3, isDesktop: false },
    globals: { viewport: { value: 'mobile' } },
};
