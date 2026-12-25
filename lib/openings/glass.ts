import { isWide, type OpeningTap, type Size } from '@/lib/openings/opening';
import { START_MOVES, type Timeline } from '@/lib/openings/timeline';

// The initials' drawing (100 by 100, see Mark) and the hint's top, in pixels of the screen.
export type GlassLayout = { screen: Size; mark: number; hint: number };

export function glassLayout(screen: Size): GlassLayout {
    const { width: W, height: H } = screen;
    const unit = isWide(screen) ? 1 : Math.min(1.5, Math.max(0.8, W / 390));
    return { screen, mark: 292 * unit, hint: H / 2 + 74 * unit };
}

const CORNERS = 96;

// Everything but a circle: the frosted layer, with the hole the guest looks through. A polygon of the same number of
// points at every size, which every browser can move smoothly.
export function glassWithHole({ width, height }: Size, { x, y }: OpeningTap, radius: number): string {
    const circle = Array.from({ length: CORNERS + 1 }, (_, index) => {
        const angle = (index / CORNERS) * Math.PI * 2;
        return `${(x + radius * Math.cos(angle)).toFixed(1)}px ${(y + radius * Math.sin(angle)).toFixed(1)}px`;
    });
    return `polygon(evenodd, 0px 0px, ${width}px 0px, ${width}px ${height}px, 0px ${height}px, 0px 0px, ${circle.join(', ')}, 0px 0px)`;
}

// The glass clears from the spot the guest tapped to the farthest corner. Nothing fades the whole of it: the blur would
// go with the first frame.
export function glassTimeline({ screen }: GlassLayout, tap: OpeningTap): Timeline {
    const farthest = Math.hypot(Math.max(tap.x, screen.width - tap.x), Math.max(tap.y, screen.height - tap.y));
    return {
        moves: [
            ...START_MOVES,
            { part: 'mark', frames: [{ opacity: 1 }, { opacity: 0 }], duration: 420, delay: 0, easing: 'ease-out' },
            {
                part: 'glass',
                // A little further than the corner, for the polygon's flat sides.
                frames: [{ clipPath: glassWithHole(screen, tap, 0) }, { clipPath: glassWithHole(screen, tap, farthest * 1.01) }],
                duration: 1500,
                delay: 120,
                easing: 'cubic-bezier(.5,0,.2,1)',
            },
        ],
        fade: { delay: 1620, duration: 0 },
    };
}
