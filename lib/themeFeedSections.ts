import type { EventTypeConvention } from '@/lib/api/types';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { everySection } from '@/lib/feedStarterSections';
import type { InvitationDocument } from '@/lib/invitation/document';
import { NO_COPY } from '@/lib/invitation/newSection';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import { DESIGN_DATA_KEYS } from '@/lib/invitation/themeSwitch';
import { THEME_FEED_SAMPLE_TIME, themeFeedEvent } from '@/lib/themeFeed';

// The feed an admin's theme without a feed version opens on: every section a host of its event type can have, filled
// with the samples so each has something to draw. Pictures stay out: a sample's photo isn't one of the theme's.

const isPicture = (value: unknown) => typeof value === 'object' && value !== null && 'source' in value;

// The value without its pictures, at any depth.
function withoutPictures(value: unknown): unknown {
    if (Array.isArray(value)) return value.filter((item) => !isPicture(item)).map(withoutPictures);
    if (typeof value !== 'object' || value === null) return value;
    return Object.fromEntries(
        Object.entries(value)
            .filter(([, item]) => !isPicture(item))
            .map(([key, item]) => [key, withoutPictures(item)]),
    );
}

const LOOK_KEYS: ReadonlySet<string> = new Set(DESIGN_DATA_KEYS);

// The sample's words, names and rows on the section. How it looks stays a new section's.
function withSample(section: InvitationSection): InvitationSection {
    const content = Object.entries(SAMPLE_SECTIONS[section.type].data).filter(([key]) => !LOOK_KEYS.has(key));
    return { ...section, data: { ...section.data, ...(withoutPictures(Object.fromEntries(content)) as object) } } as InvitationSection;
}

export function themeFeedStart(eventType: string): InvitationDocument {
    // An older event's list: a new event starts without the few sections a host can still add, and an admin designs them all.
    const event = { ...themeFeedEvent(eventType, ''), createdAt: THEME_FEED_SAMPLE_TIME };
    const start = defaultFeedLayout({ sections: everySection(event, NO_COPY) });
    const hasGraduates = (eventType as EventTypeConvention) === 'GRADUATION';
    return { ...start, sections: start.sections.map((section) => (section.type === 'feedCover' && !hasGraduates ? section : withSample(section))) };
}
