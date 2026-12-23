import type { CSSProperties } from 'react';

import type { EventDetailResponseDto } from '@/lib/api/types';
import { hasReceptionPlaces } from '@/lib/invitation/eventLinks';
import type { SectionTextKey } from '@/lib/invitation/newSection';
import { type ProgramIconKey, programIconKeyForLabel } from '@/lib/invitation/programIcons';
import { type RenderContext, sectionTextCtx, textStyleCss } from '@/lib/invitation/render';
import { programVars } from '@/lib/invitation/sectionCss';
import type { InvitationSection } from '@/lib/invitation/sections';

// The schedule of a new event's invitation in the theme's design: the original's straight list, a round icon at each
// stop (docs/superpowers/specs/2026-12-22-finished-look-design.md).

export type FeedScheduleLook = {
    heading: CSSProperties;
    // The list's sizes and colours, as invitation.css reads them (.program-icons-list).
    list: CSSProperties;
};

type ScheduleStyles = Pick<Extract<InvitationSection, { type: 'feedModule' }>['data'], 'titleStyle' | 'programStyle'>;

// How the theme designed its schedule: the original's own section, or the Schedule block of a feed version of the theme.
export function scheduleStyles(theme: InvitationSection): ScheduleStyles {
    if (theme.type === 'feedModule') return { titleStyle: theme.data.titleStyle, programStyle: theme.data.programStyle };
    if (theme.type !== 'programIcons' && theme.type !== 'program') return {};
    return { titleStyle: theme.textStyles.title, programStyle: theme.data.programStyle };
}

// The heading's size on a theme that names none, as in the originals.
const HEADING_SIZE = 28;

// Null outside the theme's look, where the schedule keeps its usual timeline, and for any other block.
export function feedScheduleLook(section: InvitationSection, index: number, ctx: RenderContext): FeedScheduleLook | null {
    if (!ctx.themeLook || section.type !== 'feedModule' || section.data.module !== 'schedule') return null;
    const { titleStyle, programStyle } = section.data;
    const textCtx = sectionTextCtx(section, index, ctx);
    return {
        heading: textStyleCss({ size: HEADING_SIZE, ...titleStyle }, { role: 'title', contrast: 'normal' }, textCtx),
        // On the circle's own white, not on the band: the theme's text colour reads there.
        list: programVars({ iconColor: ctx.theme.colors.text, ...programStyle }, 'normal', textCtx) ?? {},
    };
}

// The line under the heading, as the original writes it (SectionStart.text); other events have none.
const SUBTITLES: Partial<Record<EventDetailResponseDto['eventType'], SectionTextKey>> = {
    WEDDING: 'programSubtitle',
    BAPTISM: 'programSubtitleBaptism',
};

export function scheduleSubtitle(eventType: EventDetailResponseDto['eventType']): SectionTextKey | null {
    return SUBTITLES[eventType] ?? null;
}

type SessionKind = { title: string; isMain: boolean; isSecondary: boolean };

// A stop's icon: from its name, as the originals pick it, else the ceremony's or the reception's own.
export function sessionIcon({ title, isMain, isSecondary }: SessionKind, eventType: EventDetailResponseDto['eventType']): ProgramIconKey {
    const named = programIconKeyForLabel(title);
    if (named !== 'stars' || !hasReceptionPlaces(eventType)) return named;
    if (isMain) return 'church';
    return isSecondary ? 'dinner' : named;
}
