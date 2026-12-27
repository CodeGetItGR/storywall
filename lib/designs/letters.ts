// A word of a text, letter by letter. first: how many letters of the text come before it.
export type LetteredWord = { letters: string[]; first: number };

// A word keeps the hyphen it ends in: a line may break after that, as in any text.
const WORDS = /\s+|-*[^\s-]+-*|-+/g;

// What a reader sees as one letter, which can be several signs: an accent of its own, an emoji of a family.
function lettersOf(word: string): string[] {
    if (!Intl.Segmenter) return Array.from(word);
    return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(word), ({ segment }) => segment);
}

// A text as its words, and the spaces and line breaks between them as they are.
export function wordsOf(text: string): (LetteredWord | string)[] {
    let first = 0;
    return (text.match(WORDS) ?? []).map((part) => {
        if (!part.trim()) return part;
        const word = { letters: lettersOf(part), first };
        first += word.letters.length;
        return word;
    });
}
