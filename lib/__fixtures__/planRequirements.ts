import type { PlanRequirementsDto } from '@/lib/api/types';

// What the backend sends as a plan's requirements: only posts take guests and need a place; the invitation needs a date too.
export function planRequirementsOf(moduleKeys: readonly string[]): PlanRequirementsDto {
    const takesGuests = moduleKeys.includes('posts');
    return { takesGuests, needsSchedule: takesGuests || moduleKeys.includes('save_my_date'), needsVenue: takesGuests };
}
