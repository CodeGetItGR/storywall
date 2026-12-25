import type { Size } from '@/lib/openings/opening';

// How wide a letter is and how tall a line is, for one pixel of size. The invitation's fonts run from narrow scripts to
// wide capitals: this is on the wide side, so a title never leaves its place.
const LETTER = 0.56;
export const TITLE_LINE = 1.08;
const SMALLEST = 14;

const longestWord = (line: string) => Math.max(...line.split(/\s+/).map((word) => word.length));

// The biggest size, up to `biggest`, at which the lines fit the box.
export function titleSize(lines: readonly string[], biggest: number, box: Size): number {
    for (let size = Math.floor(biggest); size > SMALLEST; size -= 1) {
        const letter = size * LETTER;
        const wordsFit = lines.every((line) => longestWord(line) * letter <= box.width);
        const rows = lines.reduce((sum, line) => sum + Math.ceil((line.length * letter) / box.width), 0);
        if (wordsFit && rows * size * TITLE_LINE <= box.height) return size;
    }
    return SMALLEST;
}
