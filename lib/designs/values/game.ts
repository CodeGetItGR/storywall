import type { DesignGame } from '@/hooks/useDesignGame';
import type { DesignNode, DesignWords } from '@/lib/designs/format';
import type { DesignedSection, DesignText, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';

const SECONDS = 20;

function playArea(node: DesignNode | undefined): DesignNode | undefined {
    if (!node || node.marks?.game !== undefined) return node;
    for (const child of node.children ?? []) {
        const area = playArea(child);
        if (area) return area;
    }
}

// What a design says about its game: how long it lasts, and how many looks its balloons have.
export function gameOptions(section: DesignNode | undefined): { seconds: number; looks: number } {
    const { marks, children = [] } = playArea(section) ?? {};
    return { seconds: Number(marks?.seconds) || SECONDS, looks: children.length };
}

const withNumber = (text: DesignText | undefined, number: number) => (text?.shown ?? '').replaceAll('{n}', String(number));

// The numbers of a game, and what the design says at its end. secondsLeft: the app's name for the clock, with {n} in it.
export function gameValues(
    { state, score, seconds, best, isRecord }: Pick<DesignGame, 'state' | 'score' | 'seconds' | 'best' | 'isRecord'>,
    words: Record<string, DesignWords>,
    lang: 'el' | 'en',
    secondsLeft: string,
    section?: DesignedSection,
): DesignValues {
    const own = ownTexts(words, lang, section);
    const record = best > 0 ? withNumber((isRecord && own.newRecord) || own.record, best) : '';
    const result = withNumber(score === 1 ? own.resultOne : own.result, score);
    const texts = {
        ...own,
        score: { shown: String(score) },
        // The word beside the number, if the design has one
        ...(own.scoreWord && { scoreWord: (score === 1 && own.scoreWordOne) || own.scoreWord }),
        seconds: { shown: String(seconds), timer: withNumber({ shown: secondsLeft }, seconds) },
        result: { shown: state === 'over' ? [result, record].filter(Boolean).join(' ') : '' },
        record: { shown: record },
    };
    return { texts, items: [], flags: state === 'playing' ? ['playing'] : [] };
}
