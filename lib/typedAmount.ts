// Digits with Greek or English marks: 1.234,50 and 1,234.50 are the same amount.
const PLAIN = /^\d+$/;
const GROUPED = /^[1-9]\d{0,2}(?:([., ])\d{3})(?:\1\d{3})*$/;

function wholePart(text: string): string | null {
    if (PLAIN.test(text)) return text;
    return GROUPED.test(text) ? text.replace(/[., ]/g, '') : null;
}

// An amount typed by hand, in hundredths (cents). A mark followed by one or two digits is the decimal one, and by three
// it groups thousands. Null for anything else: a wrong guess would be a price a hundred times too big or small.
export function parseTypedHundredths(typed: string): number | null {
    const text = typed
        .replace(/[\u00a0\u202f]/g, ' ')
        .replace('€', '')
        .trim();
    const decimal = /^(.+)([.,])(\d{1,2})$/.exec(text);
    // The decimal mark can't also be the one that groups thousands.
    const whole = wholePart(decimal ? decimal[1] : text);
    if (whole === null || (decimal && decimal[1].includes(decimal[2]))) return null;
    const hundredths = Number(whole) * 100 + (decimal ? Number(decimal[3].padEnd(2, '0')) : 0);
    return Number.isSafeInteger(hundredths) ? hundredths : null;
}

// A whole number typed by hand, such as 1.000 guests.
export function parseTypedWhole(typed: string): number | null {
    const whole = wholePart(typed.replace(/[\u00a0\u202f]/g, ' ').trim());
    return whole === null || !Number.isSafeInteger(Number(whole)) ? null : Number(whole);
}

// The same amount for a field: no thousands marks, and no decimals when there are none.
export function hundredthsToTyped(hundredths: number, locale: string): string {
    const whole = Math.trunc(hundredths / 100);
    const rest = hundredths % 100;
    return rest === 0 ? String(whole) : `${whole}${locale === 'el' ? ',' : '.'}${String(rest).padStart(2, '0')}`;
}
