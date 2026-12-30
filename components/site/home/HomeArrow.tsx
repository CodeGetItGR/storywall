import { useId } from 'react';

// The arrow from a list's title to its first step.
export function HomeArrow({ colour }: { colour?: string }) {
    const gradientId = useId();
    return (
        <svg aria-hidden="true" className="h-3.5 w-11 max-[900px]:hidden" viewBox="0 0 44 14">
            {!colour && (
                <defs>
                    <linearGradient gradientUnits="userSpaceOnUse" id={gradientId} x1="0" x2="44" y1="0" y2="0">
                        <stop offset="0" stopColor="#f26c6e" />
                        <stop offset="1" stopColor="#ffb347" />
                    </linearGradient>
                </defs>
            )}
            <path
                d="M1 7h40M35 1.5L41.5 7 35 12.5"
                fill="none"
                stroke={colour ?? `url(#${gradientId})`}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
            />
        </svg>
    );
}
