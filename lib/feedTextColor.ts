import type { Draft } from 'immer';
import type { CSSProperties } from 'react';

import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';

// The one text colour the host gives a feed block (KAN-279): the cover (title, date and place), the Description and
// Feed mode's sections with text. Held in the block's data; without one the text follows the page.

export const FEED_TEXT_COLOR_TYPES = [
    'feedCover',
    'feedDescription',
    'feedSchedule',
    'feedPrompt',
    'feedHeOrShe',
] as const satisfies readonly SectionType[];

type ColoredType = (typeof FEED_TEXT_COLOR_TYPES)[number];

export function takesFeedTextColor(type: SectionType): type is ColoredType {
    return (FEED_TEXT_COLOR_TYPES as readonly SectionType[]).includes(type);
}

export function feedTextColor(section: Pick<InvitationSection, 'type' | 'data'> | null | undefined): string | undefined {
    if (!section || !takesFeedTextColor(section.type)) return undefined;
    return (section.data as { textColor?: string }).textColor;
}

// The cover and the Description draw the event's own title and Description, typed on them in edit mode (KAN-279).
export function typesEventText(section: Pick<InvitationSection, 'type'>): boolean {
    return section.type === 'feedCover' || section.type === 'feedDescription';
}

// undefined: back to the page's text colour.
export function setFeedTextColor(sectionId: string, color: string | undefined) {
    return (draft: Draft<InvitationDocument>) => {
        const section = draft.sections.find((item) => item.id === sectionId);
        if (!section || section.locked || !takesFeedTextColor(section.type)) return;
        const data = section.data as { textColor?: string };
        if (color === undefined) delete data.textColor;
        else data.textColor = color;
    };
}

// The page's text colours, all in the host's one: what `text-ink`, `.on-page` and the title read inside the block.
export function feedTextColorStyle(color: string | undefined): CSSProperties | undefined {
    if (!color) return undefined;
    const muted = `color-mix(in srgb, ${color} 70%, transparent)`;
    return {
        color,
        '--ink': color,
        '--ink-muted': muted,
        '--ink-faint': muted,
        '--page-ink': color,
        '--page-ink-muted': muted,
        '--event-title': color,
        '--alegreya-color': color,
        '--foreground': color,
        // A photo cover's title, white unless the host picks a colour.
        '--feed-text-color': color,
    } as CSSProperties;
}
