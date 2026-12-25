import type { OpeningComponent } from '@/lib/openings/opening';
import type { OpeningId } from '@/lib/openings/openings';

// Each opening's code, loaded only for an event that has it. One with pictures of its own waits for them here too
// (loadPicture), so it never appears half drawn.
export const OPENINGS: Record<OpeningId, () => Promise<OpeningComponent>> = {
    envelope: () => import('@/components/openings/EnvelopeOpening').then((module) => module.EnvelopeOpening),
    doors: () => import('@/components/openings/DoorsOpening').then((module) => module.DoorsOpening),
    bow: () => import('@/components/openings/BowOpening').then((module) => module.BowOpening),
    glass: () => import('@/components/openings/GlassOpening').then((module) => module.GlassOpening),
};
