// Two notes and a plus: "add a song", as the app draws it.
export function SongIcon({ className, strokeWidth = 2 }: { className?: string; strokeWidth?: number }) {
    return (
        <svg
            aria-hidden="true"
            className={className}
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={strokeWidth}
            viewBox="0 0 24 24"
        >
            <path d="M8 17.5V6l5-1.2M18 15.5V11" />
            <circle cx="5.5" cy="17.5" r="2.5" />
            <circle cx="15.5" cy="15.5" r="2.5" />
            <path d="M8 10l5-1.2M19 2.5v6M16 5.5h6" />
        </svg>
    );
}
