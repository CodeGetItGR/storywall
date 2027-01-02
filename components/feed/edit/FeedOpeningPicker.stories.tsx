import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { expect, fn, waitFor, within } from 'storybook/test';

import { FeedEditSheetFrame } from '@/components/feed/edit/FeedEditSheetFrame';
import { FeedOpeningPicker } from '@/components/feed/edit/FeedOpeningPicker';
import { DARK_LOOK, defaultLook, PAINTED_LOOK, storyWords } from '@/components/openings/__fixtures__/OpeningStage';
import { loadPicture } from '@/lib/openings/loadPicture';
import { type OpeningLook, openingPictures } from '@/lib/openings/openingLook';
import { NO_OPENING, type OpeningChoice } from '@/lib/openings/openings';

type PickerProps = { value: OpeningChoice; look: OpeningLook; isDesktop: boolean; disabled?: boolean };

// The openings by themselves on edit mode's sheet; a pick marks the one picked.
function Picker({ value, look, isDesktop, disabled = false }: PickerProps) {
    const t = useTranslations('ManagePage.sections');
    const locale = useLocale();
    const [picked, setPicked] = useState(value);
    return (
        <FeedEditSheetFrame open title={t('theme')} isDesktop={isDesktop} onClose={fn()}>
            <FeedOpeningPicker
                value={picked}
                look={look}
                words={storyWords(locale)}
                disabled={disabled}
                loading={false}
                returned={false}
                onPick={setPicked}
                onPreview={fn()}
                onReturned={fn()}
            />
        </FeedEditSheetFrame>
    );
}

const meta = {
    title: 'Feed/Edit/FeedOpeningPicker',
    component: Picker,
    parameters: { layout: 'fullscreen' },
    args: { value: 'envelope', look: PAINTED_LOOK, isDesktop: true },
    // Every opening has loaded and is drawn, and so have the theme's pictures: they are backgrounds and SVG images, which
    // the visual capture doesn't wait for.
    play: async ({ args, canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        const cards = await page.findAllByRole('radio');
        await waitFor(() => expect(cards.filter((card) => card.querySelector('[data-part]'))).toHaveLength(4));
        // The cards draw a phone's screen.
        await Promise.all(openingPictures(args.look, 360).map(loadPicture));
    },
} satisfies Meta<typeof Picker>;

export default meta;
type Story = StoryObj<typeof meta>;

const mobile = { viewport: { value: 'mobile' } };

export const Envelope: Story = {};

export const EnvelopeMobile: Story = { args: { isDesktop: false }, globals: mobile };

export const DarkTheme: Story = { args: { value: 'bow', look: DARK_LOOK } };

// An event from before the openings, with no theme: nothing to preview.
export const NoOpening: Story = { args: { value: NO_OPENING, look: defaultLook('wedding') } };

export const WaitingMobile: Story = { args: { value: 'glass', isDesktop: false, disabled: true }, globals: mobile };
