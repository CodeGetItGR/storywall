import { useId } from 'react';

// The coloured stars of a white button.
export function SecondarySpark() {
    const gradientId = useId();

    return (
        <svg aria-hidden="true" className="size-3.75 shrink-0" viewBox="0 0 24 24">
            <defs>
                <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0" stopColor="#f26c6e" />
                    <stop offset="1" stopColor="#ffc644" />
                </linearGradient>
            </defs>
            <path d="M10 2l1.8 5.6L17.5 9l-5.7 1.6L10 16l-1.8-5.4L2.5 9l5.7-1.4z" fill={`url(#${gradientId})`} />
            <path d="M19 13l.9 2.4 2.3.8-2.3.8L19 19.5l-.9-2.5-2.3-.8 2.3-.8z" fill="#9ccfe8" />
        </svg>
    );
}
