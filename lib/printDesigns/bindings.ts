import type { GraduateBinding, PhotoSource, PrintDesignDocument, PrintGraduate, PrintItem } from '@/lib/printDesigns/document';

// What a design shows that is not stored on its items (spec §6.1).
export type ResolveContext = { title: string; year: string };

type WithGraduates = Pick<PrintDesignDocument, 'graduates'>;
type TextContent = Extract<PrintItem, { type: 'text' }>['content'];

export function tickedGraduates(doc: WithGraduates): PrintGraduate[] {
    return doc.graduates.filter((g) => g.ticked);
}

// `eachIndex`: the sticker copy's place on the sheet.
export function graduateFor(doc: WithGraduates, binding: GraduateBinding, eachIndex = 0): PrintGraduate | undefined {
    if (binding.graduateId) return doc.graduates.find((g) => g.id === binding.graduateId && g.ticked);
    const ticked = tickedGraduates(doc);
    if (binding.slot === 'each') return ticked.length ? ticked[eachIndex % ticked.length] : undefined;
    return ticked[binding.slot];
}

export function resolveText(doc: WithGraduates, content: TextContent, ctx: ResolveContext, eachIndex = 0): string | null {
    if (typeof content === 'string') return content;
    if (content.bind === 'title') return ctx.title;
    const graduate = graduateFor(doc, content, eachIndex);
    if (!graduate) return null;
    if (content.field === 'year') return ctx.year;
    if (content.field === 'photo') return null;
    return graduate[content.field];
}

export function resolvePhoto(doc: WithGraduates, source: PhotoSource | GraduateBinding | null, eachIndex = 0): PhotoSource | null {
    if (!source) return null;
    if (!('bind' in source)) return source;
    return graduateFor(doc, source, eachIndex)?.photo ?? null;
}

const bindingOf = (item: PrintItem): GraduateBinding | null => {
    if (item.type === 'text' && typeof item.content !== 'string' && item.content.bind === 'graduate') return item.content;
    if (item.type === 'photo' && item.source && 'bind' in item.source) return item.source;
    return null;
};

export function itemBinding(item: PrintItem): GraduateBinding | null {
    return bindingOf(item);
}

// Bound to a graduate who is not on the design: not drawn, listed as unused in Layers.
export function isItemUnused(doc: WithGraduates, item: PrintItem, eachIndex = 0): boolean {
    const binding = bindingOf(item);
    return binding !== null && graduateFor(doc, binding, eachIndex) === undefined;
}

// Edits the design's copy of the graduate (immer draft or plain object), never the event's list.
export function setBoundText(doc: WithGraduates, binding: GraduateBinding, value: string, eachIndex = 0): void {
    if (binding.field === 'photo' || binding.field === 'year') return;
    const graduate = graduateFor(doc, binding, eachIndex);
    if (graduate) graduate[binding.field] = value;
}

export function photoKey(source: PhotoSource): string {
    if (source.kind === 'print') return `print:${source.printPhotoId}`;
    if (source.kind === 'media') return `media:${source.mediaId}`;
    const ref = source.ref;
    // ImageRef (lib/invitation/primitives.ts): media and event photos by mediaId, theme assets by assetId.
    return `invitation:${ref.source}:${ref.source === 'theme' ? ref.assetId : ref.mediaId}`;
}
