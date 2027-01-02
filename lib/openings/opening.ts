import type { ComponentType } from 'react';

import type { OpeningLook } from '@/lib/openings/openingLook';
import type { SealMark } from '@/lib/openings/openingNames';

export type Size = { width: number; height: number };

// Where the guest tapped, from the screen's top left.
export type OpeningTap = { x: number; y: number };

export type OpeningWords = { title: string; mark: SealMark; date: string | null };

// What every opening gets. It knows nothing about guests, storage or the page: it draws itself over the whole screen,
// opens from the tap and says when it has finished.
export type OpeningProps = OpeningWords & {
    look: OpeningLook;
    size: Size;
    // Null in a picture of the opening, which has no hint and doesn't move.
    hint: string | null;
    // Null while it is closed.
    tap: OpeningTap | null;
    onEnd: () => void;
    // Stories: stop at this moment of the movement, in milliseconds, instead of playing it.
    at?: number;
};

export type OpeningComponent = ComponentType<OpeningProps>;

// From this screen width the page's backdrop is a theme's computer picture, whichever way the screen is held
// (components/event/feedBackdrop.css), and so are an opening's pictures.
export const WIDE_FROM = 760;
// A screen wide enough for the envelope to stand upright on the page, as on a computer. On any other it fills the screen,
// a tablet held upright too.
export const isWide = ({ width, height }: Size) => width >= WIDE_FROM && width > height;
