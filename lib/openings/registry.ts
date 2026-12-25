import type { OpeningComponent } from '@/lib/openings/opening';
import type { OpeningId } from '@/lib/openings/openings';

// Each opening's code, loaded only for an event that has it.
export const OPENINGS: Record<OpeningId, () => Promise<OpeningComponent>> = {
    envelope: () => import('@/components/openings/EnvelopeOpening').then((module) => module.EnvelopeOpening),
};
