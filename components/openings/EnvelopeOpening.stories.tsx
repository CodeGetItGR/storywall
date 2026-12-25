import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DARK_LOOK, defaultLook, OpeningStage, PAINTED_LOOK, presetLook } from '@/components/openings/__fixtures__/OpeningStage';
import { EnvelopeOpening } from '@/components/openings/EnvelopeOpening';

const meta = {
    title: 'Feed/Openings/Envelope',
    component: OpeningStage,
    parameters: { layout: 'fullscreen' },
    args: { Component: EnvelopeOpening, look: PAINTED_LOOK, onEnd: fn() },
} satisfies Meta<typeof OpeningStage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

// The card on its way out of the pocket, the flap standing open behind it.
export const CardComesOut: Story = { args: { at: 1250 } };

// The card growing into the invitation while the envelope drops away.
export const CardGrows: Story = { args: { at: 2150 } };

// How it ends: the card is the invitation's own top.
export const Finished: Story = { args: { at: 5000 } };

// Dark pictures and a title too long for the full size.
export const DarkThemeLongTitle: Story = {
    args: {
        look: DARK_LOOK,
        title: 'Κωνσταντίνος-Παναγιώτης & Αλεξάνδρα',
    },
};

// No theme: the app's own look, and a heart instead of initials.
export const NoThemeHeart: Story = { args: { look: defaultLook('baptism'), title: 'Η βάπτιση της Νεφέλης', eventType: 'BAPTISM' } };

const SAGE = { presetKey: 'sage', backgroundColor: '#DDE8D5', illustrationUrl: '', titleColor: null, headingFont: null };

// One of the wall presets: a plain page colour and no pictures.
export const PresetTheme: Story = { args: { look: presetLook(SAGE), title: 'Τα γενέθλια της Άννας', eventType: 'BIRTHDAY' } };
