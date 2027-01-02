import type { CSSProperties, ReactNode } from 'react';

import type { EventTypeConvention } from '@/lib/api/types';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import type { InvitationDocument } from '@/lib/invitation/document';
import { photoPlaceStyle, startPhotoPlace, TILE_START_Y } from '@/lib/invitation/fieldPhotoPlace';
import { type PhotoFieldSlot, photoFieldSlot } from '@/lib/invitation/photoSlots';
import { type RenderContext, resolveImage } from '@/lib/invitation/render';
import type { Graduate, InvitationSection } from '@/lib/invitation/sections';

// A Graduation event's graduates live on the feed's cover block, where they replace the
// banner (KAN-306). Spec: docs/superpowers/specs/2026-11-29-graduates-top-design.md.

const GRADUATES_PATH = 'graduates.';

// The text styles kept under the graduates list, and the rest.
function splitGraduateStyles(textStyles: InvitationSection['textStyles']) {
    const graduates: InvitationSection['textStyles'] = {};
    const rest: InvitationSection['textStyles'] = {};
    for (const [path, style] of Object.entries(textStyles)) {
        if (path.startsWith(GRADUATES_PATH)) graduates[path] = style;
        else rest[path] = style;
    }
    return { graduates, rest };
}

// A layout saved before KAN-306 keeps the list on the Graduates section. While the cover
// has none, the list and its text styles move to the cover. Returns the same document
// when nothing moves.
export function moveSectionGraduatesToCover(document: InvitationDocument): InvitationDocument {
    const cover = document.sections.find((section) => section.type === 'feedCover');
    const old = document.sections.find((section) => section.type === 'graduates');
    if (cover?.type !== 'feedCover' || old?.type !== 'graduates') return document;
    if (!old.data.graduates || cover.data.graduates) return document;

    const { graduates: list, ...data } = old.data;
    const styles = splitGraduateStyles(old.textStyles);
    const movedCover: InvitationSection = {
        ...cover,
        data: { ...cover.data, graduates: list },
        textStyles: { ...cover.textStyles, ...styles.graduates },
    };
    const keptSection: InvitationSection = { ...old, data, textStyles: styles.rest };
    return {
        ...document,
        sections: document.sections.map((section) => (section === cover ? movedCover : section === old ? keptSection : section)),
    };
}

const NO_GRADUATES: readonly Graduate[] = [];

// How many tiles each row of the graduates top holds. Up to three share one row; more take as
// few rows of three as they need, with rows of two at the edges to even them out (or one in the
// middle, when an odd number of rows has a single row of two).
export function graduateRows(count: number): number[] {
    const n = Math.max(0, Math.floor(count));
    if (n === 0) return [];
    if (n <= 3) return [n];
    const rowCount = Math.ceil(n / 3);
    const twos = rowCount * 3 - n;
    const rows = Array.from({ length: rowCount }, () => 3);
    if (twos === 2) {
        rows[0] = 2;
        rows[rowCount - 1] = 2;
    } else if (twos === 1) {
        rows[rowCount % 2 === 1 ? (rowCount - 1) / 2 : 0] = 2;
    }
    return rows;
}

// The graduates top's rows: the list split as graduateRows says, in order.
export function graduatesInRows<T>(graduates: readonly T[]): T[][] {
    let start = 0;
    return graduateRows(graduates.length).map((length) => {
        const row = graduates.slice(start, start + length);
        start += length;
        return row;
    });
}

// How a row of the graduates top looks, by how many tiles it holds and how many rows there are. Heights at phone
// width, ×1.25 from sm: one graduate keeps the banner's shape but at least 300px; a lone row of two or three is
// 300px; with several rows, rows of two are 200px and rows of three 175px. Names are 18px, 15px in rows of three.
export type GraduateRowLook = {
    height: string;
    // Where the name sits in the tile.
    text: string;
    nameSize: number;
};

export function graduateRowLook(rowLength: number, rowCount: number): GraduateRowLook {
    const trio = rowLength >= 3;
    const height =
        rowCount === 1
            ? rowLength === 1
                ? 'aspect-16/11 min-h-[300px] sm:min-h-[375px]'
                : 'h-[300px] sm:h-[375px]'
            : trio
              ? 'h-[175px] sm:h-[219px]'
              : 'h-[200px] sm:h-[250px]';
    return {
        height,
        text: [trio ? 'pl-2 pr-1.5' : 'px-3', rowCount === 1 ? 'pb-4' : 'pb-2.5'].join(' '),
        nameSize: trio ? 15 : 18,
    };
}

// The letters of a name's longest word that fit a tile's width at full size, at phone width. A longer word
// shrinks the name so it wraps only between words, never inside one.
const FITTING_LETTERS: Record<number, number> = { 1: 32, 2: 16, 3: 12 };
const SMALLEST_NAME_SIZE = 11;

export function graduateNameSize(name: string, rowLength: number): number {
    const size = graduateRowLook(rowLength, 2).nameSize;
    const longest = Math.max(0, ...name.split(/[\s-]+/).map((word) => Array.from(word).length));
    const fitting = FITTING_LETTERS[Math.min(3, Math.max(1, rowLength))];
    if (longest <= fitting) return size;
    return Math.max(SMALLEST_NAME_SIZE, Math.floor((size * fitting) / longest));
}

// What the graduates top needs to draw a photo: the layout's media and theme (a photo can be a theme asset) and the
// fixed labels, for the alt of a photo with no name yet.
export type GraduatePhotoContext = Pick<RenderContext, 'theme' | 'media' | 'labels'>;

// A graduate's photo on the top: its URL (none without a photo), its alt, the graduate's name, and where the host moved it.
export function graduateTilePhoto(graduate: Graduate, ctx: GraduatePhotoContext): { src: string | undefined; alt: string; style?: CSSProperties } {
    return {
        src: resolveImage(graduate.photo, ctx),
        alt: graduate.name.trim() || ctx.labels.photoAlt,
        style: photoPlaceStyle(graduate.photoPlace),
    };
}

// The first letters of a graduate's first and last names, for a tile without a photo.
export function graduateInitials(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return '';
    const first = (word: string) => Array.from(word)[0] ?? '';
    const letters = words.length === 1 ? first(words[0]) : first(words[0]) + first(words[words.length - 1]);
    return letters.toLocaleUpperCase('el');
}

// The cover's graduates that draw something (a name or a photo), in order. Edit mode keeps the blank ones too
// (withBlanks): a graduate just added waits there for its photo, and its name from the settings.
export function coverGraduates(cover: InvitationSection | undefined, { withBlanks = false }: { withBlanks?: boolean } = {}): readonly Graduate[] {
    if (cover?.type !== 'feedCover' || !cover.data.graduates) return NO_GRADUATES;
    if (withBlanks) return cover.data.graduates;
    return cover.data.graduates.filter((graduate) => graduate.name.trim() !== '' || graduate.photo !== undefined);
}

// Whether the graduates take the banner's place: a Graduation event with at least one.
export function showsGraduatesTop(eventType: EventTypeConvention | null | undefined, graduates: readonly Graduate[]): boolean {
    return eventType === 'GRADUATION' && graduates.length > 0;
}

// The render context of a feed: its Graduates cards read the cover's list.
export function withGraduates<C extends RenderContext>(ctx: C, cover: InvitationSection | undefined): C {
    return { ...ctx, graduates: coverGraduates(cover) };
}

// What takes the top of the feed's cover block: the graduates, the host's tile that adds the first one, or the banner
// (every other event type, and guests until there is a graduate).
export type CoverTopKind = 'graduates' | 'addGraduate' | 'banner';

export function coverTopKind(eventType: EventTypeConvention | null | undefined, graduates: readonly Graduate[], canAdd: boolean): CoverTopKind {
    if (showsGraduatesTop(eventType, graduates)) return 'graduates';
    return eventType === 'GRADUATION' && canAdd ? 'addGraduate' : 'banner';
}

// In edit mode the feed's own blocks take no taps, but a Graduation event's cover holds the graduates' photo tools
// and the first graduate's add.
export function coverTakesEditTaps(section: InvitationSection, eventType: EventTypeConvention | null | undefined): boolean {
    return section.type === 'feedCover' && eventType === 'GRADUATION';
}

// Where a graduate's photo on the top is kept: its field on the cover block.
export function graduatePhotoSlot(coverId: string, graduateId: string): PhotoFieldSlot {
    return photoFieldSlot(coverId, `${GRADUATES_PATH}${graduateId}.photo`);
}

// Edit mode wraps a graduate's photo on the top (or its empty place) in the photo tools. src: the photo's URL.
export type GraduatePhotoTool = (graduate: Graduate, photo: ReactNode, src: string | undefined) => ReactNode;

// Moves and zooms a graduate's photo on the top, where the tools can.
export function graduateMoveTool(tools: CanvasTools | undefined, slot: PhotoFieldSlot, graduate: Graduate, src: string | undefined): ReactNode {
    return src && tools?.fieldPhoto?.({ slot, src, place: graduate.photoPlace ?? startPhotoPlace(slot.path, TILE_START_Y) });
}

// The round buttons under a Graduation event's top (KAN-306): the Graduates sheet's with two or more graduates (one
// has the degree and university under the photo already), and the gift list's. A lone button sits in the middle of
// the date and place row; two sit on a centred line under it.
export type GraduatesRowButton = 'graduates' | 'gift';

export function graduatesRowButtons(graduateCount: number, gift: boolean): { middle: GraduatesRowButton[]; below: GraduatesRowButton[] } {
    const buttons: GraduatesRowButton[] = [...(graduateCount > 1 ? (['graduates'] as const) : []), ...(gift ? (['gift'] as const) : [])];
    return buttons.length > 1 ? { middle: [], below: buttons } : { middle: buttons, below: [] };
}
