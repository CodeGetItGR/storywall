import { produce } from 'immer';

import type { InvitationDocument } from '@/lib/invitation/document';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { SetupExtraId, SetupStepId } from '@/lib/invitationSetup/config';
import type { SetupEventValues } from '@/lib/invitationSetup/eventValues';
import { extraSections, setPartnerNames, type SetupContext } from '@/lib/invitationSetup/extras';

// What the setup wizard's picture shows beside each step: the cover, the sections the step fills in, or the whole
// invitation as guests see it.
export type StageContent = { kind: 'cover' } | { kind: 'whole' } | { kind: 'sections'; key: string; sections: InvitationSection[] };

type StageInput = {
    // The sections as the feed draws them, with the event's own values in.
    sections: readonly InvitationSection[];
    document: InvitationDocument;
    step: SetupStepId;
    // The extra last opened or ticked.
    current: SetupExtraId | null;
    ticked: readonly SetupExtraId[];
    // The preview, and the last screen.
    whole: boolean;
    context: SetupContext;
};

const COVER: StageContent = { kind: 'cover' };

// The sections each step fills in.
const STEP_SECTIONS: Partial<Record<SetupStepId, readonly NewSectionType[]>> = { place: ['date', 'locations'], text: ['invitation'] };

// The invitation the picture draws: with the step's sections in it even where the host took them out, since the step
// still fills them in, and the couple named even before they have a photo.
export function stageDocument(
    document: InvitationDocument,
    step: SetupStepId,
    names: SetupEventValues['names'],
    context: SetupContext,
): InvitationDocument {
    if (step === 'extras') return produce(document, setPartnerNames(names, names, context, { withoutPhotos: true }));
    const missing = (STEP_SECTIONS[step] ?? []).filter((type) => !document.sections.some((section) => section.type === type));
    if (missing.length === 0) return document;
    return { ...document, sections: [...document.sections, ...missing.map((type) => createSection(type, context.eventType, () => `setup-${type}`, context.copy))] };
}

export function stageContent({ sections, document, step, current, ticked, whole, context }: StageInput): StageContent {
    if (whole) return { kind: 'whole' };
    const types = STEP_SECTIONS[step];
    if (types) return { kind: 'sections', key: step, sections: types.flatMap((type) => sections.find((section) => section.type === type) ?? []) };
    if (step !== 'extras' || !current || !ticked.includes(current)) return COVER;
    const [own] = extraSections(document, current, context).filter((item) => item.visible);
    const section = own && sections.find((item) => item.id === own.id);
    return section ? { kind: 'sections', key: current, sections: [section] } : COVER;
}

// The places' names in the picture while they have none: what each one is.
export function namedPlaces(values: SetupEventValues, ceremony: string, reception: string): SetupEventValues {
    const named = <T extends { name: string; address: string }>(place: T, name: string): T =>
        place.name.trim() || place.address.trim() ? place : { ...place, name };
    return {
        ...values,
        ceremony: named(values.ceremony, ceremony),
        reception: values.reception && named(values.reception, reception),
    };
}

// Which part of a piece must show when it can't all fit: its start, its end, or what is this far down it.
export type StageFocus = 'start' | 'end' | number;

// The room kept clear above and below a piece: the progress is above it, the sheet's edge below.
export const STAGE_MARGIN = 32;

// How a piece of the invitation sits in the picture: made smaller until it fits, but never too small to read, then in
// the middle. One that still doesn't fit scrolls (owner, 2026-12-22), from the part the host is on.
export function fitStage(
    content: number,
    room: number,
    focus: StageFocus = 'start',
    smallest = 0.75,
): { scale: number; top: number; scroll: number } {
    if (content <= 0 || room <= 0) return { scale: 1, top: 0, scroll: 0 };
    const scale = Math.max(smallest, Math.min(1, room / content));
    const spare = room - content * scale;
    if (spare >= 0) return { scale, top: spare / 2, scroll: 0 };
    const start = focus === 'start' ? 0 : focus === 'end' ? -spare : focus * scale;
    return { scale, top: 0, scroll: Math.min(-spare, start) };
}

type StageSizes = { content: number; width: number; room: number; roomWidth: number };

// How far the picture goes past a piece on each side, in the piece's own pixels: what its bands fill (setupStage.css).
// height: how tall the scrolling box around it is.
export function stageEdges(
    { content, width, room, roomWidth }: StageSizes,
    { scale, top }: Pick<ReturnType<typeof fitStage>, 'scale' | 'top'>,
): { height: number; above: number; below: number; side: number } {
    const above = STAGE_MARGIN + top;
    const height = Math.max(room, content * scale + 2 * STAGE_MARGIN);
    return {
        height,
        above: above / scale,
        below: (height - above - content * scale) / scale,
        side: Math.max(0, (roomWidth / scale - width) / 2),
    };
}
