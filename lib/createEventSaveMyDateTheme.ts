import type { EventModuleResponseDto, EventResponseDto } from '@/lib/api/types';
import type { OfferedSections } from '@/lib/feedAddList';
import type { StarterEvent } from '@/lib/feedStarterSections';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';

// The wizard's Theme step offers the event type's Save my date themes (KAN-345) to a plan with Save my date, on production
// too: SAVE_MY_DATE_LAUNCHED hides only the standalone product. The old one-page form keeps the wall presets.
export function usesSaveMyDateThemes({
    isWizard,
    plan,
}: {
    isWizard: boolean;
    plan: { moduleKeys: readonly string[] } | null | undefined;
}): boolean {
    return isWizard && (plan?.moduleKeys.includes(SAVE_MY_DATE_MODULE_KEY) ?? false);
}

// Shown while the catalogue loads, then only with a theme to pick.
export function isSaveMyDateThemeStepAvailable({ uses, isLoading, count }: { uses: boolean; isLoading: boolean; count: number }): boolean {
    return uses && (isLoading || count > 0);
}

// The host's pick while it is listed, else the first theme in the admins' order; null with none.
export function pickedSaveMyDateTheme(picked: string | null, slugs: readonly string[]): string | null {
    return picked && slugs.includes(picked) ? picked : (slugs[0] ?? null);
}

// The draft as its feed will start once paid: an unpaid draft's modules aren't available yet, so the plan's stand in.
export function planStarterEvent(
    event: Pick<EventResponseDto, 'id' | 'eventType' | 'createdAt'>,
    moduleKeys: readonly string[],
    offered: OfferedSections = null,
): StarterEvent {
    const modules = moduleKeys.map(
        (moduleKey): EventModuleResponseDto => ({
            id: `${event.id}-${moduleKey}`,
            eventId: event.id,
            moduleKey,
            isEnabled: true,
            configuration: null,
            createdAt: event.createdAt,
            isAvailable: true,
        }),
    );
    return { eventType: event.eventType, createdAt: event.createdAt, modules, offered };
}
