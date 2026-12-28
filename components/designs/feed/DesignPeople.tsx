import { DesignSection } from '@/components/designs/DesignSection';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import { peopleValues } from '@/lib/designs/values/people';
import type { ImageRef } from '@/lib/invitation/primitives';
import { resolveImage } from '@/lib/invitation/render';

// The parents or the godparents, with their photos where the design has a place for them.
export function DesignPeople({ section, base, words, ctx, isEditing }: FeedDrawing<'parentsPhoto' | 'godparents'>) {
    const photoOf = (photo: ImageRef | undefined, name: string) => {
        const url = resolveImage(photo, ctx);
        return url === undefined ? undefined : { url, alt: name.trim() || ctx.labels.photoAlt };
    };
    return <DesignSection {...base} values={peopleValues(section, words, base.lang, isEditing, photoOf)} />;
}
