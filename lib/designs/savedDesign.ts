import { designSectionFor } from '@/lib/designs/sectionFor';
import type { InvitationSection } from '@/lib/invitation/sections';

// A design as an event's saved invitation brings it, not read yet. Reading it takes the whole format (readFeedDesign), and
// a page with a painted theme shouldn't load that. The feed itself needs only what is below.
export type SavedDesign = { slug: string; pack: unknown; urls: Readonly<Record<string, string>> };

const partOf = (value: unknown, key: string): unknown =>
    typeof value === 'object' && value !== null && Object.hasOwn(value, key) ? (value as Record<string, unknown>)[key] : undefined;

// The colour around the design: the row over its cover, and the page where it ends.
export function designPageColor({ pack }: SavedDesign): string | undefined {
    const color = partOf(partOf(pack, 'colors'), 'page');
    return typeof color === 'string' ? color : undefined;
}

export const hasDesignCurtain = ({ pack }: SavedDesign): boolean => partOf(pack, 'opening') !== undefined;

// The design has a sheet for what it has no look for: the app's own drawing stands on it.
export const hasDesignPlain = ({ pack }: SavedDesign): boolean => partOf(partOf(pack, 'sections'), 'plain') !== undefined;

export const hasDesignGame = ({ pack }: SavedDesign): boolean => partOf(partOf(pack, 'sections'), 'game') !== undefined;

// The design has a look of its own for a saved section. The app draws any other.
export function designDraws({ pack }: SavedDesign, section: Pick<InvitationSection, 'type' | 'data'>): boolean {
    const name = designSectionFor(section);
    return name !== null && partOf(partOf(pack, 'sections'), name) !== undefined;
}
