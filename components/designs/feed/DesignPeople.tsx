import { DesignSection } from '@/components/designs/DesignSection';
import type { SavedDrawing } from '@/components/designs/feed/feedDrawing';
import { photoPlace } from '@/lib/designs/photoPlace';
import { type PeopleSection, peopleValues } from '@/lib/designs/values/people';

// The parents, the godparents, the couple or the best men, with their photos where the design has a place for them.
export function DesignPeople({ section, base, words, ctx, isHost }: SavedDrawing<PeopleSection['type']>) {
    const values = peopleValues(section, words, base.lang, isHost, ({ photo, name }, path) =>
        photoPlace(ctx, { photo, alt: name.trim() || ctx.labels.photoAlt, sectionId: section.id, path }),
    );
    return <DesignSection {...base} values={values} />;
}
