import { type DesignPack, designPackSchema, designStyles } from '@/lib/designs/format';

// A design as a page draws it: its pack, and where each of its pictures is.
export type FeedDesign = { slug: string; pack: DesignPack; urls: Readonly<Record<string, string>> };

const variablesIn = (value: string) => [...value.matchAll(/--[\w-]+/g)].map(([name]) => name);

// The pictures a design cuts shapes with, straight or through variables of its own.
export function maskedPictures(pack: DesignPack): string[] {
    const styles = designStyles(pack);
    const used = new Set<string>();
    const waiting = styles.filter(([property]) => property.includes('mask')).flatMap(([, value]) => variablesIn(value));
    while (waiting.length) {
        const name = waiting.pop()!;
        if (used.has(name)) continue;
        used.add(name);
        for (const [property, value] of styles) if (property === name) waiting.push(...variablesIn(value));
    }
    return Object.entries(pack.pictures)
        .filter(([, { number }]) => used.has(`--p${number}`))
        .map(([id]) => id);
}

// The server's answer as a page draws it, or null when this version of the app can't. A browser refuses a mask from
// another address than the page's own, so those come through ours.
export function readFeedDesign(slug: string, pack: unknown, urls: Readonly<Record<string, string>>): FeedDesign | null {
    const read = designPackSchema.safeParse(pack);
    if (!read.success) return null;
    const own = maskedPictures(read.data).map((id) => [id, `/api/design-pictures/${slug}/${id}`] as const);
    return { slug, pack: read.data, urls: { ...urls, ...Object.fromEntries(own) } };
}
