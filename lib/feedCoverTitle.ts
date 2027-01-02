// How a new event's invitation sets its title under the main photo (lib/feedCoverLook.ts).

export type TitleLine = { text: string; joiner: boolean };

const JOINER = '&';

// A couple's title on three lines, as the original designs write it: a name, the "&", a name. The words stay the host's own.
export function titleLines(title: string): TitleLine[] {
    const names = title.split(` ${JOINER} `).map((name) => name.trim());
    if (names.length !== 2 || names.some((name) => !name)) return [{ text: title, joiner: false }];
    return [
        { text: names[0], joiner: false },
        { text: JOINER, joiner: true },
        { text: names[1], joiner: false },
    ];
}

// How wide a letter is at most, against its size, and how much of the page's width the title may take, in percent.
const LETTER_WIDTH = 0.6;
const TITLE_WIDTH = 88;

// The title's size: the theme's, or smaller when its longest word wouldn't fit a narrow page.
export function titleFontSize(title: string, size: number): string {
    const longest = Math.max(1, ...title.split(/\s+/).map((word) => word.length));
    return `min(${size}px, ${(TITLE_WIDTH / (longest * LETTER_WIDTH)).toFixed(1)}cqw)`;
}
