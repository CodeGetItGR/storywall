import { endpoints } from '@/lib/api/endpoints';
import type {
    AdminEventCloseRequestDto,
    AdminEventDetailDto,
    AdminEventModuleConfig,
    AdminEventSummaryDto,
    AdminEventSuspendRequestDto,
    EventStatus,
    GuidelinesRule,
    OperationalCloseReason,
    StatementGround,
} from '@/lib/api/types';
import { isExplanationValid, trimLikeBackend } from '@/lib/guidelinesRules';
import { knownConfigFields, lockedOnKeys } from '@/lib/planModuleConfig';

export const EVENTS_HASH_ROOT = '#events';

export function isEventsHash(hash: string): boolean {
    return hash === EVENTS_HASH_ROOT || hash.startsWith(`${EVENTS_HASH_ROOT}/`);
}

export type EventDetailTab = 'settings' | 'activity';

// `#events/<eventId>` opens that event's settings, `#events/<eventId>/activity` its activity; the bare root is the list.
// The id is URI-encoded, so a slash inside it never splits the hash.
export function parseEventsHash(hash: string): string | null {
    if (!isEventsHash(hash)) return null;
    const [encodedId] = hash.slice(EVENTS_HASH_ROOT.length + 1).split('/');
    if (!encodedId) return null;
    try {
        return decodeURIComponent(encodedId);
    } catch {
        return null;
    }
}

export function parseEventsTab(hash: string): EventDetailTab {
    if (!isEventsHash(hash)) return 'settings';
    return hash.slice(EVENTS_HASH_ROOT.length + 1).split('/')[1] === 'activity' ? 'activity' : 'settings';
}

export function formatEventsHash(eventId: string | null, tab: EventDetailTab = 'settings'): string {
    if (!eventId) return EVENTS_HASH_ROOT;
    const base = `${EVENTS_HASH_ROOT}/${encodeURIComponent(eventId)}`;
    return tab === 'activity' ? `${base}/activity` : base;
}

export const EVENT_STATUSES: EventStatus[] = ['ACTIVE', 'DRAFT'];
export const OPERATIONAL_CLOSE_REASONS: OperationalCloseReason[] = ['HOST_REQUEST', 'DUPLICATE', 'PAYMENT_ISSUE', 'OTHER'];

// The server refuses longer values with 400.
export const EVENT_QUERY_MAX_LENGTH = 200;
export const PLAN_CODE_MAX_LENGTH = 50;
export const GRANT_REASON_MAX_LENGTH = 500;
export const NOTE_MAX_LENGTH = 2000;
export const MAX_EXTRA_MEMBER_SLOTS = 100_000;
export const MAX_CONFIG_EXTRA = 10_000;
export const EVENTS_PAGE_SIZE = 50;

// Where an event stands for an admin: closed wins over suspended, which wins over deleted.
export type AdminEventState = 'CLOSED' | 'SUSPENDED' | 'DELETED' | EventStatus;

export function adminEventState(event: Pick<AdminEventSummaryDto, 'status' | 'suspendedAt' | 'closedAt' | 'deletedAt'>): AdminEventState {
    if (event.closedAt) return 'CLOSED';
    if (event.suspendedAt) return 'SUSPENDED';
    if (event.deletedAt) return 'DELETED';
    return event.status;
}

export function adminEventDetailState(event: AdminEventDetailDto): AdminEventState {
    return adminEventState({
        status: event.status,
        suspendedAt: event.suspension?.suspendedAt ?? null,
        closedAt: event.suspension?.closedAt ?? null,
        deletedAt: event.deletedAt,
    });
}

// '' is "any" for the selects; the restriction select maps onto the server's suspended/closed flags.
export type EventRestrictionFilter = '' | 'SUSPENDED' | 'NOT_SUSPENDED' | 'CLOSED';

export type AdminEventFilters = {
    status: EventStatus | null;
    planCode: string;
    restriction: EventRestrictionFilter;
    includeDeleted: boolean;
    hostUserId: string | null;
    q: string;
};

export const EMPTY_EVENT_FILTERS: AdminEventFilters = {
    status: null,
    planCode: '',
    restriction: '',
    includeDeleted: false,
    hostUserId: null,
    q: '',
};

export function hasEventFilters(filters: AdminEventFilters): boolean {
    return (Object.keys(EMPTY_EVENT_FILTERS) as (keyof AdminEventFilters)[]).some((key) => filters[key] !== EMPTY_EVENT_FILTERS[key]);
}

export function adminEventsPath(filters: AdminEventFilters, page: number, size: number): string {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (filters.status) params.set('status', filters.status);
    const planCode = filters.planCode.trim();
    if (planCode) params.set('planCode', planCode);
    if (filters.restriction === 'SUSPENDED') params.set('suspended', 'true');
    if (filters.restriction === 'NOT_SUSPENDED') params.set('suspended', 'false');
    if (filters.restriction === 'CLOSED') params.set('closed', 'true');
    if (filters.includeDeleted) params.set('includeDeleted', 'true');
    if (filters.hostUserId) params.set('hostUserId', filters.hostUserId);
    const q = filters.q.trim();
    if (q) params.set('q', q);
    return `${endpoints.admin.events.list}?${params.toString()}`;
}

// Storage is entered in GB, as the plans are shown (1 GB = 1024³ bytes, as formatBytes reads it).
const BYTES_PER_GB = 1024 ** 3;
// The server's ceiling: 10 TiB.
export const MAX_GRANTED_STORAGE_BYTES = 10 * 1024 ** 4;

export function bytesToGb(bytes: number): number {
    return Math.round((bytes / BYTES_PER_GB) * 100) / 100;
}

// The free storage in the unit it is typed in, so 0 reads "0 GB" rather than "0 B".
export function formatGb(bytes: number, locale: string): string {
    return `${bytesToGb(bytes).toLocaleString(locale)} GB`;
}

// null for anything the server would refuse: not a number, negative, or over 10 TiB.
export function gbToBytes(value: string): number | null {
    const text = value.trim().replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(text)) return null;
    const bytes = Math.round(Number(text) * BYTES_PER_GB);
    return bytes <= MAX_GRANTED_STORAGE_BYTES ? bytes : null;
}

// null for anything but a whole number from 0 to the server's ceiling.
export function parseMemberSlots(value: string): number | null {
    const text = value.trim();
    if (!/^\d+$/.test(text)) return null;
    const slots = Number(text);
    return slots <= MAX_EXTRA_MEMBER_SLOTS ? slots : null;
}

export function isGrantReasonValid(reason: string): boolean {
    const length = reason.trim().length;
    return length > 0 && length <= GRANT_REASON_MAX_LENGTH;
}

// The limit a storage grant would leave: null when the plan is unlimited.
export function storageLimitWithGrant(usage: AdminEventDetailDto['usage'], grantedBytes: number): number | null {
    if (usage.planStorageBytes === null) return null;
    return usage.planStorageBytes + usage.purchasedExtraStorageBytes + grantedBytes;
}

// The server refuses a lower grant that would leave the event holding more than its limit (5154).
export function isStorageGrantBelowUsage(usage: AdminEventDetailDto['usage'], grantedBytes: number): boolean {
    const limit = storageLimitWithGrant(usage, grantedBytes);
    return limit !== null && grantedBytes < usage.grantedStorageBytes && usage.storageBytes > limit;
}

export function memberLimitWithSlots(usage: AdminEventDetailDto['usage'], slots: number): number | null {
    return usage.planMaxMembers === null ? null : usage.planMaxMembers + slots;
}

export type CloseKind = 'POLICY' | 'OPERATIONAL';

export type RestrictionDraft = {
    ground: StatementGround | null;
    rule: GuidelinesRule | null;
    operationalReason: OperationalCloseReason | null;
    explanation: string;
    note: string;
};

export const EMPTY_RESTRICTION_DRAFT: RestrictionDraft = {
    ground: 'GUIDELINES_BREACH',
    rule: null,
    operationalReason: null,
    explanation: '',
    note: '',
};

function noteOrNull(note: string): string | null {
    const text = note.trim();
    return text ? text : null;
}

export function suspendRequest(draft: RestrictionDraft): AdminEventSuspendRequestDto | null {
    if (!draft.ground || !draft.rule || !isExplanationValid(draft.explanation)) return null;
    return { ground: draft.ground, rule: draft.rule, explanation: trimLikeBackend(draft.explanation), note: noteOrNull(draft.note) };
}

// Exactly one kind of reason goes out, as the server requires (3039 otherwise).
export function closeRequest(kind: CloseKind, draft: RestrictionDraft): AdminEventCloseRequestDto | null {
    if (!isExplanationValid(draft.explanation)) return null;
    const explanation = trimLikeBackend(draft.explanation);
    const note = noteOrNull(draft.note);
    if (kind === 'POLICY') {
        if (!draft.ground || !draft.rule) return null;
        return { ground: draft.ground, rule: draft.rule, operationalReason: null, explanation, note };
    }
    if (!draft.operationalReason) return null;
    return { ground: null, rule: null, operationalReason: draft.operationalReason, explanation, note };
}

export type EventModuleRow = AdminEventDetailDto['modules'][number] & {
    grant: AdminEventDetailDto['moduleGrants'][number] | null;
    configs: AdminEventModuleConfig[];
    // The settings that count as on whatever `configs` says.
    lockedOnKeys: string[];
};

// Each module with the admin grant behind it, if any. A grant can sit under a plan or bought
// unlock that already covers the module (the source names the first that applies), so it is
// looked up by key rather than read off the source.
// A module's settings come in the plan grid's order; a setting without a control there goes last.
function byFieldOrder(moduleKey: string) {
    const order = knownConfigFields(moduleKey).map((field) => field.key);
    const rank = (key: string) => (order.includes(key) ? order.indexOf(key) : order.length);
    return (a: AdminEventModuleConfig, b: AdminEventModuleConfig) => rank(a.configKey) - rank(b.configKey);
}

export function eventModuleRows(event: Pick<AdminEventDetailDto, 'modules' | 'moduleGrants' | 'moduleConfigs'>): EventModuleRow[] {
    const grants = new Map(event.moduleGrants.map((grant) => [grant.moduleKey, grant]));
    const held = event.modules.filter((module) => module.source !== 'NONE').map((module) => module.moduleKey);
    return event.modules.map((module) => ({
        ...module,
        grant: grants.get(module.moduleKey) ?? null,
        configs: event.moduleConfigs.filter((config) => config.moduleKey === module.moduleKey).sort(byFieldOrder(module.moduleKey)),
        lockedOnKeys: held.includes(module.moduleKey) ? lockedOnKeys(module.moduleKey, held) : [],
    }));
}

export function findModuleConfig(event: Pick<AdminEventDetailDto, 'moduleConfigs'>, moduleKey: string, configKey: string): AdminEventModuleConfig | null {
    return event.moduleConfigs.find((config) => config.moduleKey === moduleKey && config.configKey === configKey) ?? null;
}

// A whole extra from 0 to MAX_CONFIG_EXTRA, as the server takes it.
export function parseConfigExtra(value: string): number | null {
    const text = value.trim();
    if (!/^\d+$/.test(text)) return null;
    const extra = Number(text);
    return extra <= MAX_CONFIG_EXTRA ? extra : null;
}

// The cap an extra would leave: null while the plan's is unlimited, which an extra can't change.
export function capWithExtra(planValue: AdminEventModuleConfig['planValue'], extra: number): number | null {
    return typeof planValue === 'number' ? planValue + extra : null;
}

// A flag follows the plan until an admin sets it on or off.
export type FlagChoice = 'PLAN' | 'ON' | 'OFF';

export function flagChoice(config: AdminEventModuleConfig): FlagChoice {
    if (config.override?.enabled === true) return 'ON';
    if (config.override?.enabled === false) return 'OFF';
    return 'PLAN';
}

// A value follows the plan until an admin sets it for the event.
export type ValueChoice = 'PLAN' | 'SET';

export function valueChoice(config: AdminEventModuleConfig): ValueChoice {
    return (config.override?.value ?? null) !== null ? 'SET' : 'PLAN';
}

// What saving the drawer does: set an override, put the plan's value back, or nothing at all.
// An extra of 0 and "follow the plan" both mean the plan's value. A value of undefined is one
// the drawer can't save yet.
export type ModuleConfigChange =
    | { kind: 'set'; extra: number | null; enabled: boolean | null; value: number | string[] | null }
    | { kind: 'reset' }
    | null;

export function moduleConfigChange(
    config: AdminEventModuleConfig,
    input: { extra: number } | { choice: FlagChoice } | { valueChoice: ValueChoice; value: unknown },
): ModuleConfigChange {
    const followsPlan = 'extra' in input ? input.extra === 0 : 'choice' in input ? input.choice === 'PLAN' : input.valueChoice === 'PLAN';
    if (followsPlan) return config.override ? { kind: 'reset' } : null;
    if ('extra' in input) return config.override?.extra === input.extra ? null : { kind: 'set', extra: input.extra, enabled: null, value: null };
    if ('choice' in input) {
        const enabled = input.choice === 'ON';
        return config.override?.enabled === enabled ? null : { kind: 'set', extra: null, enabled, value: null };
    }
    if (input.value === undefined) return null;
    const value = input.value as number | string[];
    return JSON.stringify(config.override?.value ?? null) === JSON.stringify(value) ? null : { kind: 'set', extra: null, enabled: null, value };
}

// Whether the event has the module through its plan, a bought unlock or an admin grant. A setting
// saved for a module it doesn't have turns the module on for this event (the server adds a grant).
export function eventHasModule(event: Pick<AdminEventDetailDto, 'modules'>, moduleKey: string): boolean {
    return event.modules.some((module) => module.moduleKey === moduleKey && module.source !== 'NONE');
}

// Used over limit as a 0–1 share for the meters; 0 when the limit is unlimited.
export function usageRatio(used: number, limit: number | null): number {
    if (limit === null || limit <= 0) return 0;
    return used / limit;
}
