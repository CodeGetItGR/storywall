// How many lines a grid style can come to. Safari lays every one of them out, so one huge number is a page an iPhone never
// finishes. That number can also stand behind a variable or come out of a sum: every value the design gives the variable is
// put in, and the sum is worked out, from the least to the most it can be.

type Range = {
    low: number;
    high: number;
    // A variable that holds a sum without calc(). "1 + 1" times ten is eleven.
    open?: boolean;
};
// The same text can mean two things: "1/5" is a fifth in calc(), and two lines anywhere else.
type Read = { inSum: Range; outside: Range };

// A length or a word is no number of lines.
const NOTHING: Range = { low: 0, high: 0 };
const ENDLESS: Range = { low: -Infinity, high: Infinity };
const same = (low: number, high: number): Read => ({ inSum: { low, high }, outside: { low, high } });
// What the app sets. The two whole numbers count as 5 whatever the event has: 24 rows for each item are fine, and a number
// that is multiplied by itself over and over isn't.
const BY_APP = new Map([
    ['--i', same(0, 5)],
    ['--count', same(1, 5)],
    ['--x', same(0, 1)],
    ['--y', same(0, 1)],
    ['--dz-vh', same(0, 0)],
    ['--dz-vw', same(0, 0)],
]);
// A style with a variable that nobody sets doesn't count, whatever else it says.
const UNSET = same(1, 1);

// The name before a bracket. The longest that counts is "clamp".
const BEFORE = /[a-z-]{0,20}$/i;
const SUM = /^(calc|min|max|clamp|abs|)$/i;
// "#3" stands for brackets that have been read. Any other is a colour, and no number of lines.
const PARTS = /[*/,]|[+-](?=\s)|#(\d+)|([+-]?(?:\d*\.)?\d+(?:e[+-]?\d+)?)([a-z%]*)|[a-z_-][\w-]*/gi;

const sizeOf = ({ low, high }: Range) => Math.max(Math.abs(low), Math.abs(high));
const widest = (one: Range, two: Range): Range => ({
    low: Math.min(one.low, two.low),
    high: Math.max(one.high, two.high),
    open: one.open || two.open,
});
const either = (one: Read, two: Read): Read => ({ inSum: widest(one.inSum, two.inSum), outside: widest(one.outside, two.outside) });
const plus = (one: Range, two: Range): Range => ({ low: one.low + two.low, high: one.high + two.high });

function times(one: Range, two: Range): Range {
    if (one.open || two.open) return ENDLESS;
    // Nothing times endless is a length: calc(infinity*1px).
    const all = [one.low, one.high].flatMap((left) => [left * two.low || 0, left * two.high || 0]);
    return { low: Math.min(...all), high: Math.max(...all) };
}
// A length is nothing, so one divided by another is endless too.
const dividedBy = (one: Range, two: Range): Range =>
    two.open || (two.low <= 0 && two.high >= 0) ? ENDLESS : times(one, { low: 1 / two.high, high: 1 / two.low });

function rangeOf(word: string, number: string | undefined, unit: string | undefined): Range {
    if (number) return unit ? NOTHING : { low: Number(number), high: Number(number) };
    if (/^-?infinity$/i.test(word)) return ENDLESS;
    return /^-?(e|pi)$/i.test(word) ? { low: -4, high: 4 } : NOTHING;
}

// A text whose brackets have been read, as a sum or as several with commas between them, as in max().
function workOut(text: string, brackets: readonly Read[]): Range {
    const sums: Range[][] = [[]];
    let sign = '';
    let hasSign = false;
    for (const [word, at, number, unit] of text.matchAll(PARTS)) {
        if (/^[*/,+-]$/.test(word)) {
            if (word === ',') sums.push([]);
            sign = word;
            hasSign = true;
            continue;
        }
        const terms = sums[sums.length - 1];
        const range = at ? (brackets[Number(at)]?.inSum ?? NOTHING) : rangeOf(word, number, unit);
        const before = (sign === '*' || sign === '/') && terms.pop();
        if (before) terms.push(sign === '*' ? times(before, range) : dividedBy(before, range));
        else terms.push(sign === '-' ? times(range, { low: -1, high: -1 }) : range);
        sign = '';
    }
    const all = sums.map((terms) => (terms.length === 1 ? terms[0] : terms.reduce(plus, NOTHING)));
    return { ...all.reduce(widest), open: hasSign || sums[0].length > 1 || sums[0][0]?.open };
}
// Outside a sum every number is lines of its own.
function addUp(text: string, brackets: readonly Read[]): Range {
    const sizes = [...text.matchAll(PARTS)].map(([word, at, number, unit]) =>
        sizeOf(at ? (brackets[Number(at)]?.outside ?? NOTHING) : rangeOf(word, number, unit)),
    );
    return { low: 0, high: sizes.reduce((sum, size) => sum + size, 0) };
}
const readBoth = (text: string, brackets: readonly Read[]): Read => ({ inSum: workOut(text, brackets), outside: addUp(text, brackets) });

// variables: every value the design gives each of its own.
export function lineCounter(variables: ReadonlyMap<string, readonly string[]> = new Map()): (value: string) => number {
    const known = new Map<string, Read>();

    const readVariable = (name: string): Read => {
        const before = known.get(name);
        if (before) return before;
        // One that holds itself through others grows with every element inside another.
        known.set(name, { inSum: ENDLESS, outside: ENDLESS });
        const all = (variables.get(name) ?? []).map(read);
        const own = BY_APP.get(name);
        if (own) all.push(own);
        const found = all.length ? all.reduce(either) : UNSET;
        known.set(name, found);
        return found;
    };

    const readBrackets = (name: string, inside: string, brackets: readonly Read[]): Read => {
        if (/^var$/i.test(name)) {
            const [variable, ...fallback] = inside.split(',');
            const found = readVariable(variable.trim());
            return fallback.length ? either(found, readBoth(fallback.join(), brackets)) : found;
        }
        if (/^tan$/i.test(name)) return { inSum: ENDLESS, outside: ENDLESS };
        if (/^(sin|cos)$/i.test(name)) return same(-1, 1);
        const range = SUM.test(name) ? workOut(inside, brackets) : addUp(inside, brackets);
        return /^abs$/i.test(name) ? same(0, sizeOf(range)) : same(range.low, range.high);
    };

    // From the inside out, in a loop: a style can hold two thousand brackets in each other.
    function read(value: string): Read {
        const brackets: Read[] = [];
        let text = value.replace(/"[^"]*"|'[^']*'/g, ' ');
        for (let end = text.indexOf(')'); end > 0; end = text.indexOf(')')) {
            const start = text.lastIndexOf('(', end);
            if (start < 0) break;
            const name = text.slice(0, start).match(BEFORE)![0];
            brackets.push(readBrackets(name, text.slice(start + 1, end), brackets));
            text = `${text.slice(0, start - name.length)} #${brackets.length - 1} ${text.slice(end + 1)}`;
        }
        return readBoth(text, brackets);
    }

    return (value) => read(value).outside.high;
}
