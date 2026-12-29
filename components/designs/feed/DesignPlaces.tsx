import { DesignSection } from '@/components/designs/DesignSection';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import { LinkPart } from '@/components/designs/parts/LinkPart';
import type { DesignParts } from '@/components/designs/parts/parts';
import { placesValues } from '@/lib/designs/values/places';

// A card for each place of the event, with a map button where there is a map. Without any, only the host who edits sees
// the section.
export function DesignPlaces({ base, words, ctx, isEditing }: FeedDrawing) {
    const places = ctx.eventDetails?.places ?? [];
    if (!places.length && !isEditing) return null;
    const map: DesignParts['map'] = (item) => {
        const place = places.find(({ key }) => key === item?.id);
        return place?.mapUrl ? <LinkPart href={place.mapUrl} label={ctx.labels.map} place={place.name || place.address} /> : null;
    };
    return <DesignSection {...base} values={placesValues(places, words, base.lang, base.section)} parts={{ map }} />;
}
