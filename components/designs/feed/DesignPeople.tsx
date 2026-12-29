import { DesignSection } from '@/components/designs/DesignSection';
import type { SavedDrawing } from '@/components/designs/feed/feedDrawing';
import { photoPlace } from '@/lib/designs/photoPlace';
import { peopleValues } from '@/lib/designs/values/people';

// The parents or the godparents, with their photos where the design has a place for them.
export function DesignPeople({ section, base, words, ctx, isEditing }: SavedDrawing<'parentsPhoto' | 'godparents'>) {
    const values = peopleValues(section, words, base.lang, isEditing, ({ photo, name }, path) =>
        photoPlace(ctx, { photo, alt: name.trim() || ctx.labels.photoAlt, sectionId: section.id, path }),
    );
    return <DesignSection {...base} values={values} />;
}
