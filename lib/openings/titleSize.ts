import type { Size } from '@/lib/openings/opening';

// How wide a small letter, a capital and a space are, and how tall a line is, for one pixel of size. Measured in a browser
// in the invitation's fonts, small letters go up to 0.6 and capitals up to 0.73: these are a little over, so a title never
// leaves its place.
const LETTER = 0.62;
const CAPITAL = 0.74;
const SPACE = 0.3;
export const TITLE_LINE = 1.08;
const SMALLEST = 14;

const widthOf = (word: string) => Array.from(word).reduce((sum, letter) => sum + (letter === letter.toLocaleLowerCase('el') ? LETTER : CAPITAL), 0);

// The pieces a browser can wrap a line into: its words, and both halves of a double name, as it also breaks after a
// hyphen or a dash before a letter.
const wordsOf = (line: string) => line.replace(/([-–])(?=\p{L})/gu, '$1 ').split(/\s+/);

// How many rows a line takes when its words wrap; the words and the width are for one pixel of size.
function rowsOf(words: readonly number[], width: number): number {
    let rows = 1;
    let used = 0;
    for (const word of words) {
        const next = used === 0 ? word : used + SPACE + word;
        const wraps = used > 0 && next > width;
        if (wraps) rows += 1;
        used = wraps ? word : next;
    }
    return rows;
}

// The biggest size, up to `biggest`, at which every word fits the box's width and all the rows its height.
export function titleSize(lines: readonly string[], biggest: number, box: Size): number {
    const words = lines.map((line) => wordsOf(line).map(widthOf));
    const widest = Math.max(...words.flat());
    for (let size = Math.floor(biggest); size > SMALLEST; size -= 1) {
        const width = box.width / size;
        const rows = words.reduce((sum, line) => sum + rowsOf(line, width), 0);
        if (widest <= width && rows * size * TITLE_LINE <= box.height) return size;
    }
    return SMALLEST;
}
