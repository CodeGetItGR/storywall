// An empty text's hint never breaks inside a word (KAN-330). When its longest word is wider than the room the text has,
// the hint is drawn smaller so that word fits on one line: this is the scale for its size, 1 when it fits.
export function hintFitScale(longestWord: number, room: number): number {
    if (longestWord <= 0 || room <= 0 || longestWord <= room) return 1;
    // Floored, and a hair under, so rounding never pushes the last letter onto a line of its own.
    return Math.max(0.5, Math.floor((room / longestWord) * 0.98 * 100) / 100);
}

// The hint's words, as the text's style draws them.
export function hintWords(hint: string, textTransform: string): string[] {
    const shown = textTransform === 'uppercase' ? hint.toUpperCase() : textTransform === 'lowercase' ? hint.toLowerCase() : hint;
    return shown.split(/\s+/).filter(Boolean);
}
