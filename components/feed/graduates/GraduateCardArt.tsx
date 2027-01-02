// The theme's colour, mixed: the drawing follows each event's theme. Gold, coral and the diploma's paper stay fixed.
const CAP = 'fill-[color-mix(in_oklab,var(--color-primary)_28%,#1d1a1b)]';
const CAP_SIDE = 'fill-[color-mix(in_oklab,var(--color-primary)_38%,#2a2627)]';
const PERSON = 'fill-[color-mix(in_oklab,var(--color-primary)_75%,white)]';
const SPOT = 'fill-[color-mix(in_oklab,var(--color-primary)_16%,white)]';
const ACCENT = 'fill-[color-mix(in_oklab,var(--color-primary)_80%,#2f2b2d)]';
const GOLD = '#f4c95d';
const CORAL = '#d0705f';

// A small cap tossed in the air.
function TossedCap({ transform, tassel = false }: { transform: string; tassel?: boolean }) {
    return (
        <g transform={transform}>
            <path d="M0 8 L17 0 L34 8 L17 16 Z" className={CAP} />
            <path d="M8 12 v6 q9 5 18 0 v-6 l-9 4z" className={CAP_SIDE} />
            {tassel && <path d="M17 8 q8 3 9 12" stroke={GOLD} strokeWidth="1.4" fill="none" />}
        </g>
    );
}

// The host's empty top on a Graduation event (KAN-306): an empty portrait wearing a cap, a rolled diploma in front,
// two caps tossed in the air and some confetti. Decoration only: the button under it says what to do.
export function GraduateCardArt({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 320 240" aria-hidden="true" className={className}>
            <defs>
                <filter id="graduate-card-art-shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#1d1a1b" floodOpacity="0.14" />
                </filter>
            </defs>

            {/* Confetti */}
            <g className={ACCENT} opacity="0.75">
                <rect x="30" y="60" width="10" height="4" rx="2" transform="rotate(-30 35 62)" />
                <rect x="284" y="150" width="10" height="4" rx="2" transform="rotate(20 289 152)" />
                <circle cx="58" cy="170" r="3" />
                <circle cx="262" cy="56" r="3" />
            </g>
            <g fill={GOLD}>
                <circle cx="70" cy="34" r="3" />
                <circle cx="296" cy="96" r="2.5" />
                <path d="M250 186 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" />
                <path d="M44 110 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" />
            </g>
            <g fill={CORAL} opacity="0.8">
                <rect x="226" y="20" width="9" height="4" rx="2" transform="rotate(35 230 22)" />
                <circle cx="36" cy="200" r="2.5" />
            </g>

            {/* Tossed caps */}
            <TossedCap transform="translate(64 44) rotate(-24)" />
            <TossedCap transform="translate(232 64) rotate(26)" tassel />

            {/* Portrait */}
            <g transform="rotate(-4 160 140)">
                <rect x="104" y="70" width="112" height="140" rx="12" fill="#fff" filter="url(#graduate-card-art-shadow)" />
                <rect x="114" y="80" width="92" height="96" rx="8" className={SPOT} stroke="#1d1a1b" strokeOpacity="0.16" strokeDasharray="4 4" />
                <circle cx="160" cy="124" r="17" className={PERSON} />
                <path d="M128 176 c3-22 17-30 32-30 s29 8 32 30z" className={PERSON} />
                <rect x="128" y="186" width="64" height="6" rx="3" className={ACCENT} opacity="0.7" />
                <rect x="140" y="197" width="40" height="5" rx="2.5" fill="#2f2b2d" fillOpacity="0.12" />
                {/* The cap on the portrait */}
                <path d="M124 104 L160 90 L196 104 L160 118 Z" className={CAP} />
                <path d="M140 110 v9 q20 9 40 0 v-9 l-20 8z" className={CAP_SIDE} />
                <circle cx="160" cy="104" r="2.6" fill={GOLD} />
                <path d="M160 104 q22 4 27 22" stroke={GOLD} strokeWidth="2" fill="none" />
                <path d="M184 124 h7 l2 11 h-11z" fill={GOLD} />
            </g>

            {/* Diploma */}
            <g transform="rotate(-18 230 200)">
                <rect x="182" y="186" width="96" height="26" rx="13" fill="#fffdf8" filter="url(#graduate-card-art-shadow)" />
                <ellipse cx="278" cy="199" rx="7" ry="13" fill="#f1ece2" />
                <ellipse cx="278" cy="199" rx="3" ry="6" fill="#e2dbcd" />
                <rect x="222" y="186" width="12" height="26" fill={CORAL} />
                <path d="M228 212 l-8 18 6-3 3 7 5-21z" fill="#b95e4f" />
            </g>
        </svg>
    );
}
