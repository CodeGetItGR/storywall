import { type ComponentProps, useMemo } from 'react';

import { DesignSection } from '@/components/designs/DesignSection';
import { GameStart } from '@/components/designs/parts/GameStart';
import type { DesignParts } from '@/components/designs/parts/parts';
import { useDesignGame } from '@/hooks/useDesignGame';
import type { DesignWords } from '@/lib/designs/format';
import { gameOptions, gameValues } from '@/lib/designs/values/game';

type GameSectionProps = Omit<ComponentProps<typeof DesignSection>, 'values' | 'parts' | 'game'> & {
    // The design's own words for the section.
    words: Record<string, DesignWords>;
    // Whose record it is
    eventId: string;
    still: boolean;
    // The app's name for the clock, with {n} in it.
    secondsLeft: string;
};

// The game of a design. It has a clock of its own, so only this section is drawn again while one runs.
export function GameSection({ words, eventId, still, secondsLeft, ...section }: GameSectionProps) {
    const { pack, lang } = section;
    const options = useMemo(() => gameOptions(pack.sections.game), [pack]);
    const game = useDesignGame({ ...options, still, eventId });
    const values = gameValues(game, words, lang, secondsLeft, section.section);
    const { start, again } = values.texts;
    const label = (game.state === 'over' ? again : start)?.shown ?? '';
    const parts: DesignParts = {
        'game-start': () => game.state !== 'playing' && <GameStart label={label} isOff={game.isResting} onStart={game.start} />,
    };
    return <DesignSection {...section} values={values} parts={parts} game={game} />;
}
