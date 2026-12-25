import { isWide, type Size } from '@/lib/openings/opening';
import { EASE_MOVE, START_MOVES, type Timeline } from '@/lib/openings/timeline';

type Box = Size & { left: number; top: number };

// Where everything in the envelope is, in pixels of the screen.
export type EnvelopeLayout = {
    wide: boolean;
    screen: Size;
    envelope: Box;
    // How far down the envelope the flap reaches, the pocket's V dips, and its lower fold rises to.
    flap: number;
    dip: number;
    apex: number;
    // The seal's middle, down from the envelope's top.
    seal: { size: number; top: number };
    // The title's middle, down from the envelope's top.
    title: Size & { size: number; top: number };
    // The hint's top on the screen.
    hint: number;
    card: {
        // The middle of the invitation's title on the full screen: the card grows from it.
        origin: number;
        // The card is the invitation's top made small: this small, and cut to this box.
        scale: number;
        cut: { left: number; right: number; top: number; bottom: number };
        radius: number;
        border: number;
        // The middle of the card inside the envelope, and pulled out of it.
        rest: number;
        out: number;
    };
};

const PHONE = { flap: 0.5, dip: 0.46, apex: 0.43, seen: 0.56, rise: 0.24, title: 0.735 };
const COMPUTER = { flap: 0.44, dip: 0.4, apex: 0.37, seen: 0.86, rise: 0.62, title: 0.755 };

// Where the invitation's title is drawn on the card, down the screen.
const TITLE_AT = 0.44;

export function envelopeLayout(screen: Size): EnvelopeLayout {
    const { width: W, height: H } = screen;
    const wide = isWide(screen);
    const shape = wide ? COMPUTER : PHONE;
    // A phone is the envelope; a computer shows an upright one a little under the middle, with room for its open flap.
    const height = wide ? H * 0.6 : H;
    const width = wide ? height / 1.36 : W;
    const envelope = { left: (W - width) / 2, top: wide ? H * 0.3 : 0, width, height };
    // One pixel of the design, drawn on a 390px phone and on a 372px envelope. By a phone's height too: held sideways, a
    // seal that grew with the width alone would cover the title.
    const unit = wide ? height / 372 : Math.min(1.5, W / 390, H / 640);
    const seal = (wide ? 84 : 104) * unit;

    const origin = Math.round(H * TITLE_AT);
    const cardWidth = width * (wide ? 0.88 : 0.82);
    const scale = wide ? 0.6 : cardWidth / W;
    const halfHeight = (height * shape.seen) / scale / 2;
    const halfWidth = Math.min(W / 2, cardWidth / scale / 2);
    const rest = envelope.top + height * (wide ? 0.03 + shape.seen / 2 : 0.66);

    return {
        wide,
        screen,
        envelope,
        flap: height * shape.flap,
        dip: height * shape.dip,
        apex: height * shape.apex,
        seal: { size: seal, top: height * shape.flap - seal * 0.12 },
        title: { size: (wide ? 32 : 44) * unit, top: height * shape.title, width: width * 0.88, height: height * (wide ? 0.3 : 0.24) },
        // A phone held sideways has little room under the envelope.
        hint: wide ? Math.min(envelope.top + height + 26, H - 36) : H - 54,
        card: {
            origin,
            scale,
            cut: {
                left: W / 2 - halfWidth,
                right: W / 2 - halfWidth,
                top: Math.max(0, origin - halfHeight),
                bottom: Math.max(0, H - origin - halfHeight),
            },
            radius: 8 / scale,
            border: 11 / scale,
            rest,
            out: rest - height * shape.rise,
        },
    };
}

// The card with its middle at `middle` on the screen.
export const cardAt = ({ origin, scale }: EnvelopeLayout['card'], middle: number) => `translateY(${middle - origin}px) scale(${scale})`;

export function cardCut({ cut, radius }: EnvelopeLayout['card']): string {
    return `inset(${cut.top}px ${cut.right}px ${cut.bottom}px ${cut.left}px round ${radius}px)`;
}

// The shadow's frames along the card's growth.
const SHADOW_STEPS = 8;

// The card's shadow at part `p` of its growth. The shadow is a box of the card's cut size (EnvelopeOpening), and this
// puts it where the card shows: the card scales while its cut opens, so the two don't grow by one scale.
function shadowAt({ screen, card }: Pick<EnvelopeLayout, 'screen' | 'card'>, p: number): string {
    const { origin, cut, scale, out } = card;
    const left = 1 - p;
    const grown = scale + (1 - scale) * p;
    const across = (grown * (screen.width - (cut.left + cut.right) * left)) / (screen.width - cut.left - cut.right);
    const down = (grown * (screen.height - (cut.top + cut.bottom) * left)) / (screen.height - cut.top - cut.bottom);
    // Where the card's top is, less where the scale alone would put the box's.
    const shift = (cut.top * left - origin) * grown + (out - origin) * left - (cut.top - origin) * down;
    return `translateY(${shift}px) scale(${across}, ${down})`;
}

const FULL = 'translateY(0px) scale(1)';
const WHOLE = 'inset(0px 0px 0px 0px round 0px)';

// The seal and the flap, then the card slides out, then it grows into the invitation while the envelope drops away. The
// flap is two parts, one after the other, so nothing relies on a browser hiding the back of a turned part.
export function envelopeTimeline({ wide, screen, envelope, flap, card }: EnvelopeLayout): Timeline {
    const slides = wide ? 980 : 760;
    const grows = slides + 780;
    const inside = cardAt(card, card.rest);
    const out = cardAt(card, card.out);
    return {
        moves: [
            ...START_MOVES,
            {
                part: 'flapFront',
                frames: [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(90deg)' }],
                duration: 480,
                delay: 240,
                easing: 'cubic-bezier(.5,0,.85,.6)',
            },
            {
                part: 'flapBack',
                frames: [
                    { transform: 'rotateX(-90deg)', opacity: 1 },
                    { transform: 'rotateX(0deg)', opacity: 1 },
                ],
                duration: 480,
                delay: 720,
                easing: 'cubic-bezier(.15,.5,.4,1)',
            },
            { part: 'slides', frames: [{ transform: inside }, { transform: out }], duration: 820, delay: slides, easing: EASE_MOVE },
            {
                part: 'drops',
                frames: [{ transform: 'translateY(0px)' }, { transform: `translateY(${screen.height - envelope.top + flap}px)` }],
                duration: 900,
                delay: grows,
                easing: 'cubic-bezier(.6,0,.6,1)',
            },
            { part: 'border', frames: [{ opacity: 0.45 }, { opacity: 0 }], duration: 320, delay: grows + 40, easing: 'ease-out' },
            {
                part: 'shadow',
                // It starts exactly where the card was pulled to.
                frames: Array.from({ length: SHADOW_STEPS + 1 }, (_, step) => ({
                    transform: step === 0 ? out : shadowAt({ screen, card }, step / SHADOW_STEPS),
                    opacity: 1 - step / SHADOW_STEPS,
                })),
                duration: 900,
                delay: grows + 40,
                easing: EASE_MOVE,
            },
            {
                part: 'card',
                frames: [
                    { transform: out, clipPath: cardCut(card) },
                    { transform: FULL, clipPath: WHOLE },
                ],
                duration: 900,
                delay: grows + 40,
                easing: EASE_MOVE,
            },
        ],
        fade: { delay: grows + 940, duration: 260 },
    };
}
