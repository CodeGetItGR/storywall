import { ApiError } from '@/lib/api/client';
import { ERROR_CODES, getErrorCode } from '@/lib/api/errors';
import type { EventResponseDto, FeedLayoutDto, FeedLayoutSaveRequestDto } from '@/lib/api/types';
import { planStarterEvent } from '@/lib/createEventSaveMyDateTheme';
import type { OfferedSections } from '@/lib/feedAddList';
import { type FeedStart, readFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import { starterSections } from '@/lib/feedStarterSections';
import { saveFeedLayoutSwitch } from '@/lib/feedThemeSwitch';
import type { SectionCopy } from '@/lib/invitation/newSection';
import type { InvitationThemePublicDto } from '@/lib/invitation/themePreview';

// error: what was refused, for the wizard's existing error message.
export type DraftFeedThemeResult = { status: 'saved' } | { status: 'withdrawn' | 'failed'; error: unknown };

type DraftFeedThemeIo = {
    fetchLayout: (eventId: string) => Promise<FeedLayoutDto | null>;
    loadTheme: (slug: string) => Promise<InvitationThemePublicDto>;
    save: (request: FeedLayoutSaveRequestDto) => Promise<unknown>;
    sectionCopy: SectionCopy;
    // The feed's photo prompt for the event type, as a new feed starts with it.
    promptText?: string;
    // The sections the event type has.
    offered?: OfferedSections;
};

// The wizard's Save my date theme on the new draft's feed (KAN-345), before checkout: the layout the paid event
// starts with, moved onto the theme. Never throws: withdrawn when the theme is gone or refused, failed otherwise, each with the error.
export async function saveDraftFeedTheme({
    event,
    moduleKeys,
    slug,
    io,
}: {
    event: Pick<EventResponseDto, 'id' | 'eventType' | 'createdAt'>;
    moduleKeys: readonly string[];
    slug: string;
    io: DraftFeedThemeIo;
}): Promise<DraftFeedThemeResult> {
    try {
        const dto = await io.fetchLayout(event.id);
        if (dto?.themeSlug === slug) return { status: 'saved' };
        const planned = planStarterEvent(event, moduleKeys, io.offered);
        const start: FeedStart = { promptText: io.promptText, sections: starterSections(planned, io.sectionCopy) };
        const freshLayout = async () => readFeedLayout(await io.fetchLayout(event.id), null, start);
        const current = readFeedLayout(dto, null, start);
        await saveFeedLayoutSwitch(current, slug, { loadTheme: io.loadTheme, save: io.save, freshLayout, wall: wallThemeDesign(null), eventType: event.eventType });
        return { status: 'saved' };
    } catch (error) {
        const gone = error instanceof ApiError && error.status === 404;
        return { status: gone || getErrorCode(error) === ERROR_CODES.THEME_PRESET_NOT_SELECTABLE ? 'withdrawn' : 'failed', error };
    }
}
