import { bytesToGb } from '@/lib/adminEvents';
import type { PriceField, PriceTableRefusalDto, TypedPricesDto } from '@/lib/api/types';
import { hundredthsToTyped, parseTypedHundredths, parseTypedWhole } from '@/lib/typedAmount';

// The numbers typed for one event type, top to bottom. The last five are Social Feed's.
export const PRICE_FORM_KEYS = ['invitation', 'qr', 'storage', 'from', 'first', 'every', 'add', 'to'] as const;
export type PriceFormKey = (typeof PRICE_FORM_KEYS)[number];
export type PriceForm = Record<PriceFormKey, string>;
export type PriceFormKind = 'money' | 'guests' | 'gb';

export const PRICE_FORM_KINDS: Record<PriceFormKey, PriceFormKind> = {
    invitation: 'money',
    qr: 'money',
    storage: 'gb',
    from: 'guests',
    first: 'money',
    every: 'guests',
    add: 'money',
    to: 'guests',
};

export const MAX_GUESTS = 1_000_000;
// The most the server takes for one price.
const MAX_AMOUNT_MINOR = 1_000_000;
const BYTES_PER_GB = 1024 ** 3;
const MAX_STORAGE_BYTES = 2 ** 44;

export type PriceFormValues = Record<PriceFormKey, number | null>;

export function priceFormValues({ invitationAmountMinor, qrAmountMinor, storageBytes, feed }: TypedPricesDto): PriceFormValues {
    return {
        invitation: invitationAmountMinor,
        qr: qrAmountMinor,
        storage: storageBytes,
        from: feed.from,
        first: feed.firstAmountMinor,
        every: feed.every,
        add: feed.addAmountMinor,
        to: feed.to,
    };
}

function pricesOf({ invitation, qr, storage, from, first, every, add, to }: PriceFormValues): TypedPricesDto {
    return {
        invitationAmountMinor: invitation,
        qrAmountMinor: qr,
        storageBytes: storage,
        feed: { from, firstAmountMinor: first, every, addAmountMinor: add, to },
    };
}

// A price, a photo space or guests as they stand in their field.
function typedValue(kind: PriceFormKind, value: number | null, locale: string): string {
    if (value === null) return '';
    if (kind === 'guests') return String(value);
    return hundredthsToTyped(kind === 'gb' ? Math.round(bytesToGb(value) * 100) : value, locale);
}

function mapKeys<T>(value: (key: PriceFormKey) => T): Record<PriceFormKey, T> {
    return Object.fromEntries(PRICE_FORM_KEYS.map((key) => [key, value(key)])) as Record<PriceFormKey, T>;
}

export function priceForm(prices: TypedPricesDto, locale: string): PriceForm {
    const values = priceFormValues(prices);
    return mapKeys((key) => typedValue(PRICE_FORM_KINDS[key], values[key], locale));
}

// Null: not a number this field can hold.
function readValue(kind: PriceFormKind, typed: string): number | null {
    const number = kind === 'guests' ? parseTypedWhole(typed) : parseTypedHundredths(typed);
    if (number === null) return null;
    const value = kind === 'gb' ? Math.round((number / 100) * BYTES_PER_GB) : number;
    const max = kind === 'gb' ? MAX_STORAGE_BYTES : kind === 'guests' ? MAX_GUESTS : MAX_AMOUNT_MINOR;
    return value > 0 && value <= max ? value : null;
}

export type ReadPriceForm = {
    // Null while something can't be read.
    prices: TypedPricesDto | null;
    unreadable: PriceFormKey[];
};

// What the server is asked to review or save. `saved`: the prices the form was filled with. A field rounds to two decimals,
// so one that still says what it said keeps its exact number.
export function readPriceForm(form: PriceForm, saved: TypedPricesDto, locale: string): ReadPriceForm {
    const before = priceForm(saved, locale);
    const savedValues = priceFormValues(saved);
    const unreadable: PriceFormKey[] = [];
    const values = mapKeys((key) => {
        if (form[key] === before[key]) return savedValues[key];
        if (!form[key].trim()) return null;
        const value = readValue(PRICE_FORM_KINDS[key], form[key]);
        if (value === null) unreadable.push(key);
        return value;
    });
    return { prices: unreadable.length > 0 ? null : pricesOf(values), unreadable };
}

export function isPriceFormChanged(form: PriceForm, saved: TypedPricesDto, locale: string): boolean {
    const before = priceForm(saved, locale);
    return PRICE_FORM_KEYS.some((key) => form[key].trim() !== before[key]);
}

export function hasPrices(prices: TypedPricesDto): boolean {
    return Object.values(priceFormValues(prices)).some((value) => value !== null);
}

// The form on newer prices: what was typed stays, and everything else is what they say, so saving doesn't take back
// somebody else's change.
export function rebasePriceForm(form: PriceForm, before: TypedPricesDto, after: TypedPricesDto, locale: string): PriceForm {
    const [old, now] = [priceForm(before, locale), priceForm(after, locale)];
    return mapKeys((key) => (form[key] !== old[key] ? form[key] : now[key]));
}

// The field a range or a refusal is about. Null for the shared numbers.
export function formKeyOf(field: PriceField): PriceFormKey | null {
    const keys: Partial<Record<PriceField, PriceFormKey>> = {
        INVITATION: 'invitation',
        QR: 'qr',
        STORAGE: 'storage',
        FEED_FIRST: 'first',
        FEED_STEP: 'add',
        FEED_TO: 'to',
    };
    return keys[field] ?? null;
}

const PARTS: Partial<Record<PriceField, PriceFormKey[]>> = {
    STORAGE: ['storage'],
    FEED_FIRST: ['from', 'first'],
    FEED_STEP: ['every', 'add'],
    FEED_TO: ['to'],
};

// Fields to fill in before anything can be worked out.
export function missingKeys(values: PriceFormValues, { field }: Pick<PriceTableRefusalDto, 'field'>): PriceFormKey[] {
    return ((field && PARTS[field]) ?? []).filter((key) => values[key] === null);
}
