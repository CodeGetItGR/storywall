import { isWide, type Size } from '@/lib/openings/opening';
import { START_MOVES, type Timeline } from '@/lib/openings/timeline';

type Panel = { x: number; y: number; width: number; height: number; arched: boolean };

// Where the two doors' panels, the seal and the hint are, in pixels of the screen.
export type DoorsLayout = { wide: boolean; screen: Size; half: number; seal: number; panels: { left: Panel[]; right: Panel[] }; hint: number };

export function doorsLayout(screen: Size): DoorsLayout {
    const { width: W, height: H } = screen;
    const wide = isWide(screen);
    const half = W / 2;
    const unit = wide ? 1 : Math.min(1.5, Math.max(0.8, W / 390));
    const margin = (wide ? 34 : 20) * unit;
    // On a phone held sideways the seal makes room for the panels.
    const seal = Math.min((wide ? 120 : 112) * unit, H * 0.24);
    const width = half - margin * 1.7;
    const top = margin * 1.3;
    const gap = seal * 0.62;
    const tall = H / 2 - gap - top;
    const panels = (door: number): Panel[] => [
        { x: door + margin * 0.85, y: top, width, height: tall, arched: true },
        { x: door + margin * 0.85, y: H / 2 + gap, width, height: tall, arched: false },
    ];
    return { wide, screen, half, seal, panels: { left: panels(0), right: panels(half) }, hint: H - 54 - margin * 0.6 };
}

// The outline of a panel, this far in from its edge.
export function panelPath({ x, y, width, height, arched }: Panel, inset: number): string {
    const left = x + inset;
    const right = x + width - inset;
    const top = y + inset;
    const bottom = y + height - inset;
    if (!arched) return `M${left} ${bottom}V${top}H${right}V${bottom}Z`;
    const middle = x + width / 2;
    const shoulder = top + Math.min(width * 0.31, height * 0.4);
    return `M${left} ${bottom}V${shoulder}Q${left} ${top} ${middle} ${top}Q${right} ${top} ${right} ${shoulder}V${bottom}Z`;
}

// How far the viewer stands from each door (DoorsOpening).
export const DOOR_PERSPECTIVE = 1600;

const SWING = { duration: 1700, delay: 260, easing: 'cubic-bezier(.5,0,.15,1)' };

// The doors swing open, the light behind them fades into the invitation.
export function doorsTimeline({ half }: DoorsLayout): Timeline {
    // A door is edge-on at 90 degrees plus the angle its half of the screen is seen at, so a wide screen needs more of a turn
    // to be left clear.
    const turn = Math.max(104, 94 + (Math.atan(half / DOOR_PERSPECTIVE) * 180) / Math.PI);
    return {
        moves: [
            ...START_MOVES,
            { part: 'light', frames: [{ opacity: 1 }, { opacity: 0 }], duration: 1100, delay: 760, easing: 'ease-out' },
            { part: 'doorLeft', frames: [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${turn}deg)` }], ...SWING },
            { part: 'doorRight', frames: [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${-turn}deg)` }], ...SWING },
        ],
        fade: { delay: 1960, duration: 160 },
    };
}
