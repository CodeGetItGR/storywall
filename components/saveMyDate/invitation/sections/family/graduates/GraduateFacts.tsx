import { shownFacts } from '@/lib/invitation/graduatesStyles';
import type { Graduate } from '@/lib/invitation/sections';

// A graduate's fun facts on its card (KAN-306), numbered. Nothing without any.
export function GraduateFacts({ graduate }: { graduate: Graduate }) {
    const facts = shownFacts(graduate);
    if (facts.length === 0) return null;
    return (
        <ol className="grad-facts">
            {facts.map((fact, index) => (
                // A fact has no id of its own: its place is its key.
                <li key={index}>
                    <span className="grad-fact-number">{index + 1}</span>
                    <span className="grad-fact-text">{fact}</span>
                </li>
            ))}
        </ol>
    );
}
