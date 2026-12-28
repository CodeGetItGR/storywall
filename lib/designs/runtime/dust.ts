// The gold specks that rise over a section (data-burst="dust"). left is in hundredths of its width, size in px. ahead is
// how many seconds of its way up a speck has behind it at the start.
export type Speck = { left: number; size: number; seconds: number; ahead: number };

const COUNT = 20;

// By chance, and still the same on the server and in the browser. With whole numbers only: two browsers don't agree on
// the last digits of a sine.
function chanceOf(name: string): (from: number, to: number) => number {
    let state = [...name].reduce((sum, sign) => Math.imul(sum, 31) + sign.charCodeAt(0), 7);
    return (from, to) => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return Math.round((from + (state / 2 ** 32) * (to - from)) * 10) / 10;
    };
}

// Each section has its own, or two next to each other would show the same specks one over the other.
export function specksOf(section: string): Speck[] {
    const between = chanceOf(section);
    return Array.from({ length: COUNT }, () => ({ left: between(0, 98), size: between(5, 14), seconds: between(9, 19), ahead: between(0, 19) }));
}
