import type { EventFieldSource } from '@/lib/invitation/eventLinks';
import { updateListItem } from '@/lib/invitation/listEdits';
import type { DocumentRecipe } from '@/lib/invitation/sectionSettings';
import { type LocationMapKey, setLocationMap } from '@/lib/invitation/sectionSettingsEdits';

// Where a link button's one link lives (KAN-326). Its label is the button's own text, in the invitation's language.
export type LinkButtonField =
    { kind: 'stay'; sectionId: string; itemId: string; field: 'website' | 'mapUrl' } | { kind: 'place'; sectionId: string; field: LocationMapKey };

export type LinkButtonTarget =
    | (LinkButtonField & { value: string; label: string })
    // The feed's Places: the event's place, changed on the event (KAN-293).
    | { kind: 'eventPlace'; source: EventFieldSource; otherSession?: true; label: string };

export function saveLinkButton(target: LinkButtonField, value: string): DocumentRecipe {
    if (target.kind === 'place') return setLocationMap(target.sectionId, target.field, value);
    return updateListItem(target.sectionId, 'stays', target.itemId, target.field === 'website' ? { website: value } : { mapUrl: value });
}

// A map link gets the sheet's map hint under it.
export function isMapField(target: LinkButtonField): boolean {
    return target.kind === 'place' || target.field === 'mapUrl';
}
