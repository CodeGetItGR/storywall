export function PlanProblemList({ lines }: { lines: string[] }) {
    if (lines.length === 0) return null;

    return (
        <ul className="space-y-1 text-sm text-status-danger">
            {lines.map((line) => (
                <li key={line}>{line}</li>
            ))}
        </ul>
    );
}
