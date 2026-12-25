// What an opening writes: the event's title, and the couple's initials on the seal.

export type SealMark = { kind: 'initials'; first: string; second: string } | { kind: 'heart' } | { kind: 'star' };

type TwoNames = { first: string; joiner: string; second: string };

const JOINED = /^(.+?)(?:\s*([&+])\s*|\s+(και|and)\s+)(.+)$/iu;
// "Wedding & baptism" isn't a couple.
const NOT_NAMES = new Set(['γάμος', 'γάμου', 'βάπτιση', 'βάφτιση', 'wedding', 'baptism', 'christening']);
const HEART_TYPES = new Set(['WEDDING', 'BAPTISM', 'BABY_SHOWER', 'GENDER_REVEAL']);

const wordsOf = (text: string) => text.split(/\s+/);

function isName(text: string): boolean {
    return /^[\p{L}\p{M}'’.\- ]+$/u.test(text) && !wordsOf(text).some((word) => NOT_NAMES.has(word.toLocaleLowerCase('el')));
}

// The two names of a title that is only that: both sides names, both with or both without a surname. Null for any other
// title, as "Μαρίας & Γιώργου" with a word before them.
export function twoNames(title: string): TwoNames | null {
    const match = JOINED.exec(title.trim());
    if (!match) return null;
    const [, first, sign, word, second] = match;
    if (!isName(first) || !isName(second) || wordsOf(first).length !== wordsOf(second).length || JOINED.test(second)) return null;
    return { first, joiner: sign ?? word, second };
}

function initial(name: string): string {
    const plain = name.normalize('NFD').replace(/\p{M}/gu, '');
    return (/\p{L}/u.exec(plain)?.[0] ?? '').toLocaleUpperCase('el');
}

export function sealMark(title: string, eventType: string | null | undefined): SealMark {
    const names = twoNames(title);
    if (names) return { kind: 'initials', first: initial(names.first), second: initial(names.second) };
    return { kind: HEART_TYPES.has(eventType ?? '') ? 'heart' : 'star' };
}

// The lines the title is written in: a couple's names one over the other, or the title as it is.
export function titleLines(title: string, stacked: boolean): string[] {
    const names = stacked ? twoNames(title) : null;
    return names ? [names.first, names.joiner, names.second] : [title.trim()];
}
