import type { PlanTierResponseDto } from '@/lib/api/types';
import { setupConfig } from '@/lib/invitationSetup/config';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';

// What a plan needs to publish an invitation designed without an event. Publish and the landing pages' prices both ask here.
export const TRIAL_PLAN_MODULES = [SAVE_MY_DATE_MODULE_KEY, 'schedule', 'rsvp'] as const;
// The ceremony and the reception.
const RECEPTION_SECTIONS = 2;

function hasReceptionRoom({ eventTypeKey, moduleConfigs }: PlanTierResponseDto): boolean {
    if (!setupConfig(eventTypeKey ?? '')?.receptionTime) return true;
    const max = (moduleConfigs?.schedule as { maxSections?: unknown } | undefined)?.maxSections;
    return typeof max !== 'number' || max >= RECEPTION_SECTIONS;
}

// The plans an invitation can be published on: with the invitation, its schedule and RSVP, and room for the reception.
export function trialPlans(plans: readonly PlanTierResponseDto[]): PlanTierResponseDto[] {
    return plans.filter((plan) => TRIAL_PLAN_MODULES.every((key) => plan.moduleKeys.includes(key)) && hasReceptionRoom(plan));
}
