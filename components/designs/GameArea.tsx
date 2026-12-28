import type { CSSProperties, ReactNode, Ref } from 'react';

import { useGameArea } from '@/hooks/useGameArea';
import type { DesignTag, DrawingTag } from '@/lib/designs/contract';

type GameAreaProps = Parameters<typeof useGameArea>[0] & {
    tag: Exclude<DesignTag, DrawingTag>;
    className: string;
    style: CSSProperties;
    attributes: Record<string, string | undefined>;
    // The balloons in the air
    children: ReactNode;
};

// Where a game is played, on the design's own element.
export function GameArea({ tag, className, style, attributes, children, ...played }: GameAreaProps) {
    const { area, toSay, ...handlers } = useGameArea(played);
    const Tag = tag as 'div';
    const isPlaying = played.game?.state === 'playing';
    return (
        <Tag
            ref={area as Ref<HTMLDivElement>}
            className={className}
            style={style}
            {...attributes}
            data-playing={isPlaying ? '' : undefined}
            {...handlers}
        >
            {/* Read aloud at the end. The design's own text isn't there before, and a screen reader wouldn't hear of it. */}
            <span role="status" className="dz_sr">
                {toSay}
            </span>
            {children}
        </Tag>
    );
}
