import { DESIGN_SECTIONS, type DesignSectionName } from '@/lib/designs/contract';
import { designTheme } from '@/lib/designs/designTheme';
import type { DesignPack } from '@/lib/designs/format';
import { designSectionFor } from '@/lib/designs/sectionFor';
import { planPlainSwitch } from '@/lib/feedThemes';
import { type InvitationDocument, MAX_SECTIONS } from '@/lib/invitation/document';
import type { InvitationElement } from '@/lib/invitation/elements';
import { createSection } from '@/lib/invitation/newSection';
import type { ImageRef } from '@/lib/invitation/primitives';
import type { InvitationSection } from '@/lib/invitation/sections';

export type DesignTarget = { pack: DesignPack; themeId: string; eventType: string };

// The layout on a design made of files (KAN-363). Everything the host wrote, listed, uploaded, ordered, hid or worded their
// own way stays; the last theme's pictures, frames, text looks and page colour go, as when moving to a wall theme. The
// design's game comes along when the layout has none.
export function planDesignSwitch(
    current: InvitationDocument,
    { pack, themeId, eventType }: DesignTarget,
    oldThemeImageIds: ReadonlySet<string>,
): InvitationDocument {
    const hasGame = pack.sections.game !== undefined;
    const switched = planPlainSwitch(
        withoutPhotoFrames(current, eventType, oldThemeImageIds),
        { themeId, theme: designTheme(pack), eventType, hasGame },
        oldThemeImageIds,
    );
    return hasGame ? withGame(switched, eventType) : switched;
}

// Only a painted theme has frames. A photo of the host's own in one becomes a photo section in its place; the theme's own
// goes with its frame, and so does a section that held nothing else. The cover's frame holds no photo of its own.
function withoutPhotoFrames(document: InvitationDocument, eventType: string, themeImageIds: ReadonlySet<string>): InvitationDocument {
    const isHosts = (image: ImageRef | undefined): image is ImageRef => image?.source === 'media' && !themeImageIds.has(image.mediaId);
    const sections = document.sections.flatMap((section) => {
        const frames = section.elements.filter((element) => element.kind === 'photoFrame');
        if (section.type === 'feedCover' || frames.length === 0) return [section];
        const elements = section.elements.filter((element) => element.kind !== 'photoFrame');
        const own = frames.flatMap(({ photo }) => (isHosts(photo) ? [photo] : []));
        const isThemes = (element: InvitationElement) => element.kind === 'spacer' || (element.kind === 'image' && !isHosts(element.image));
        const heldOnlyFrames = section.type === 'blank' && elements.every(isThemes);
        const kept = heldOnlyFrames ? [] : [{ ...section, elements } as InvitationSection];
        const photos = own.map((photo) => {
            const made = createSection('photo', eventType);
            const { visible, hiddenByTheme, membersOnly } = section;
            const shown = { visible, ...(hiddenByTheme && { hiddenByTheme }), ...(membersOnly && { membersOnly }) };
            return { ...made, ...shown, data: { ...made.data, photo } } as InvitationSection;
        });
        return [...kept, ...photos];
    });
    return { ...document, sections };
}

// The game stands where the design's own page has it: after the nearest section that comes before it there.
function withGame(document: InvitationDocument, eventType: string): InvitationDocument {
    const { sections } = document;
    if (sections.length >= MAX_SECTIONS || sections.some(({ type }) => type === 'game')) return document;
    const names: (DesignSectionName | null)[] = sections.map(designSectionFor);
    const before = DESIGN_SECTIONS.slice(0, DESIGN_SECTIONS.indexOf('game')).findLast((name) => names.includes(name));
    const at = before === undefined ? 0 : names.lastIndexOf(before) + 1;
    return { ...document, sections: sections.toSpliced(at, 0, createSection('game', eventType)) };
}
