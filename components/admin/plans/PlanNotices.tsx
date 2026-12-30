export function PlanNotices({ lines }: { lines: string[] }) {
    if (lines.length === 0) return null;

    return (
        <ul className="space-y-1 rounded-lg bg-status-warn-wash px-3 py-2 text-sm text-status-warn">
            {lines.map((line) => (
                <li key={line}>{line}</li>
            ))}
        </ul>
    );
}
