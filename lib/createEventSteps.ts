import type { EventRequestDto, EventTypeConvention, ThemePresetDto } from '@/lib/api/types';
import { eventTypeSlug } from '@/lib/eventTypeSlug';
import type { CreateEventStep } from '@/providers/createEvent/CreateEventFormContext';

// Every step, in order. Details, theme and account are shown only when they apply (wizard only for account).
export const CREATE_EVENT_STEPS: CreateEventStep[] = ['type', 'plan', 'details', 'theme', 'account', 'overview'];

export function parseCreateEventStep(value: string | null): CreateEventStep {
    return CREATE_EVENT_STEPS.find((step) => step === value) ?? 'type';
}

// The step the wizard shows: the one in the link, else the plan step when the link already names an
// enabled event type (occasion pages link with ?type=), else the type step.
export function resolveCreateEventStep(
    stepParam: string | null,
    enabledTypes: readonly EventTypeConvention[],
    requestedSlug: string | null,
): CreateEventStep {
    if (stepParam === null && requestedSlug && enabledTypes.some((type) => eventTypeSlug(type) === requestedSlug)) return 'plan';
    return parseCreateEventStep(stepParam);
}

// The steps the host walks through: details unless the plan asks for nothing there, the theme step only when there
// is something to pick, the account step only in the wizard and only for a guest or an unverified account (it then
// stays for the run).
export function visibleCreateEventSteps(themeStepAvailable: boolean, accountStepShown = false, detailsStepShown = true): CreateEventStep[] {
    return CREATE_EVENT_STEPS.filter(
        (step) => (step !== 'theme' || themeStepAvailable) && (step !== 'account' || accountStepShown) && (step !== 'details' || detailsStepShown),
    );
}

export function stepAfter(step: CreateEventStep, steps: readonly CreateEventStep[]): CreateEventStep | null {
    return steps[steps.indexOf(step) + 1] ?? null;
}

// Back from review steps over the account step once the account no longer needs it, or it would
// send the host straight forward again.
export function stepBefore(step: CreateEventStep, steps: readonly CreateEventStep[], accountDone: boolean): CreateEventStep | null {
    const before = steps.slice(0, Math.max(steps.indexOf(step), 0)).filter((entry) => !(accountDone && entry === 'account'));
    return before.at(-1) ?? null;
}

// The step before or after this one among the shown steps; the same step at either end.
export function adjacentCreateEventStep(steps: readonly CreateEventStep[], step: CreateEventStep, offset: 1 | -1): CreateEventStep {
    return steps[steps.indexOf(step) + offset] ?? step;
}

// The date, place and first session of the event to create. What the plan doesn't ask for isn't sent, whatever was
// typed before switching to it.
export function createEventDetailsRequest(
    asks: { date: boolean; venue: boolean },
    details: { startAt: string; timezone: string; locationName: string; locationAddress: string; mapsUrl: string; initialSessionTitle?: string },
): Pick<EventRequestDto, 'startAt' | 'timezone' | 'locationName' | 'locationAddress' | 'mapsUrl' | 'initialSessionTitle'> {
    if (!asks.date) return {};
    return {
        startAt: new Date(details.startAt).toISOString(),
        timezone: details.timezone,
        ...(asks.venue
            ? {
                  locationName: details.locationName.trim(),
                  locationAddress: details.locationAddress.trim(),
                  mapsUrl: details.mapsUrl.trim() || undefined,
              }
            : {}),
        initialSessionTitle: details.initialSessionTitle,
    };
}

// Whether to offer the theme step: the chosen plan lists the theme module and the type
// has presets. Kept while the list loads so the step doesn't flicker away; a failed
// load skips it (the host can still pick a theme from the draft later).
export function isThemeStepAvailable({
    planHasTheme,
    isLoading,
    presets,
}: {
    planHasTheme: boolean;
    isLoading: boolean;
    presets: ThemePresetDto[] | undefined;
}): boolean {
    return planHasTheme && (isLoading || (presets?.length ?? 0) > 0);
}

// The pick to send: only while it is still among the offered presets (a plan or type
// change can drop it), else no theme.
export function effectiveThemePresetId(presetId: string | null, presets: ThemePresetDto[] | undefined): string | null {
    return presetId && presets?.some((preset) => preset.id === presetId) ? presetId : null;
}

// Every wizard entry carries the id of the run it belongs to, so a run that went
// to checkout can be told apart from a fresh one started later in the same tab.
export const CREATE_EVENT_RUN_PARAM = 'run';

// The event type a link opens the wizard on, as an event type slug (see lib/eventTypeSlug.ts).
export const CREATE_EVENT_TYPE_PARAM = 'type';
// The product a link opens the plan step on (SITE_PRODUCTS). A plan in the same link wins over it.
export const CREATE_EVENT_PRODUCT_PARAM = 'product';
// The plan (its code) and duration (its coverage option id) a link opens the wizard with.
export const CREATE_EVENT_PLAN_PARAM = 'plan';
export const CREATE_EVENT_OPTION_PARAM = 'option';
// A discount code a link opens the wizard with (e.g. an occasion page campaign).
export const CREATE_EVENT_CODE_PARAM = 'code';

// The wizard's event type among the enabled ones: the one picked, else the one the link asked for,
// else WEDDING, else the first. WEDDING while the enabled types haven't loaded.
export function resolveCreateEventType(
    enabledTypes: readonly EventTypeConvention[],
    picked: EventTypeConvention | null,
    requestedSlug: string | null,
): EventTypeConvention {
    return (
        enabledTypes.find((type) => type === picked) ??
        enabledTypes.find((type) => eventTypeSlug(type) === requestedSlug) ??
        enabledTypes.find((type) => type === 'WEDDING') ??
        enabledTypes[0] ??
        'WEDDING'
    );
}

export function newCreateEventRunId(): string {
    return Math.random().toString(36).slice(2, 10);
}

// The draft a run went to checkout with. `returned` is set once the host has
// come back from checkout and been sent to the draft.
type CreateEventCheckout = {
    eventId: string;
    returned: boolean;
    // The host chose to design first: Back opens the invitation, not manage.
    designed: boolean;
};

function createEventCheckoutKey(run: string): string {
    return `storywall.createEventCheckout.${run}`;
}

export function rememberCreateEventCheckout(
    run: string,
    eventId: string,
    { returned = false, designed = false }: Partial<Omit<CreateEventCheckout, 'eventId'>> = {},
): void {
    try {
        const value: CreateEventCheckout = { eventId, returned, designed };
        window.sessionStorage.setItem(createEventCheckoutKey(run), JSON.stringify(value));
    } catch {
        // Storage blocked: Back from checkout falls back to the wizard's own start.
    }
}

export function readCreateEventCheckout(run: string): CreateEventCheckout | null {
    try {
        const value = window.sessionStorage.getItem(createEventCheckoutKey(run));
        if (!value) return null;
        const parsed = JSON.parse(value) as Partial<CreateEventCheckout>;
        return typeof parsed.eventId === 'string'
            ? { eventId: parsed.eventId, returned: parsed.returned === true, designed: parsed.designed === true }
            : null;
    } catch {
        return null;
    }
}

// Takes the host to the first field holding them back that the browser's own check lets through:
// one marked invalid, or a required one with only spaces in it.
export function focusFirstInvalidField(formId: string): void {
    const fields = Array.from(document.getElementById(formId)?.querySelectorAll('input') ?? []);
    const field = fields.find((input) => input.getAttribute('aria-invalid') === 'true' || (input.required && !input.value.trim()));
    if (!field) return;
    field.scrollIntoView({ behavior: 'smooth', block: 'center' });
    field.focus({ preventScroll: true });
}

// Brings the first unticked checkbox in the form into view and focuses it, so a
// host who can't pay yet lands on the box still blocking them.
// With highlight, the box's row also glows briefly once the scroll settles.
export function focusFirstUncheckedBox(formId: string, { highlight = false }: { highlight?: boolean } = {}): void {
    const box = document.getElementById(formId)?.querySelector<HTMLInputElement>('input[type="checkbox"]:not(:checked)');
    if (!box) return;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    box.focus({ preventScroll: true });
    if (highlight) flashRow(box.closest('label') ?? box);
}

const FLASH_DELAY_MS = 350;
const FLASH_DURATION_MS = 1800;

// A brand-tint glow that pulses twice and fades; the shadow pads it past the row's edges.
function flashRow(row: Element): void {
    if (typeof row.animate !== 'function') return;
    const primary = getComputedStyle(row).getPropertyValue('--primary').trim() || '#ff6b6b';
    const on = {
        backgroundColor: `color-mix(in srgb, ${primary} 22%, transparent)`,
        boxShadow: `0 0 0 8px color-mix(in srgb, ${primary} 22%, transparent)`,
    };
    const off = { backgroundColor: 'transparent', boxShadow: '0 0 0 8px transparent' };
    row.animate(
        [on, off, on, off].map((frame) => ({ ...frame, borderRadius: '6px' })),
        {
            duration: FLASH_DURATION_MS,
            delay: FLASH_DELAY_MS,
            easing: 'ease-in-out',
        },
    );
}
