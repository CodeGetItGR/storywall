import type { DesignSectionName } from '@/lib/designs/contract';
import type { DesignNode } from '@/lib/designs/format';
import type { DesignPhoto } from '@/lib/designs/values/types';
import { photoFieldSlot } from '@/lib/invitation/photoSlots';
import type { ImageRef } from '@/lib/invitation/primitives';
import { type RenderContext, resolveImage } from '@/lib/invitation/render';

// One of the host's photos in a design: what guests see of it, and the buttons that add, change and delete it while the
// host edits, as on any other theme.

type SavedPhoto = {
    photo: ImageRef | undefined;
    alt: string;
    // Where it is saved.
    sectionId: string;
    path: string;
    imageY?: number;
};

// Undefined: there is no photo, and nobody here can add one.
export function photoPlace(ctx: Pick<RenderContext, 'media' | 'theme' | 'canvasTools'>, saved: SavedPhoto): DesignPhoto | undefined {
    const { photo, alt, sectionId, path, imageY } = saved;
    const url = resolveImage(photo, ctx);
    const { photo: camera, photoArt, personPhoto } = ctx.canvasTools ?? {};
    if (!camera) return url === undefined ? undefined : { url, alt, imageY };
    const slot = photoFieldSlot(sectionId, path);
    const hasPhoto = url !== undefined;
    const buttons = camera(slot, hasPhoto);
    const small = photoArt?.(slot);
    return {
        url,
        alt,
        imageY,
        tools: personPhoto?.(slot, hasPhoto, buttons) ?? buttons,
        artTools: !hasPhoto && small ? (personPhoto?.(slot, false, small) ?? small) : undefined,
    };
}

type Test = (one: DesignNode) => boolean;
// The first that passes, in the order of the page. Nothing is looked for in what `skip` names.
const find = (node: DesignNode, test: Test, skip?: Test): DesignNode | undefined => {
    if (test(node)) return node;
    if (skip?.(node)) return undefined;
    for (const child of node.children ?? []) {
        const found = find(child, test, skip);
        if (found) return found;
    }
    return undefined;
};
const isPhoto: Test = ({ marks }) => marks?.photo !== undefined;

// What the small camera can stand in: a box that isn't a button or a picture itself, nor one that something of the event or
// the app fills.
const BOXES: readonly string[] = ['div', 'span', 'figure', 'li'];
const FILLED = ['text', 'app', 'photo', 'each', 'game'] as const;
const isArt: Test = ({ tag, marks = {} }) =>
    marks.unless === 'photo' && marks.if === undefined && BOXES.includes(tag) && FILLED.every((mark) => marks[mark] === undefined);
// It may not be there while the photo is missing: something else is asked too.
const isUnsure: Test = ({ marks = {} }) => marks.if !== undefined || (marks.unless !== undefined && marks.unless !== 'photo');

// What a design draws where there is no photo (data-unless), one for each look of a list. While the host edits, a camera
// stands on it, so they see what their guests see. Empty when a photo's place has none beside it: then the camera is in the
// empty place itself.
export function photoArtIn(section: DesignNode, name: DesignSectionName): readonly DesignNode[] {
    if (name === 'photos') return [];
    const looks = find(section, ({ marks }) => marks?.each !== undefined)?.children;
    const all = (looks ?? [section]).filter((look) => find(look, isPhoto));
    const art = all.map((look) => find(look, isArt, isUnsure));
    return art.every((one) => one !== undefined) ? art : [];
}

// Whether the host's camera would stand in it, on a photo or on what is drawn without one.
export const takesPhoto = (node: DesignNode, art: readonly DesignNode[] = []): boolean =>
    find(node, (one) => isPhoto(one) || art.includes(one)) !== undefined;
